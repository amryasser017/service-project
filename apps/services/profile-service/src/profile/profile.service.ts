import { Injectable } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import {
  badRequest, conflict, DatabaseService, escapeRegex, newId, notFound, nowIso, parse, PUBLIC, slugify, z,
} from '@skillbridge/service-kit';
import type { Filter } from 'mongodb';

const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
const FORMATS = ['online', 'in_person', 'hybrid', 'async'] as const;
const STAGES = ['student', 'graduate', 'early_career', 'experienced', 'retired'] as const;

export interface OfferedSkill {
  id: string; key: string; name: string; category: string; level: (typeof LEVELS)[number]; description: string;
  teachingExperience: string; availability: string; format: (typeof FORMATS)[number]; language: string; createdAt: string;
}
export interface WantedSkill {
  id: string; key: string; name: string; category: string; currentLevel: (typeof LEVELS)[number]; objective: string;
  format: (typeof FORMATS)[number]; language: string; createdAt: string;
}
export interface MentorProfile {
  enabled: boolean; expertise: string[]; topics: string[]; availability: string; format: (typeof FORMATS)[number];
  bio: string; directions: ('traditional' | 'reverse')[]; rating: number; ratingCount: number;
}
export interface Profile {
  userId: string; name: string; headline: string; bio: string; location: string; languages: string[];
  careerStage: (typeof STAGES)[number]; yearsExperience: number; fields: string[]; interests: string[]; avatarHue: number;
  skillsOffered: OfferedSkill[]; skillsWanted: WantedSkill[]; mentor: MentorProfile;
  stats: { sessionsTaught: number; sessionsLearned: number }; createdAt: string; updatedAt: string;
}

const tagList = (max: number) => z.array(z.string().trim().min(1).max(40)).max(max);

const ProfileUpdate = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(1500).optional(),
  location: z.string().trim().max(80).optional(),
  languages: tagList(8).optional(),
  careerStage: z.enum(STAGES).optional(),
  yearsExperience: z.number().int().min(0).max(70).optional(),
  fields: tagList(8).optional(),
  interests: tagList(15).optional(),
});
const OfferedInput = z.object({
  name: z.string().trim().min(2).max(60), category: z.string().trim().min(2).max(60),
  level: z.enum(LEVELS), description: z.string().trim().max(800).default(''),
  teachingExperience: z.string().trim().max(300).default(''), availability: z.string().trim().max(120).default(''),
  format: z.enum(FORMATS).default('online'), language: z.string().trim().min(2).max(30).default('English'),
});
const WantedInput = z.object({
  name: z.string().trim().min(2).max(60), category: z.string().trim().min(2).max(60),
  currentLevel: z.enum(LEVELS).default('beginner'), objective: z.string().trim().max(500).default(''),
  format: z.enum(FORMATS).default('online'), language: z.string().trim().min(2).max(30).default('English'),
});
const MentorInput = z.object({
  enabled: z.boolean(), expertise: tagList(10).default([]), topics: tagList(10).default([]),
  availability: z.string().trim().max(120).default(''), format: z.enum(FORMATS).default('online'),
  bio: z.string().trim().max(1000).default(''),
  directions: z.array(z.enum(['traditional', 'reverse'])).min(1).default(['traditional']),
});

export const skillKey = (name: string) => name.toLowerCase().replace(/\s+/g, ' ').trim();
const hueFor = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const page = (q: Record<string, unknown>, max = 30) => {
  const p = Math.max(1, Number(q.page) || 1);
  const s = Math.min(max, Math.max(1, Number(q.pageSize) || 12));
  return { page: p, pageSize: s, skip: (p - 1) * s };
};

/** The minimal public "card" other services and lists use to show a person. */
export const summary = (p: Profile) => ({
  userId: p.userId, name: p.name, headline: p.headline, avatarHue: p.avatarHue, careerStage: p.careerStage,
  location: p.location, yearsExperience: p.yearsExperience, languages: p.languages,
  mentor: p.mentor?.enabled ?? false, rating: p.mentor?.rating ?? 0,
});

@Injectable()
export class ProfileService {
  constructor(private readonly db: DatabaseService) {}
  private get profiles() { return this.db.collection<Profile>('profiles'); }
  private get cats() { return this.db.collection<{ id: string; name: string; slug: string; icon: string; description: string; order: number }>('categories'); }

