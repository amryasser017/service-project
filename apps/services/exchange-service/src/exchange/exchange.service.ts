import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CLIENTS, EVENTS, PROFILE, WALLET, type Actor } from '@skillbridge/contracts';
import {
  badRequest, conflict, DatabaseService, EventBus, forbidden, newId, notFound, nowIso, parse, PUBLIC, rpc, z,
} from '@skillbridge/service-kit';

type Status = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed' | 'disputed' | 'resolved';
interface SkillRef { id: string; name: string; category?: string }
const POLL_INTERVAL_MS = 4000;

interface Exchange {
  id: string; type: 'credit' | 'direct'; status: Status;
  requesterId: string; providerId: string; participants: string[];
  skill: SkillRef; returnSkill?: SkillRef;
  credits: number; holdId?: string;
  durationMinutes: number; scheduledAt?: string; format: string; message: string;
  confirmations: Record<string, string>;
  reviews: { fromId: string; toId: string; rating: number; comment: string; createdAt: string }[];
  dispute?: { byId: string; reason: string; createdAt: string; outcome?: string; note?: string; resolvedBy?: string; resolvedAt?: string };
  timeline: { at: string; by: string; action: string; note?: string }[];
  createdAt: string; updatedAt: string;
}
interface RemoteProfile { userId: string; name: string; skillsOffered: SkillRef[] & { id: string; name: string; category: string; format: string }[] }

const CreateInput = z.object({
  providerId: z.string().min(1),
  skillId: z.string().min(1),
  type: z.enum(['credit', 'direct']),
  returnSkillId: z.string().optional(),
  durationMinutes: z.number().int().refine(n => [30, 60, 90, 120].includes(n), 'Choose 30, 60, 90 or 120 minutes'),
  scheduledAt: z.string().datetime({ offset: true }).optional(),
  format: z.enum(['online', 'in_person', 'hybrid', 'async']).default('online'),
  message: z.string().trim().min(10, 'Introduce yourself and what you hope to learn (10+ characters)').max(1000),
});

/** 1 credit per started hour of teaching. Simple, predictable, explained in the UI. */
export const creditsFor = (minutes: number) => Math.max(1, Math.round(minutes / 60));
const OPEN: Status[] = ['pending', 'accepted', 'disputed'];

@Injectable()
export class ExchangeService {
  private readonly logger = new Logger('ExchangeService');
  constructor(
    private readonly db: DatabaseService,
    private readonly events: EventBus,
    @Inject(CLIENTS.PROFILE) private readonly profiles: ClientProxy,
    @Inject(CLIENTS.WALLET) private readonly wallet: ClientProxy,
  ) {}
  private get col() { return this.db.collection<Exchange>('exchanges'); }

  private async load(id: string) {
    const ex = await this.col.findOne({ id }, PUBLIC);
    if (!ex) throw notFound('Exchange not found');
    return ex;
  }
  async getVisible(actor: Actor, id: string) {
    const ex = await this.load(id);
    if (!ex.participants.includes(actor.id) && actor.role !== 'admin') throw forbidden('This exchange belongs to other members');
    return ex;
  }
  /**
   * Real-time feature (HTTP short polling). The exchange page calls this every few seconds; it
   * returns only what changes (status, confirmations, reviews) plus a version string, so the page
   * re-renders only when something actually changed, e.g. when the other member accepts.
   */
  async status(actor: Actor, id: string) {
    const ex = await this.getVisible(actor, id);
    const version = `${ex.status}|${ex.updatedAt}|${Object.keys(ex.confirmations ?? {}).length}|${ex.reviews?.length ?? 0}`;
    return { id: ex.id, status: ex.status, updatedAt: ex.updatedAt, confirmations: ex.confirmations ?? {}, reviews: ex.reviews?.length ?? 0, version, pollAfterMs: POLL_INTERVAL_MS };
  }

  private other(ex: Exchange, userId: string) { return ex.requesterId === userId ? ex.providerId : ex.requesterId; }
  private step(by: string, action: string, note?: string) { return { at: nowIso(), by, action, ...(note ? { note } : {}) }; }

