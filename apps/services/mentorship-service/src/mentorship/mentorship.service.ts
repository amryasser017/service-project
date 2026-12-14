import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CLIENTS, EVENTS, PROFILE, type Actor } from '@skillbridge/contracts';
import { badRequest, conflict, DatabaseService, EventBus, forbidden, newId, notFound, nowIso, parse, PUBLIC, rpc, z } from '@skillbridge/service-kit';

type Direction = 'traditional' | 'reverse';
interface Mentorship {
  id: string; mentorId: string; menteeId: string; participants: string[]; direction: Direction;
  topic: string; goals: string; message: string; status: 'pending' | 'active' | 'declined' | 'ended' | 'cancelled';
  responseNote?: string; endNote?: string; createdAt: string; updatedAt: string; startedAt?: string; endedAt?: string;
}
interface Session {
  id: string; mentorshipId: string; mentorId: string; menteeId: string; scheduledAt: string; durationMinutes: number;
  agenda: string; meetingLink: string; status: 'scheduled' | 'completed' | 'cancelled'; notes: string;
  feedback: { fromId: string; role: 'mentor' | 'mentee'; rating: number; comment: string; createdAt: string }[];
  createdBy: string; createdAt: string;
}

const RequestInput = z.object({
  mentorId: z.string().min(1),
  direction: z.enum(['traditional', 'reverse']),
  topic: z.string().trim().min(3).max(120),
  goals: z.string().trim().min(20, 'Describe your goals (20+ characters)').max(1500),
  message: z.string().trim().min(10).max(1000),
});
const ScheduleInput = z.object({
  id: z.string(), scheduledAt: z.string().datetime({ offset: true }),
  durationMinutes: z.number().int().refine(n => [30, 45, 60, 90].includes(n), 'Choose 30, 45, 60 or 90 minutes'),
  agenda: z.string().trim().min(5).max(1000),
  meetingLink: z.string().trim().max(300).refine(v => !v || /^https:\/\//.test(v), 'Use an https:// meeting link').default(''),
});

@Injectable()
export class MentorshipService {
  constructor(
    private readonly db: DatabaseService, private readonly events: EventBus,
    @Inject(CLIENTS.PROFILE) private readonly profiles: ClientProxy,
  ) {}
  private get col() { return this.db.collection<Mentorship>('mentorships'); }
  private get sessions() { return this.db.collection<Session>('sessions'); }

  private async load(actor: Actor, id: string) {
    const m = await this.col.findOne({ id }, PUBLIC);
    if (!m) throw notFound('Mentorship not found');
    if (!m.participants.includes(actor.id) && actor.role !== 'admin') throw forbidden('This mentorship belongs to other members');
    return m;
  }

  async request(actor: Actor, input: unknown) {
    const d = parse(RequestInput, input);
    if (d.mentorId === actor.id) throw badRequest('You cannot mentor yourself');
    const mentor = await rpc<{ name: string; mentor: { enabled: boolean; directions: Direction[] } }>(this.profiles, PROFILE.get, { userId: d.mentorId }, 'Profile service');
    if (!mentor.mentor?.enabled) throw badRequest(`${mentor.name} is not accepting mentees at the moment`);
    if (!mentor.mentor.directions.includes(d.direction)) {
      throw badRequest(d.direction === 'reverse' ? `${mentor.name} does not offer reverse mentorship` : `${mentor.name} only offers reverse mentorship`);
    }
    if (await this.col.findOne({ mentorId: d.mentorId, menteeId: actor.id, status: { $in: ['pending', 'active'] } })) {
      throw conflict('You already have an open mentorship with this mentor');
    }
    const now = nowIso();
    const m: Mentorship = { id: newId('mnt'), ...d, menteeId: actor.id, participants: [d.mentorId, actor.id], status: 'pending', createdAt: now, updatedAt: now };
    await this.col.insertOne({ ...m });
    this.events.publish(EVENTS.mentorshipRequested, { mentorshipId: m.id, toUserId: d.mentorId, byName: actor.name, topic: d.topic, direction: d.direction });
    return m;
  }

  async list(actor: Actor, q: Record<string, unknown>) {
    const filter: Record<string, unknown> = { participants: actor.id };
    if (q.role === 'mentor') filter.mentorId = actor.id;
    if (q.role === 'mentee') filter.menteeId = actor.id;
    if (typeof q.status === 'string' && q.status) filter.status = q.status;
    const items = await this.col.find(filter, PUBLIC).sort({ updatedAt: -1 }).limit(100).toArray();
    const upcoming = await this.sessions.find({ mentorshipId: { $in: items.map(i => i.id) }, status: 'scheduled' }, PUBLIC).sort({ scheduledAt: 1 }).toArray();
    return { items: items.map(i => ({ ...i, nextSession: upcoming.find(s => s.mentorshipId === i.id) ?? null })) };
  }

  async get(actor: Actor, id: string) {
    const m = await this.load(actor, id);
    const sessions = await this.sessions.find({ mentorshipId: id }, PUBLIC).sort({ scheduledAt: -1 }).toArray();
    return { ...m, sessions };
  }

  async respond(actor: Actor, input: unknown) {
    const d = parse(z.object({ id: z.string(), accept: z.boolean(), note: z.string().trim().max(600).default('') }), input);
    const m = await this.load(actor, d.id);
    if (m.mentorId !== actor.id) throw forbidden('Only the mentor can respond to this request');
    if (m.status !== 'pending') throw conflict(`This request is already ${m.status}`);
    const now = nowIso();
    const r = await this.col.findOneAndUpdate({ id: d.id, status: 'pending' }, {
      $set: { status: d.accept ? 'active' : 'declined', responseNote: d.note, updatedAt: now, ...(d.accept ? { startedAt: now } : {}) },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    this.events.publish(EVENTS.mentorshipResponded, { mentorshipId: d.id, toUserId: m.menteeId, byName: actor.name, accepted: d.accept, topic: m.topic });
    return r;
  }

  async end(actor: Actor, input: unknown) {
    const d = parse(z.object({ id: z.string(), note: z.string().trim().max(600).default('') }), input);
    const m = await this.load(actor, d.id);
    if (!['pending', 'active'].includes(m.status)) throw conflict(`This mentorship is already ${m.status}`);
    const status = m.status === 'pending' ? 'cancelled' : 'ended';
    await this.sessions.updateMany({ mentorshipId: d.id, status: 'scheduled' }, { $set: { status: 'cancelled' } });
    return this.col.findOneAndUpdate({ id: d.id }, { $set: { status, endNote: d.note, endedAt: nowIso(), updatedAt: nowIso() } }, { returnDocument: 'after', projection: { _id: 0 } });
  }

  async schedule(actor: Actor, input: unknown) {
    const d = parse(ScheduleInput, input);
    const m = await this.load(actor, d.id);
    if (m.status !== 'active') throw conflict('Sessions can only be scheduled in an active mentorship');
    if (new Date(d.scheduledAt).getTime() < Date.now() - 60_000) throw badRequest('Choose a time in the future');
    const s: Session = {
      id: newId('ses'), mentorshipId: m.id, mentorId: m.mentorId, menteeId: m.menteeId, scheduledAt: d.scheduledAt,
      durationMinutes: d.durationMinutes, agenda: d.agenda, meetingLink: d.meetingLink, status: 'scheduled', notes: '',
      feedback: [], createdBy: actor.id, createdAt: nowIso(),
    };
    await this.sessions.insertOne({ ...s });
    await this.col.updateOne({ id: m.id }, { $set: { updatedAt: nowIso() } });
    const other = m.mentorId === actor.id ? m.menteeId : m.mentorId;
    this.events.publish(EVENTS.mentorshipSessionScheduled, { mentorshipId: m.id, toUserId: other, byName: actor.name, scheduledAt: s.scheduledAt, topic: m.topic });
    return s;
  }

  async updateSession(actor: Actor, input: unknown) {
    const d = parse(z.object({ sessionId: z.string(), status: z.enum(['completed', 'cancelled']).optional(), notes: z.string().trim().max(3000).optional() }), input);
    const s = await this.sessions.findOne({ id: d.sessionId });
    if (!s || ![s.mentorId, s.menteeId].includes(actor.id)) throw notFound('Session not found');
    if (d.status && s.status !== 'scheduled') throw conflict(`This session is already ${s.status}`);
    if (d.status === 'completed' && new Date(s.scheduledAt).getTime() > Date.now() + 15 * 60_000) throw badRequest('A session can be completed once it has started');
    return this.sessions.findOneAndUpdate({ id: d.sessionId }, { $set: { ...(d.status ? { status: d.status } : {}), ...(d.notes !== undefined ? { notes: d.notes } : {}) } }, { returnDocument: 'after', projection: { _id: 0 } });
  }

  async feedback(actor: Actor, input: unknown) {
    const d = parse(z.object({ sessionId: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default('') }), input);
    const s = await this.sessions.findOne({ id: d.sessionId });
    if (!s || ![s.mentorId, s.menteeId].includes(actor.id)) throw notFound('Session not found');
    if (s.status !== 'completed') throw conflict('Feedback opens once the session is completed');
    if (s.feedback.some(f => f.fromId === actor.id)) throw conflict('You already left feedback for this session');
    const role = s.mentorId === actor.id ? 'mentor' : 'mentee';
    const entry = { fromId: actor.id, role, rating: d.rating, comment: d.comment, createdAt: nowIso() } as const;
    const updated = await this.sessions.findOneAndUpdate({ id: d.sessionId, 'feedback.fromId': { $ne: actor.id } }, { $push: { feedback: entry } }, { returnDocument: 'after', projection: { _id: 0 } });
    if (!updated) throw conflict('You already left feedback for this session');
    // Mentee ratings feed the mentor's public rating (profile-service listens).
    if (role === 'mentee') this.events.publish(EVENTS.mentorshipFeedback, { mentorId: s.mentorId, rating: d.rating, toUserId: s.mentorId, byName: actor.name });
    return updated;
  }

  async mentorReviews(mentorId: string) {
    const list = await this.sessions.find({ mentorId, 'feedback.role': 'mentee' }, PUBLIC).sort({ scheduledAt: -1 }).limit(30).toArray();
    const items = list.flatMap(s => s.feedback.filter(f => f.role === 'mentee').map(f => ({ ...f, sessionId: s.id, scheduledAt: s.scheduledAt })));
    const completed = await this.sessions.countDocuments({ mentorId, status: 'completed' });
    const mentees = (await this.col.distinct('menteeId', { mentorId, status: { $in: ['active', 'ended'] } })).length;
    return { items, completedSessions: completed, mentees };
  }

  async stats() {
    const [byStatus, byDirection, sessions] = await Promise.all([
      this.col.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
      this.col.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$direction', n: { $sum: 1 } } }]).toArray(),
      this.sessions.countDocuments(),
    ]);
    return { byStatus: Object.fromEntries(byStatus.map(x => [x._id, x.n])), byDirection: Object.fromEntries(byDirection.map(x => [x._id, x.n])), sessions };
  }
}
