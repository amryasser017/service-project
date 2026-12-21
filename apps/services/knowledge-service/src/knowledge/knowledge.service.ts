import { Injectable } from '@nestjs/common';
import { EVENTS, type Actor } from '@skillbridge/contracts';
import {
  badRequest, conflict, DatabaseService, escapeRegex, EventBus, forbidden, newId, notFound, nowIso, parse, PUBLIC, z,
} from '@skillbridge/service-kit';
import type { Filter, Sort } from 'mongodb';
import { type Experience, type Problem, type Report, type Response, type Visibility } from './model.js';
import { ExperienceInput } from './dto/create-experience.dto.js';
import { ProblemInput } from './dto/create-problem.dto.js';
import { ReportInput } from './dto/create-report.dto.js';
import { ResponseInput } from './dto/create-response.dto.js';

const paging = (q: Record<string, string>, max = 30) => {
  const page = Math.max(1, Number(q.page) || 1);
  const pageSize = Math.min(max, Math.max(1, Number(q.pageSize) || 12));
  return { page, pageSize, skip: (page - 1) * pageSize };
};
const isAdmin = (a?: Actor | null) => a?.role === 'admin';
const STOP = new Set(['the', 'and', 'for', 'with', 'how', 'what', 'our', 'are', 'from', 'that', 'this', 'when', 'into', 'about', 'have', 'has', 'not', 'but', 'you', 'your', 'can', 'need', 'help', 'small', 'make']);

@Injectable()
export class KnowledgeService {
  constructor(private readonly db: DatabaseService, private readonly events: EventBus) {}
  private get exps() { return this.db.collection<Experience>('experiences'); }
  private get probs() { return this.db.collection<Problem>('problems'); }
  private get resps() { return this.db.collection<Response>('responses'); }
  private get reports() { return this.db.collection<Report>('reports'); }
  private get saves() { return this.db.collection<{ userId: string; experienceId: string; createdAt: string }>('saves'); }