  async create(actor: Actor, input: unknown) {
    const data = parse(CreateInput, input);
    if (data.providerId === actor.id) throw badRequest('You cannot request an exchange with yourself');

    // Ask profile-service (TCP) whether the teacher really offers this skill.
    const provider = await rpc<RemoteProfile>(this.profiles, PROFILE.get, { userId: data.providerId }, 'Profile service');
    const skill = provider.skillsOffered.find(s => s.id === data.skillId);
    if (!skill) throw badRequest('This member no longer offers that skill');

    let returnSkill: SkillRef | undefined;
    if (data.type === 'direct') {
      if (!data.returnSkillId) throw badRequest('Choose the skill you will teach in return');
      const me = await rpc<RemoteProfile>(this.profiles, PROFILE.get, { userId: actor.id }, 'Profile service');
      const mine = me.skillsOffered.find(s => s.id === data.returnSkillId);
      if (!mine) throw badRequest('The skill you offer in return is not on your profile');
      returnSkill = { id: mine.id, name: mine.name, category: mine.category };
    }

    const duplicate = await this.col.findOne({ requesterId: actor.id, providerId: data.providerId, 'skill.id': data.skillId, status: { $in: OPEN } });
    if (duplicate) throw conflict('You already have an open request for this skill with this member');

    const now = nowIso();
    const ex: Exchange = {
      id: newId('exc'), type: data.type, status: 'pending', requesterId: actor.id, providerId: data.providerId,
      participants: [actor.id, data.providerId], skill: { id: skill.id, name: skill.name, category: skill.category }, returnSkill,
      credits: data.type === 'credit' ? creditsFor(data.durationMinutes) : 0, durationMinutes: data.durationMinutes,
      scheduledAt: data.scheduledAt, format: data.format, message: data.message, confirmations: {}, reviews: [],
      timeline: [this.step(actor.id, 'requested')], createdAt: now, updatedAt: now,
    };
    await this.col.insertOne({ ...ex });

    if (ex.type === 'credit') {
      try {
        // Escrow via wallet-service (TCP). The idempotency key makes a retry safe.
        const hold = await rpc<{ id: string }>(this.wallet, WALLET.hold, {
          payerId: actor.id, payeeId: ex.providerId, amount: ex.credits, refType: 'exchange', refId: ex.id,
          idempotencyKey: `exchange-hold:${ex.id}`, description: `Reserved for "${skill.name}" with ${provider.name}`,
        }, 'Wallet service');
        ex.holdId = hold.id;
        await this.col.updateOne({ id: ex.id }, { $set: { holdId: hold.id } });
      } catch (error) {
        await this.col.deleteOne({ id: ex.id }); // compensate: no session without reserved credits
        throw error;
      }
    }
    this.events.publish(EVENTS.exchangeRequested, { exchangeId: ex.id, toUserId: ex.providerId, fromUserId: actor.id, fromName: actor.name, skill: skill.name, type: ex.type });
    return ex;
  }

  async list(actor: Actor, q: Record<string, unknown>) {
    const filter: Record<string, unknown> = { participants: actor.id };
    if (q.role === 'teaching') filter.$or = [{ providerId: actor.id }, { type: 'direct' }];
    if (q.role === 'learning') filter.$or = [{ requesterId: actor.id }, { type: 'direct' }];
    if (typeof q.status === 'string' && q.status) filter.status = q.status === 'open' ? { $in: OPEN } : q.status;
    const items = await this.col.find(filter, PUBLIC).sort({ updatedAt: -1 }).limit(100).toArray();
    return { items };
  }