  async ensure(userId: string, name: string): Promise<Profile> {
    const now = nowIso();
    const blank: Omit<Profile, 'userId' | 'name'> = {
      headline: '', bio: '', location: '', languages: ['English'], careerStage: 'early_career', yearsExperience: 0,
      fields: [], interests: [], avatarHue: hueFor(userId), skillsOffered: [], skillsWanted: [],
      mentor: { enabled: false, expertise: [], topics: [], availability: '', format: 'online', bio: '', directions: ['traditional'], rating: 0, ratingCount: 0 },
      stats: { sessionsTaught: 0, sessionsLearned: 0 }, createdAt: now, updatedAt: now,
    };
    await this.profiles.updateOne({ userId }, { $setOnInsert: { userId, name, ...blank } }, { upsert: true })
      .catch(e => { if ((e as { code?: number }).code !== 11000) throw e; });
    return (await this.profiles.findOne({ userId }, PUBLIC))!;
  }

  me(actor: Actor) { return this.ensure(actor.id, actor.name ?? 'New member'); }

  async get(userId: string) {
    const p = await this.profiles.findOne({ userId }, PUBLIC);
    if (!p) throw notFound('Profile not found');
    return p;
  }

  async batch(ids: string[] = []) {
    const unique = [...new Set(ids.filter(Boolean))].slice(0, 200);
    if (!unique.length) return [];
    const list = await this.profiles.find({ userId: { $in: unique } }, PUBLIC).toArray();
    return list.map(summary);
  }

  async update(actor: Actor, input: unknown) {
    const changes = parse(ProfileUpdate, input);
    await this.ensure(actor.id, actor.name ?? 'Member');
    await this.profiles.updateOne({ userId: actor.id }, { $set: { ...changes, updatedAt: nowIso() } });
    return this.get(actor.id);
  }

  rename(userId: string, name: string) { return this.profiles.updateOne({ userId }, { $set: { name, updatedAt: nowIso() } }); }

  async addSkill(actor: Actor, input: Record<string, unknown>) {
    const kind = input.kind === 'wanted' ? 'wanted' : 'offered';
    const profile = await this.ensure(actor.id, actor.name ?? 'Member');
    const list = kind === 'offered' ? profile.skillsOffered : profile.skillsWanted;
    if (list.length >= 15) throw badRequest('You can list up to 15 skills in each section');
    const base = parse(kind === 'offered' ? OfferedInput : WantedInput, input.skill);
    const key = skillKey(base.name);
    if (list.some(s => s.key === key)) throw conflict(`"${base.name}" is already in your list`);
    const skill = { ...base, id: newId('skl'), key, createdAt: nowIso() };
    const field = kind === 'offered' ? 'skillsOffered' : 'skillsWanted';
    await this.profiles.updateOne({ userId: actor.id }, { $push: { [field]: skill } as never, $set: { updatedAt: nowIso() } });
    return skill;
  }

  async updateSkill(actor: Actor, input: Record<string, unknown>) {
    const kind = input.kind === 'wanted' ? 'wanted' : 'offered';
    const field = kind === 'offered' ? 'skillsOffered' : 'skillsWanted';
    const base = parse(kind === 'offered' ? OfferedInput : WantedInput, input.skill);
    const set = Object.fromEntries(Object.entries({ ...base, key: skillKey(base.name) }).map(([k, v]) => [`${field}.$.${k}`, v]));
    const r = await this.profiles.updateOne({ userId: actor.id, [`${field}.id`]: String(input.skillId) }, { $set: { ...set, updatedAt: nowIso() } });
    if (!r.matchedCount) throw notFound('Skill not found');
    return this.get(actor.id);
  }

  async removeSkill(actor: Actor, input: Record<string, unknown>) {
    const field = input.kind === 'wanted' ? 'skillsWanted' : 'skillsOffered';
    const r = await this.profiles.updateOne({ userId: actor.id }, { $pull: { [field]: { id: String(input.skillId) } } as never });
    if (!r.modifiedCount) throw notFound('Skill not found');
    return { removed: true };
  }

  /** Explore Skills: one row per offered (or wanted) skill, with the person who has it. */
  async searchSkills(q: Record<string, unknown>, actor?: Actor) {
    const { page: p, pageSize, skip } = page(q);
    const field = q.kind === 'wanted' ? 'skillsWanted' : 'skillsOffered';
    const match: Record<string, unknown> = {};
    if (typeof q.q === 'string' && q.q.trim()) match[`${field}.name`] = new RegExp(escapeRegex(q.q.trim().slice(0, 60)), 'i');
    if (typeof q.category === 'string' && q.category) match[`${field}.category`] = q.category;
    if (typeof q.level === 'string' && q.level) match[`${field}.${field === 'skillsOffered' ? 'level' : 'currentLevel'}`] = q.level;
    if (typeof q.format === 'string' && q.format) match[`${field}.format`] = q.format;
    if (typeof q.language === 'string' && q.language) match[`${field}.language`] = new RegExp(`^${escapeRegex(q.language)}$`, 'i');
    const pre: Record<string, unknown> = actor ? { userId: { $ne: actor.id } } : {};
    const pipeline = [
      { $match: pre }, { $unwind: `$${field}` }, { $match: match },
      { $sort: { [`${field}.createdAt`]: -1 } },
      { $facet: { items: [{ $skip: skip }, { $limit: pageSize }], total: [{ $count: 'n' }] } },
    ];
    const [res] = await this.profiles.aggregate<{ items: (Profile & { skillsOffered: OfferedSkill; skillsWanted: WantedSkill })[]; total: { n: number }[] }>(pipeline).toArray();
    const items = (res?.items ?? []).map(doc => ({
      skill: doc[field],
      person: summary({ ...doc, skillsOffered: [], skillsWanted: [] } as Profile),
    }));
    return { items, total: res?.total[0]?.n ?? 0, page: p, pageSize };
  }

