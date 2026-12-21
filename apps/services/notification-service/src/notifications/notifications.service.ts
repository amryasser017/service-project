import type { MessageEvent } from '@nestjs/common';
import { concatMap, filter, interval, startWith, takeUntil, timer, type Observable } from 'rxjs';
import { Injectable } from '@nestjs/common';
import { EVENTS, type Actor } from '@skillbridge/contracts';
import { DatabaseService, EventBus, newId, nowIso, PUBLIC } from '@skillbridge/service-kit';

export interface Draft { type: string; title: string; body: string; link?: string; actorName?: string; dedupeKey?: string }
const STREAM_INTERVAL_MS = 2000;
const STREAM_MAX_MS = 50_000;

interface Notification extends Draft { id: string; userId: string; read: boolean; createdAt: string; createdAtDate: Date }

@Injectable()
export class NotificationsService {
  constructor(private readonly db: DatabaseService, private readonly events: EventBus) {}
  private get col() { return this.db.collection<Notification>('notifications'); }

  async create(userId: string, d: Draft) {
    const now = new Date();
    const n: Notification = { id: newId('ntf'), userId, ...d, title: d.title.slice(0, 160), body: (d.body ?? '').slice(0, 300), read: false, createdAt: now.toISOString(), createdAtDate: now };
    try {
      await this.col.insertOne({ ...n });
    } catch (e) {
      if ((e as { code?: number }).code === 11000) return; // duplicate event delivery
      throw e;
    }
    const { createdAtDate: _d, dedupeKey: _k, ...pub } = n;
    // The API Gateway listens for this event and pushes it to the user's open tabs (Socket.IO).
    this.events.publish(EVENTS.notificationCreated, { userId, notification: pub });
  }

  async list(actor: Actor, q: Record<string, unknown>) {
    const filter: Record<string, unknown> = { userId: actor.id };
    if (q.unread === true || q.unread === 'true') filter.read = false;
    const items = await this.col.find(filter, { projection: { _id: 0, createdAtDate: 0, dedupeKey: 0 } }).sort({ createdAt: -1 }).limit(Math.min(100, Number(q.limit) || 40)).toArray();
    const unread = await this.col.countDocuments({ userId: actor.id, read: false });
    return { items, unread };
  }
  async read(actor: Actor, id: string) { await this.col.updateOne({ id, userId: actor.id }, { $set: { read: true } }); return this.unread(actor); }
  async readAll(actor: Actor) { await this.col.updateMany({ userId: actor.id, read: false }, { $set: { read: true } }); return { unread: 0 }; }
  /**
   * Real-time feature (Server-Sent Events). One long-lived HTTP response that pushes an event
   * whenever the user receives a notification (and the unread count). The database is checked
   * every 2 s, so every server instance can serve the stream (no shared memory needed). The
   * stream ends after STREAM_MAX_MS; the browser's EventSource reconnects by itself and sends
   * Last-Event-ID, which becomes the new starting point, so nothing is missed.
   */
  stream(actor: Actor, since?: string): Observable<MessageEvent> {
    let cursor = since && !Number.isNaN(Date.parse(since)) ? since : new Date().toISOString();
    let lastUnread = -1;
    return interval(STREAM_INTERVAL_MS).pipe(
      startWith(0),
      takeUntil(timer(STREAM_MAX_MS)),
      concatMap(async () => {
        const items = await this.col.find({ userId: actor.id, createdAt: { $gt: cursor } }, { projection: { _id: 0, createdAtDate: 0, dedupeKey: 0 } })
          .sort({ createdAt: 1 }).limit(20).toArray();
        if (items.length) cursor = items[items.length - 1]!.createdAt;
        const unread = await this.col.countDocuments({ userId: actor.id, read: false });
        if (!items.length && unread === lastUnread) return null;
        lastUnread = unread;
        return { id: cursor, type: 'notifications', retry: 1000, data: { items, unread } } as MessageEvent;
      }),
      filter((e): e is MessageEvent => e !== null),
    );
  }

  async unread(actor: Actor) { return { unread: await this.col.countDocuments({ userId: actor.id, read: false }) }; }
}