  async respond(actor: Actor, input: Record<string, unknown>) {
    const { id, accept, scheduledAt, note } = parse(z.object({
      id: z.string(), accept: z.boolean(), scheduledAt: z.string().datetime({ offset: true }).optional(), note: z.string().max(500).optional(),
    }), input);
    const ex = await this.load(id);
    if (ex.providerId !== actor.id) throw forbidden('Only the member who was asked can respond');
    if (ex.status !== 'pending') throw conflict(`This request is already ${ex.status}`);
    if (accept) {
      const r = await this.col.findOneAndUpdate({ id, status: 'pending' }, {
        $set: { status: 'accepted', updatedAt: nowIso(), ...(scheduledAt ? { scheduledAt } : {}) },
        $push: { timeline: this.step(actor.id, 'accepted', note) },
      }, { returnDocument: 'after', projection: { _id: 0 } });
      if (!r) throw conflict('This request changed meanwhile, refresh and try again');
      this.events.publish(EVENTS.exchangeAccepted, { exchangeId: id, toUserId: ex.requesterId, byName: actor.name, skill: ex.skill.name });
      return r;
    }
    const r = await this.close(ex, 'declined', actor.id, note);
    this.events.publish(EVENTS.exchangeDeclined, { exchangeId: id, toUserId: ex.requesterId, byName: actor.name, skill: ex.skill.name });
    return r;
  }

  async cancel(actor: Actor, input: Record<string, unknown>) {
    const { id, reason } = parse(z.object({ id: z.string(), reason: z.string().trim().max(300).optional() }), input);
    const ex = await this.getVisible(actor, id);
    if (!['pending', 'accepted'].includes(ex.status)) throw conflict(`A ${ex.status} exchange cannot be cancelled`);
    if (Object.keys(ex.confirmations).length) throw conflict('Completion was already confirmed; open a dispute instead');
    const r = await this.close(ex, 'cancelled', actor.id, reason);
    this.events.publish(EVENTS.exchangeCancelled, { exchangeId: id, toUserId: this.other(ex, actor.id), byName: actor.name, skill: ex.skill.name });
    return r;
  }