  // ------------------------------------------------------------------ Experiences
  async listExperiences(q: Record<string, string>, actor: Actor | null) {
    const { page, pageSize, skip } = paging(q);
    const filter: Filter<Experience> = { status: 'published' };
    if (q.field) filter.field = q.field;
    if (q.category) filter.category = q.category;
    if (q.industry) filter.industry = q.industry;
    if (q.kind === 'experience' || q.kind === 'case_study') filter.kind = q.kind;
    if (q.tag) filter.tags = q.tag.toLowerCase();
    if (q.authorId) {
      filter.authorId = q.authorId;
      if (actor && (actor.id === q.authorId || isAdmin(actor))) delete filter.status;
    }
    if (q.media === 'true') filter['media.0'] = { $exists: true };
    let sort: Sort = { createdAt: -1 };
    if (q.sort === 'popular') sort = { likeCount: -1, views: -1 };
    if (q.sort === 'discussed') sort = { commentCount: -1, createdAt: -1 };
    if (q.q?.trim()) {
      const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 80)), 'i');
      filter.$or = [{ title: rx }, { summary: rx }, { tags: rx }, { field: rx }, { industry: rx }, { challenge: rx }];
    }
    const [items, total] = await Promise.all([
      this.exps.find(filter, { projection: { _id: 0, likes: 0, situation: 0, approach: 0, advice: 0 } }).sort(sort).skip(skip).limit(pageSize).toArray(),
      this.exps.countDocuments(filter),
    ]);
    return { items: items.map(e => ({ ...e, liked: false })), total, page, pageSize };
  }

  async experienceFacets() {
    const facet = (field: string) => this.exps.aggregate<{ _id: string; n: number }>([
      { $match: { status: 'published' } }, ...(field === 'tags' ? [{ $unwind: '$tags' }] : []),
      { $group: { _id: `$${field}`, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 20 },
    ]).toArray();
    const [fields, categories, industries, tags] = await Promise.all([facet('field'), facet('category'), facet('industry'), facet('tags')]);
    const map = (l: { _id: string; n: number }[]) => l.filter(x => x._id).map(x => ({ value: x._id, count: x.n }));
    return { fields: map(fields), categories: map(categories), industries: map(industries), tags: map(tags) };
  }

  async getExperience(id: string, actor: Actor | null, countView = false) {
    const e = await this.exps.findOne({ id }, PUBLIC);
    if (!e || (e.status === 'hidden' && e.authorId !== actor?.id && !isAdmin(actor))) throw notFound('Experience not found');
    if (countView && e.authorId !== actor?.id) await this.exps.updateOne({ id }, { $inc: { views: 1 } });
    const saved = actor ? !!(await this.saves.findOne({ userId: actor.id, experienceId: id })) : false;
    const { likes, ...rest } = e;
    return { ...rest, liked: actor ? likes.includes(actor.id) : false, saved };
  }

  async createExperience(actor: Actor, input: unknown) {
    const d = parse(ExperienceInput, input);
    const now = nowIso();
    const e: Experience = { ...d, id: newId('exp'), authorId: actor.id, status: 'published', views: 0, likes: [], likeCount: 0, saveCount: 0, commentCount: 0, createdAt: now, updatedAt: now };
    await this.exps.insertOne({ ...e });
    this.events.publish(EVENTS.experiencePublished, { experienceId: e.id, authorId: actor.id, authorName: actor.name, title: e.title, field: e.field });
    return this.getExperience(e.id, actor);
  }

  private async ownedExperience(actor: Actor, id: string) {
    const e = await this.exps.findOne({ id });
    if (!e) throw notFound('Experience not found');
    if (e.authorId !== actor.id && !isAdmin(actor)) throw forbidden('Only the author can change this experience');
    return e;
  }

  async updateExperience(actor: Actor, id: string, input: unknown) {
    await this.ownedExperience(actor, id);
    const d = parse(ExperienceInput.partial(), input);
    await this.exps.updateOne({ id }, { $set: { ...d, updatedAt: nowIso() } });
    return this.getExperience(id, actor);
  }

  async removeExperience(actor: Actor, id: string) {
    await this.ownedExperience(actor, id);
    await Promise.all([this.exps.deleteOne({ id }), this.resps.deleteMany({ targetType: 'experience', targetId: id }), this.saves.deleteMany({ experienceId: id })]);
    return { deleted: true };
  }

  async toggleLike(actor: Actor, id: string) {
    const e = await this.exps.findOne({ id, status: 'published' });
    if (!e) throw notFound('Experience not found');
    const liked = e.likes.includes(actor.id);
    await this.exps.updateOne({ id }, liked ? { $pull: { likes: actor.id }, $inc: { likeCount: -1 } } : { $addToSet: { likes: actor.id }, $inc: { likeCount: 1 } });
    if (!liked && e.authorId !== actor.id) this.events.publish(EVENTS.experienceLiked, { experienceId: id, toUserId: e.authorId, byName: actor.name, title: e.title });
    return { liked: !liked, likeCount: e.likeCount + (liked ? -1 : 1) };
  }

  async toggleSave(actor: Actor, id: string) {
    if (!(await this.exps.findOne({ id, status: 'published' }))) throw notFound('Experience not found');
    const r = await this.saves.deleteOne({ userId: actor.id, experienceId: id });
    if (r.deletedCount) { await this.exps.updateOne({ id }, { $inc: { saveCount: -1 } }); return { saved: false }; }
    await this.saves.insertOne({ userId: actor.id, experienceId: id, createdAt: nowIso() }).catch(() => undefined);
    await this.exps.updateOne({ id }, { $inc: { saveCount: 1 } });
    return { saved: true };
  }

  async savedExperiences(actor: Actor) {
    const saved = await this.saves.find({ userId: actor.id }).sort({ createdAt: -1 }).limit(100).toArray();
    const ids = saved.map(s => s.experienceId);
    const items = await this.exps.find({ id: { $in: ids }, status: 'published' }, { projection: { _id: 0, likes: 0 } }).toArray();
    const order = new Map(ids.map((id, i) => [id, i]));
    return { items: items.sort((a, b) => order.get(a.id)! - order.get(b.id)!) };
  }

  // ------------------------------------------------------------------ Problems
  async listProblems(q: Record<string, string>, actor: Actor | null) {
    const { page, pageSize, skip } = paging(q);
    const filter: Filter<Problem> = { visibility: 'published' };
    if (q.status === 'open' || q.status === 'solved') filter.status = q.status;
    if (q.field) filter.field = q.field;
    if (q.category) filter.category = q.category;
    if (q.authorId) filter.authorId = q.authorId;
    if (q.mine === 'true' && actor) filter.authorId = actor.id;
    if (q.following === 'true' && actor) filter.followers = actor.id;
    if (q.q?.trim()) {
      const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 80)), 'i');
      filter.$or = [{ title: rx }, { challenge: rx }, { tags: rx }, { field: rx }];
    }
    let sort: Sort = { createdAt: -1 };
    if (q.sort === 'unanswered') { filter.responseCount = 0; sort = { createdAt: -1 }; }
    if (q.sort === 'active') sort = { updatedAt: -1 };
    const [items, total] = await Promise.all([
      this.probs.find(filter, { projection: { _id: 0, followers: 0 } }).sort(sort).skip(skip).limit(pageSize).toArray(),
      this.probs.countDocuments(filter),
    ]);
    return { items, total, page, pageSize };
  }

  async getProblem(id: string, actor: Actor | null, countView = false) {
    const p = await this.probs.findOne({ id }, PUBLIC);
    if (!p || (p.visibility === 'hidden' && p.authorId !== actor?.id && !isAdmin(actor))) throw notFound('Problem not found');
    if (countView && p.authorId !== actor?.id) await this.probs.updateOne({ id }, { $inc: { views: 1 } });
    const { followers, ...rest } = p;
    return { ...rest, following: actor ? followers.includes(actor.id) : false, followerCount: followers.length };
  }

  async createProblem(actor: Actor, input: unknown) {
    const d = parse(ProblemInput, input);
    const now = nowIso();
    const p: Problem = { ...d, id: newId('prb'), authorId: actor.id, status: 'open', visibility: 'published', views: 0, responseCount: 0, followers: [actor.id], createdAt: now, updatedAt: now };
    await this.probs.insertOne({ ...p });
    return this.getProblem(p.id, actor);
  }

  private async ownedProblem(actor: Actor, id: string) {
    const p = await this.probs.findOne({ id });
    if (!p) throw notFound('Problem not found');
    if (p.authorId !== actor.id && !isAdmin(actor)) throw forbidden('Only the author can change this problem');
    return p;
  }

  async updateProblem(actor: Actor, id: string, input: unknown) {
    await this.ownedProblem(actor, id);
    const d = parse(ProblemInput.partial(), input);
    await this.probs.updateOne({ id }, { $set: { ...d, updatedAt: nowIso() } });
    return this.getProblem(id, actor);
  }

  async removeProblem(actor: Actor, id: string) {
    await this.ownedProblem(actor, id);
    await Promise.all([this.probs.deleteOne({ id }), this.resps.deleteMany({ targetType: 'problem', targetId: id })]);
    return { deleted: true };
  }

  async toggleFollow(actor: Actor, id: string) {
    const p = await this.probs.findOne({ id });
    if (!p) throw notFound('Problem not found');
    const following = p.followers.includes(actor.id);
    await this.probs.updateOne({ id }, following ? { $pull: { followers: actor.id } } : { $addToSet: { followers: actor.id } });
    return { following: !following };
  }

  /**
   * The bridge between Problems and Experience Legacy: find experiences that faced
   * a similar challenge, so knowledge is reused instead of recreated.
   */
  async relatedExperiences(problemId: string) {
    const p = await this.probs.findOne({ id: problemId });
    if (!p) throw notFound('Problem not found');
    return this.searchRelated(`${p.title} ${p.tags.join(' ')} ${p.field} ${p.category}`, p.field);
  }

  async searchRelated(text: string, field?: string) {
    const words = [...new Set(text.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]{2,}/g) ?? [])].filter(w => !STOP.has(w)).slice(0, 20);
    if (!words.length && !field) return { items: [] };
    let items: (Experience & { score?: number })[] = [];
    if (words.length) {
      items = await this.exps.find({ status: 'published', $text: { $search: words.join(' ') } }, { projection: { _id: 0, likes: 0, score: { $meta: 'textScore' } } })
        .sort({ score: { $meta: 'textScore' } }).limit(6).toArray();
    }
    if (items.length < 3 && field) {
      const more = await this.exps.find({ status: 'published', field, id: { $nin: items.map(i => i.id) } }, { projection: { _id: 0, likes: 0 } }).sort({ likeCount: -1 }).limit(3 - items.length).toArray();
      items = [...items, ...more];
    }
    return { items: items.map(({ situation: _s, approach: _a, advice: _ad, ...e }) => e) };
  }

  // ------------------------------------------------------------------ Responses (threaded)
  async listResponses(targetType: 'problem' | 'experience', targetId: string) {
    const items = await this.resps.find({ targetType, targetId, status: 'published' }, PUBLIC).sort({ accepted: -1, createdAt: 1 }).toArray();
    return { items };
  }

  async addResponse(actor: Actor, targetType: 'problem' | 'experience', targetId: string, input: unknown) {
    const d = parse(ResponseInput, input);
    const target = targetType === 'problem'
      ? await this.probs.findOne({ id: targetId, visibility: 'published' })
      : await this.exps.findOne({ id: targetId, status: 'published' });
    if (!target) throw notFound(`${targetType === 'problem' ? 'Problem' : 'Experience'} not found`);
    if (d.parentId) {
      const parent = await this.resps.findOne({ id: d.parentId, targetId });
      if (!parent) throw badRequest('The message you reply to no longer exists');
      if (parent.parentId) d.parentId = parent.parentId; // keep threads two levels deep
    }
    if (d.linkedExperienceId && !(await this.exps.findOne({ id: d.linkedExperienceId, status: 'published' }))) throw badRequest('Linked experience not found');
    if (targetType === 'experience') d.kind = d.kind === 'question' ? 'question' : 'comment';
    const now = nowIso();
    const r: Response = { id: newId('rsp'), targetType, targetId, authorId: actor.id, ...d, helpful: [], helpfulCount: 0, accepted: false, status: 'published', createdAt: now, updatedAt: now };
    await this.resps.insertOne({ ...r });
    if (targetType === 'problem') {
      const p = target as Problem;
      await this.probs.updateOne({ id: targetId }, { $inc: { responseCount: 1 }, $set: { updatedAt: now }, $addToSet: { followers: actor.id } });
      const notify = p.followers.filter(f => f !== actor.id);
      this.events.publish(EVENTS.problemResponded, { problemId: targetId, title: p.title, toUserIds: notify, byName: actor.name, kind: r.kind, authorId: p.authorId });
    } else {
      await this.exps.updateOne({ id: targetId }, { $inc: { commentCount: 1 } });
    }
    const { _id, ...clean } = r as Response & { _id?: unknown };
    return clean;
  }

  async toggleHelpful(actor: Actor, id: string) {
    const r = await this.resps.findOne({ id });
    if (!r) throw notFound('Response not found');
    if (r.authorId === actor.id) throw badRequest('You cannot mark your own response as helpful');
    const on = r.helpful.includes(actor.id);
    await this.resps.updateOne({ id }, on ? { $pull: { helpful: actor.id }, $inc: { helpfulCount: -1 } } : { $addToSet: { helpful: actor.id }, $inc: { helpfulCount: 1 } });
    return { helpful: !on, helpfulCount: r.helpfulCount + (on ? -1 : 1) };
  }

  async removeResponse(actor: Actor, id: string) {
    const r = await this.resps.findOne({ id });
    if (!r) throw notFound('Response not found');
    if (r.authorId !== actor.id && !isAdmin(actor)) throw forbidden('Only the author can delete this response');
    if (r.accepted) throw conflict('An accepted solution cannot be deleted');
    await this.resps.deleteMany({ $or: [{ id }, { parentId: id }] });
    if (r.targetType === 'problem') await this.probs.updateOne({ id: r.targetId }, { $inc: { responseCount: -1 } });
    else await this.exps.updateOne({ id: r.targetId }, { $inc: { commentCount: -1 } });
    return { deleted: true };
  }

  async acceptSolution(actor: Actor, problemId: string, responseId: string) {
    const p = await this.probs.findOne({ id: problemId });
    if (!p) throw notFound('Problem not found');
    if (p.authorId !== actor.id) throw forbidden('Only the person who published the problem can accept a solution');
    if (p.status === 'solved') throw conflict('A solution was already accepted');
    const r = await this.resps.findOne({ id: responseId, targetType: 'problem', targetId: problemId });
    if (!r) throw notFound('Response not found');
    if (r.authorId === actor.id) throw badRequest('You cannot accept your own response');
    const solved = await this.probs.findOneAndUpdate({ id: problemId, status: 'open' }, { $set: { status: 'solved', acceptedResponseId: responseId, updatedAt: nowIso() } });
    if (!solved) throw conflict('A solution was already accepted');
    await this.resps.updateOne({ id: responseId }, { $set: { accepted: true } });
    // wallet-service rewards the helper with a contribution credit; notification-service tells them.
    this.events.publish(EVENTS.problemSolved, { problemId, responseId, helperId: r.authorId, authorId: p.authorId, title: p.title, byName: actor.name });
    return this.getProblem(problemId, actor);
  }

  async authorSummary(authorId: string) {
    const [experiences, problems, solutions, likes] = await Promise.all([
      this.exps.countDocuments({ authorId, status: 'published' }),
      this.probs.countDocuments({ authorId, visibility: 'published' }),
      this.resps.countDocuments({ authorId, accepted: true }),
      this.exps.aggregate<{ n: number }>([{ $match: { authorId } }, { $group: { _id: null, n: { $sum: '$likeCount' } } }]).toArray(),
    ]);
    return { experiences, problems, acceptedSolutions: solutions, likesReceived: likes[0]?.n ?? 0 };
  }

  // ------------------------------------------------------------------ Moderation
  async createReport(actor: Actor, input: unknown) {
    const d = parse(ReportInput, input);
    const dup = await this.reports.findOne({ reporterId: actor.id, targetType: d.targetType, targetId: d.targetId, status: 'open' });
    if (dup) return dup;
    const r: Report = { id: newId('rpt'), reporterId: actor.id, ...d, status: 'open', createdAt: nowIso() };
    await this.reports.insertOne({ ...r });
    return { id: r.id, status: r.status };
  }

  listReports(status?: string) {
    const filter: Filter<Report> = status === 'open' || status === 'dismissed' || status === 'actioned' ? { status } : {};
    return this.reports.find(filter, PUBLIC).sort({ createdAt: -1 }).limit(200).toArray().then(items => ({ items }));
  }

  async resolveReport(admin: Actor, id: string, input: unknown) {
    const d = parse(z.object({ status: z.enum(['dismissed', 'actioned']), resolution: z.string().trim().max(300).default('') }), input);
    const r = await this.reports.findOneAndUpdate({ id }, { $set: { ...d, resolvedBy: admin.id, resolvedAt: nowIso() } }, { returnDocument: 'after', projection: { _id: 0 } });
    if (!r) throw notFound('Report not found');
    return r;
  }

  async setVisibility(type: string, id: string, status: Visibility) {
    const result = type === 'experience' ? await this.exps.updateOne({ id }, { $set: { status } })
      : type === 'problem' ? await this.probs.updateOne({ id }, { $set: { visibility: status } })
      : type === 'response' ? await this.resps.updateOne({ id }, { $set: { status } }) : null;
    if (!result) throw badRequest('Unknown content type');
    if (!result.matchedCount) throw notFound('Content not found');
    return { id, type, status };
  }

  async adminContent(q: Record<string, string>) {
    const rx = q.q ? new RegExp(escapeRegex(q.q.slice(0, 60)), 'i') : null;
    const [experiences, problems] = await Promise.all([
      this.exps.find(rx ? { title: rx } : {}, { projection: { _id: 0, id: 1, title: 1, authorId: 1, status: 1, createdAt: 1, likeCount: 1, views: 1, kind: 1 } }).sort({ createdAt: -1 }).limit(50).toArray(),
      this.probs.find(rx ? { title: rx } : {}, { projection: { _id: 0, id: 1, title: 1, authorId: 1, visibility: 1, status: 1, createdAt: 1, responseCount: 1 } }).sort({ createdAt: -1 }).limit(50).toArray(),
    ]);
    return { experiences, problems };
  }

  async stats() {
    const [experiences, caseStudies, problems, solved, responses, openReports, withMedia] = await Promise.all([
      this.exps.countDocuments({ kind: 'experience' }), this.exps.countDocuments({ kind: 'case_study' }),
      this.probs.countDocuments(), this.probs.countDocuments({ status: 'solved' }), this.resps.countDocuments(),
      this.reports.countDocuments({ status: 'open' }), this.exps.countDocuments({ 'media.0': { $exists: true } }),
    ]);
    const fields = await this.exps.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$field', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]).toArray();
    return { experiences, caseStudies, problems, solved, responses, openReports, withMedia, topFields: fields.map(f => ({ name: f._id, count: f.n })) };
  }
}
