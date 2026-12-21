import { Injectable } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { badRequest, DatabaseService, forbidden, newId, notFound, nowIso, parse, PUBLIC, z } from '@skillbridge/service-kit';

interface Conversation {
  id: string; key: string; kind: 'direct' | 'exchange' | 'mentorship'; participantIds: string[];
  context?: { type: string; id: string; title: string };
  lastMessage?: { body: string; senderId: string; createdAt: string };
  unread: Record<string, number>; createdAt: string; updatedAt: string;
}
const LONG_POLL_MAX_MS = 25_000;
const LONG_POLL_INTERVAL_MS = 800;

interface Message { id: string; conversationId: string; senderId: string; body: string; clientId?: string; createdAt: string }

const OpenInput = z.object({
  userId: z.string().min(1),
  context: z.object({ type: z.enum(['exchange', 'mentorship']), id: z.string().min(1), title: z.string().trim().max(120) }).optional(),
});
const SendInput = z.object({
  conversationId: z.string().min(1),
  body: z.string().trim().min(1, 'Message cannot be empty').max(4000),
  clientId: z.string().max(64).optional(),
});

@Injectable()
export class MessagingService {
  constructor(private readonly db: DatabaseService) {}
  private get convs() { return this.db.collection<Conversation>('conversations'); }
  private get msgs() { return this.db.collection<Message>('messages'); }

  private async member(actor: Actor, id: string) {
    const c = await this.convs.findOne({ id }, PUBLIC);
    if (!c) throw notFound('Conversation not found');
    if (!c.participantIds.includes(actor.id)) throw forbidden('You are not part of this conversation');
    return c;
  }

  async conversations(actor: Actor) {
    const items = await this.convs.find({ participantIds: actor.id }, PUBLIC).sort({ updatedAt: -1 }).limit(100).toArray();
    return { items: items.map(c => ({ ...c, unreadCount: c.unread?.[actor.id] ?? 0 })) };
  }

  /** Find or create: one direct conversation per pair, one per exchange/mentorship context. */
  async open(actor: Actor, input: unknown) {
    const d = parse(OpenInput, input);
    if (d.userId === actor.id) throw badRequest('You cannot message yourself');
    const pair = [actor.id, d.userId].sort();
    const key = d.context ? `${d.context.type}:${d.context.id}` : `direct:${pair.join(':')}`;
    const now = nowIso();
    await this.convs.updateOne({ key }, {
      $setOnInsert: {
        id: newId('cnv'), key, kind: d.context?.type ?? 'direct', participantIds: pair, context: d.context,
        unread: {}, createdAt: now, updatedAt: now,
      },
    }, { upsert: true }).catch(e => { if ((e as { code?: number }).code !== 11000) throw e; });
    const c = (await this.convs.findOne({ key }, PUBLIC))!;
    if (!c.participantIds.includes(actor.id)) throw forbidden('You are not part of this conversation');
    return c;
  }

  async get(actor: Actor, id: string) {
    const c = await this.member(actor, id);
    return { ...c, unreadCount: c.unread?.[actor.id] ?? 0 };
  }

  async messages(actor: Actor, input: Record<string, unknown>) {
    const c = await this.member(actor, String(input.id));
    const limit = Math.min(100, Math.max(1, Number(input.limit) || 50));
    const filter: Record<string, unknown> = { conversationId: c.id };
    if (typeof input.before === 'string') filter.createdAt = { $lt: input.before };
    const items = await this.msgs.find(filter, PUBLIC).sort({ createdAt: -1 }).limit(limit).toArray();
    return { items: items.reverse(), hasMore: items.length === limit };
  }

  async send(actor: Actor, input: unknown) {
    const d = parse(SendInput, input);
    const c = await this.member(actor, d.conversationId);
    if (d.clientId) {
      const dup = await this.msgs.findOne({ senderId: actor.id, clientId: d.clientId }, PUBLIC);
      if (dup) return { message: dup, conversation: c, duplicate: true };
    }
    const message: Message = { id: newId('msg'), conversationId: c.id, senderId: actor.id, body: d.body, clientId: d.clientId, createdAt: nowIso() };
    try {
      await this.msgs.insertOne({ ...message });
    } catch (e) {
      if ((e as { code?: number }).code === 11000 && d.clientId) {
        return { message: await this.msgs.findOne({ senderId: actor.id, clientId: d.clientId }, PUBLIC), conversation: c, duplicate: true };
      }
      throw e;
    }
    const inc = Object.fromEntries(c.participantIds.filter(p => p !== actor.id).map(p => [`unread.${p}`, 1]));
    const updated = await this.convs.findOneAndUpdate({ id: c.id }, {
      $set: { lastMessage: { body: d.body.slice(0, 160), senderId: actor.id, createdAt: message.createdAt }, updatedAt: message.createdAt },
      $inc: inc,
    }, { returnDocument: 'after', projection: { _id: 0 } });
    return { message, conversation: updated, duplicate: false };
  }

  /**
   * Real-time feature (long polling). The request is held open until a message newer than
   * `after` exists in the conversation, or until `waitMs` (max 25 s) passes. The client then
   * immediately sends the next poll with the returned cursor, so new messages appear within
   * about a second without reloading, using only plain HTTP requests (works on Vercel).
   */
  async poll(actor: Actor, input: Record<string, unknown>) {
    const c = await this.member(actor, String(input.id));
    const after = typeof input.after === 'string' && input.after ? input.after : nowIso();
    const waitMs = Math.min(Math.max(Number(input.waitMs ?? LONG_POLL_MAX_MS) || 0, 0), LONG_POLL_MAX_MS);
    const deadline = Date.now() + waitMs;
    for (;;) {
      const items = await this.msgs.find({ conversationId: c.id, createdAt: { $gt: after } }, PUBLIC).sort({ createdAt: 1 }).limit(100).toArray();
      if (items.length || Date.now() >= deadline) {
        return { items, cursor: items.at(-1)?.createdAt ?? after, timedOut: items.length === 0 };
      }
      await new Promise(r => setTimeout(r, LONG_POLL_INTERVAL_MS));
    }
  }

  async markRead(actor: Actor, id: string) {
    await this.member(actor, id);
    await this.convs.updateOne({ id }, { $set: { [`unread.${actor.id}`]: 0 } });
    return { read: true };
  }

  async unread(actor: Actor) {
    const list = await this.convs.find({ participantIds: actor.id, [`unread.${actor.id}`]: { $gt: 0 } }, { projection: { unread: 1 } }).toArray();
    return { total: list.reduce((s, c) => s + (c.unread?.[actor.id] ?? 0), 0), conversations: list.length };
  }
}