  /** Decline/cancel: refund the escrow first, then change state (safe to retry). */
  private async close(ex: Exchange, status: 'declined' | 'cancelled', by: string, note?: string) {
    if (ex.holdId) await rpc(this.wallet, WALLET.release, { holdId: ex.holdId, reason: `Session ${status}` }, 'Wallet service');
    const r = await this.col.findOneAndUpdate({ id: ex.id, status: { $in: ['pending', 'accepted'] } }, {
      $set: { status, updatedAt: nowIso() }, $push: { timeline: this.step(by, status, note) },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    return r ?? this.load(ex.id);
  }

  /** Both participants must confirm. Credits move only when both agree the session happened. */
  async confirm(actor: Actor, id: string) {
    const ex = await this.getVisible(actor, id);
    if (ex.status !== 'accepted') throw conflict('Only accepted sessions can be confirmed');
    if (ex.scheduledAt && new Date(ex.scheduledAt).getTime() > Date.now() + 15 * 60_000) throw badRequest('You can confirm once the session has taken place');
    const updated = await this.col.findOneAndUpdate({ id, status: 'accepted' }, {
      $set: { [`confirmations.${actor.id}`]: nowIso(), updatedAt: nowIso() },
      $push: { timeline: this.step(actor.id, 'confirmed') },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    if (!updated) throw conflict('This exchange changed meanwhile, refresh and try again');
    if (!ex.participants.every(p => updated.confirmations[p])) return updated;

    if (updated.holdId) {
      await rpc(this.wallet, WALLET.capture, { holdId: updated.holdId, reason: 'Session completed' }, 'Wallet service');
    }
    const done = await this.col.findOneAndUpdate({ id, status: 'accepted' }, {
      $set: { status: 'completed', updatedAt: nowIso() }, $push: { timeline: this.step('system', 'completed') },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    const final = done ?? (await this.load(id));
    this.events.publish(EVENTS.exchangeCompleted, {
      exchangeId: id, participants: ex.participants, skill: ex.skill.name, credits: ex.credits,
      teacherIds: ex.type === 'direct' ? ex.participants : [ex.providerId],
      learnerIds: ex.type === 'direct' ? ex.participants : [ex.requesterId],
    });
    return final;
  }

  async dispute(actor: Actor, input: Record<string, unknown>) {
    const { id, reason } = parse(z.object({ id: z.string(), reason: z.string().trim().min(15, 'Describe what went wrong (15+ characters)').max(1000) }), input);
    const ex = await this.getVisible(actor, id);
    if (ex.status !== 'accepted') throw conflict('Only accepted sessions can be disputed');
    const r = await this.col.findOneAndUpdate({ id, status: 'accepted' }, {
      $set: { status: 'disputed', dispute: { byId: actor.id, reason, createdAt: nowIso() }, updatedAt: nowIso() },
      $push: { timeline: this.step(actor.id, 'disputed', reason) },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    this.events.publish(EVENTS.exchangeDisputed, { exchangeId: id, toUserId: this.other(ex, actor.id), byName: actor.name, skill: ex.skill.name });
    return r;
  }

  /** Administrator decision on a dispute: refund the learner or pay the teacher. Credits stay held until then. */
  async resolve(admin: Actor, input: Record<string, unknown>) {
    const { id, outcome, note } = parse(z.object({ id: z.string(), outcome: z.enum(['refund_learner', 'pay_teacher']), note: z.string().trim().min(5).max(500) }), input);
    const ex = await this.load(id);
    if (ex.status !== 'disputed') throw conflict('Only disputed exchanges can be resolved');
    if (ex.holdId) {
      await rpc(this.wallet, outcome === 'pay_teacher' ? WALLET.capture : WALLET.release, { holdId: ex.holdId, reason: `Dispute resolved: ${note}` }, 'Wallet service');
    }
    const r = await this.col.findOneAndUpdate({ id, status: 'disputed' }, {
      $set: { status: 'resolved', 'dispute.outcome': outcome, 'dispute.note': note, 'dispute.resolvedBy': admin.id, 'dispute.resolvedAt': nowIso(), updatedAt: nowIso() },
      $push: { timeline: this.step(admin.id, 'resolved', `${outcome === 'pay_teacher' ? 'Teacher paid' : 'Learner refunded'}: ${note}`) },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    this.events.publish(EVENTS.exchangeResolved, {
      exchangeId: id, participants: ex.participants, outcome, skill: ex.skill.name,
      teacherIds: ex.type === 'direct' ? ex.participants : [ex.providerId],
      learnerIds: ex.type === 'direct' ? ex.participants : [ex.requesterId],
    });
    return r;
  }

  async review(actor: Actor, input: Record<string, unknown>) {
    const { id, rating, comment } = parse(z.object({ id: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(600).default('') }), input);
    const ex = await this.getVisible(actor, id);
    if (ex.status !== 'completed' && !(ex.status === 'resolved' && ex.dispute?.outcome === 'pay_teacher')) throw conflict('You can review a session once it is completed');
    if (ex.reviews.some(r => r.fromId === actor.id)) throw conflict('You already reviewed this session');
    const review = { fromId: actor.id, toId: this.other(ex, actor.id), rating, comment, createdAt: nowIso() };
    const r = await this.col.findOneAndUpdate({ id, 'reviews.fromId': { $ne: actor.id } }, { $push: { reviews: review }, $set: { updatedAt: nowIso() } }, { returnDocument: 'after', projection: { _id: 0 } });
    if (!r) throw conflict('You already reviewed this session');
    return r;
  }

  async adminList(q: Record<string, unknown>) {
    const filter: Record<string, unknown> = {};
    if (typeof q.status === 'string' && q.status) filter.status = q.status;
    const items = await this.col.find(filter, PUBLIC).sort({ updatedAt: -1 }).limit(200).toArray();
    return { items };
  }

  async stats() {
    const byStatus = await this.col.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray();
    const byType = await this.col.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$type', n: { $sum: 1 } } }]).toArray();
    const topSkills = await this.col.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$skill.name', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]).toArray();
    return {
      total: byStatus.reduce((s, x) => s + x.n, 0),
      byStatus: Object.fromEntries(byStatus.map(s => [s._id, s.n])),
      byType: Object.fromEntries(byType.map(s => [s._id, s.n])),
      topSkills: topSkills.map(s => ({ name: s._id, count: s.n })),
    };
  }
}