  async directory(q: Record<string, unknown>, actor?: Actor) {
    const { page: p, pageSize, skip } = page(q, 48);
    const filter: Filter<Profile> = {};
    if (actor) filter.userId = { $ne: actor.id };
    if (typeof q.q === 'string' && q.q.trim()) {
      const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { headline: rx }, { fields: rx }, { 'skillsOffered.name': rx }];
    }
    if (typeof q.careerStage === 'string' && (STAGES as readonly string[]).includes(q.careerStage)) filter.careerStage = q.careerStage as Profile['careerStage'];
    const [items, total] = await Promise.all([
      this.profiles.find(filter, PUBLIC).sort({ updatedAt: -1 }).skip(skip).limit(pageSize).toArray(),
      this.profiles.countDocuments(filter),
    ]);
    return {
      items: items.map(i => ({ ...summary(i), skillsOffered: i.skillsOffered.slice(0, 4).map(s => s.name), skillsWanted: i.skillsWanted.slice(0, 3).map(s => s.name) })),
      total, page: p, pageSize,
    };
  }

  /**
   * Smart Skill Matching, deterministic part. Ordinary queries and a transparent score
   * do the heavy lifting; AI is only used on demand to explain a single match.
   */
  async matches(actor: Actor) {
    const me = await this.me(actor);
    const wantedKeys = me.skillsWanted.map(s => s.key);
    const offeredKeys = me.skillsOffered.map(s => s.key);
    const wantedCats = [...new Set(me.skillsWanted.map(s => s.category))];
    if (!wantedKeys.length && !offeredKeys.length) return { items: [], hint: 'Add skills you can teach and skills you want to learn to get matches.' };

    const candidates = await this.profiles.find({
      userId: { $ne: actor.id },
      $or: [
        { 'skillsOffered.key': { $in: wantedKeys } },
        { 'skillsWanted.key': { $in: offeredKeys } },
        { 'skillsOffered.category': { $in: wantedCats } },
      ],
    }, PUBLIC).limit(300).toArray();

    const myLangs = new Set(me.languages.map(l => l.toLowerCase()));
    const scored = candidates.map(c => {
      const reasons: string[] = [];
      let score = 0;
      const teaches = c.skillsOffered.filter(s => wantedKeys.includes(s.key));
      const wants = c.skillsWanted.filter(s => offeredKeys.includes(s.key));
      const related = teaches.length ? [] : c.skillsOffered.filter(s => wantedCats.includes(s.category)).slice(0, 2);
      if (teaches.length) { score += 40 + Math.min(teaches.length - 1, 2) * 10; reasons.push(`Teaches ${teaches.map(s => s.name).join(', ')}`); }
      if (wants.length) { score += 30; reasons.push(`Wants to learn ${wants.map(s => s.name).join(', ')}, which you teach`); }
      if (teaches.length && wants.length) { score += 15; reasons.push('A direct skill swap is possible'); }
      if (related.length) { score += 12; reasons.push(`Teaches related ${related[0]!.category} skills`); }
      const sharedLang = c.languages.find(l => myLangs.has(l.toLowerCase()));
      if (sharedLang) { score += 8; reasons.push(`Speaks ${sharedLang}`); }
      if (teaches.some(s => s.level === 'advanced' || s.level === 'expert')) score += 5;
      if (c.careerStage !== me.careerStage && (c.careerStage === 'retired' || me.careerStage === 'retired' || c.careerStage === 'student' || me.careerStage === 'student')) {
        score += 4; reasons.push('Cross-generation learning');
      }
      return {
        person: summary(c), score: Math.min(100, score), reasons,
        exchangeType: teaches.length && wants.length ? 'direct' : 'credit',
        theyTeach: (teaches.length ? teaches : related).map(s => ({ id: s.id, name: s.name, level: s.level, format: s.format })),
        theyWant: wants.map(s => ({ id: s.id, name: s.name })),
      };
    }).filter(m => m.score >= 20).sort((a, b) => b.score - a.score).slice(0, 12);
    return { items: scored };
  }

  async mentors(q: Record<string, unknown>, actor?: Actor) {
    const { page: p, pageSize, skip } = page(q, 30);
    const filter: Filter<Profile> = { 'mentor.enabled': true };
    if (actor) filter.userId = { $ne: actor.id };
    if (typeof q.q === 'string' && q.q.trim()) {
      const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { headline: rx }, { 'mentor.expertise': rx }, { 'mentor.topics': rx }, { fields: rx }];
    }
    if (q.direction === 'reverse' || q.direction === 'traditional') filter['mentor.directions'] = q.direction;
    if (typeof q.careerStage === 'string' && q.careerStage) filter.careerStage = q.careerStage as Profile['careerStage'];
    const [items, total] = await Promise.all([
      this.profiles.find(filter, PUBLIC).sort({ 'mentor.rating': -1, yearsExperience: -1 }).skip(skip).limit(pageSize).toArray(),
      this.profiles.countDocuments(filter),
    ]);
    return { items: items.map(i => ({ ...summary(i), mentorProfile: i.mentor, fields: i.fields, bio: i.bio })), total, page: p, pageSize };
  }

  async updateMentor(actor: Actor, input: Record<string, unknown>) {
    const m = parse(MentorInput, input.mentor ?? input);
    if (m.enabled && (!m.expertise.length || m.bio.length < 20)) throw badRequest('Add at least one area of expertise and a short mentor bio (20+ characters)');
    const current = await this.me(actor);
    await this.profiles.updateOne({ userId: actor.id }, {
      $set: { mentor: { ...m, rating: current.mentor.rating ?? 0, ratingCount: current.mentor.ratingCount ?? 0 }, updatedAt: nowIso() },
    });
    return this.get(actor.id);
  }

  async rateMentor(mentorId: string, rating: number) {
    const p = await this.profiles.findOne({ userId: mentorId });
    if (!p || !(rating >= 1 && rating <= 5)) return;
    const count = (p.mentor.ratingCount ?? 0) + 1;
    const avg = Math.round((((p.mentor.rating ?? 0) * (count - 1) + rating) / count) * 10) / 10;
    await this.profiles.updateOne({ userId: mentorId }, { $set: { 'mentor.rating': avg, 'mentor.ratingCount': count } });
  }

  async countSessions(e: { teacherIds: string[]; learnerIds: string[] }) {
    if (e.teacherIds?.length) await this.profiles.updateMany({ userId: { $in: e.teacherIds } }, { $inc: { 'stats.sessionsTaught': 1 } });
    if (e.learnerIds?.length) await this.profiles.updateMany({ userId: { $in: e.learnerIds } }, { $inc: { 'stats.sessionsLearned': 1 } });
  }

  async categories() {
    const [cats, counts] = await Promise.all([
      this.cats.find({}, PUBLIC).sort({ order: 1 }).toArray(),
      this.profiles.aggregate<{ _id: string; n: number }>([{ $unwind: '$skillsOffered' }, { $group: { _id: '$skillsOffered.category', n: { $sum: 1 } } }]).toArray(),
    ]);
    const map = new Map(counts.map(c => [c._id, c.n]));
    return cats.map(c => ({ ...c, skillCount: map.get(c.name) ?? 0 }));
  }

  async createCategory(input: unknown) {
    const c = parse(z.object({ name: z.string().trim().min(2).max(60), icon: z.string().trim().max(30).default('sparkles'), description: z.string().trim().max(160).default('') }), input);
    const slug = slugify(c.name);
    if (await this.cats.findOne({ slug })) throw conflict('Category already exists');
    const doc = { id: newId('cat'), slug, order: await this.cats.countDocuments(), ...c };
    await this.cats.insertOne({ ...doc });
    return doc;
  }

  async deleteCategory(id: string) {
    const r = await this.cats.deleteOne({ id });
    if (!r.deletedCount) throw notFound('Category not found');
    return { deleted: true };
  }

  async stats() {
    const [people, mentors, offered, wanted, stages] = await Promise.all([
      this.profiles.countDocuments(), this.profiles.countDocuments({ 'mentor.enabled': true }),
      this.profiles.aggregate<{ n: number }>([{ $project: { n: { $size: '$skillsOffered' } } }, { $group: { _id: null, n: { $sum: '$n' } } }]).toArray(),
      this.profiles.aggregate<{ n: number }>([{ $project: { n: { $size: '$skillsWanted' } } }, { $group: { _id: null, n: { $sum: '$n' } } }]).toArray(),
      this.profiles.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$careerStage', n: { $sum: 1 } } }]).toArray(),
    ]);
    return { people, mentors, skillsOffered: offered[0]?.n ?? 0, skillsWanted: wanted[0]?.n ?? 0, careerStages: Object.fromEntries(stages.map(s => [s._id, s.n])) };
  }
}
