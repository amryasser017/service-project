import { Injectable } from '@nestjs/common';
import { EVENTS, type Actor } from '@skillbridge/contracts';
import { badRequest, conflict, DatabaseService, escapeRegex, EventBus, forbidden, newId, notFound, nowIso, parse, PUBLIC, slugify, z } from '@skillbridge/service-kit';
import type { Filter, Sort } from 'mongodb';

interface Member { userId: string; role: 'owner' | 'moderator' | 'member'; joinedAt: string }
interface Group {
  id: string; slug: string; name: string; tagline: string; description: string; category: string; color: string;
  icon: string; ownerId: string; members: Member[]; memberCount: number; postCount: number; guidelines: string;
  status: 'active' | 'archived'; createdAt: string; updatedAt: string; lastActivityAt: string;
}
interface Reply { id: string; authorId: string; body: string; createdAt: string }
interface Post {
  id: string; groupId: string; authorId: string; kind: 'discussion' | 'resource' | 'session' | 'project';
  title: string; body: string; link?: string; eventAt?: string; attendees: string[]; replies: Reply[];
  replyCount: number; pinned: boolean; createdAt: string; updatedAt: string;
}

const COLORS = ['teal', 'amber', 'indigo', 'rose', 'emerald', 'sky', 'violet', 'orange'] as const;
const GroupInput = z.object({
  name: z.string().trim().min(4).max(60), tagline: z.string().trim().min(8).max(120),
  description: z.string().trim().min(30, 'Describe the community (30+ characters)').max(2000),
  category: z.string().trim().min(2).max(60), color: z.enum(COLORS).default('teal'),
  icon: z.string().trim().max(30).default('users'), guidelines: z.string().trim().max(2000).default(''),
});
const PostInput = z.object({
  id: z.string(), kind: z.enum(['discussion', 'resource', 'session', 'project']).default('discussion'),
  title: z.string().trim().min(5).max(140), body: z.string().trim().min(10).max(6000),
  link: z.string().trim().max(400).refine(v => !v || /^https?:\/\//.test(v), 'Links must start with http:// or https://').optional(),
  eventAt: z.string().datetime({ offset: true }).optional(),
});

const publicGroup = (g: Group, actor?: Actor) => {
  const { members, ...rest } = g;
  const me = actor ? members.find(m => m.userId === actor.id) : undefined;
  return { ...rest, myRole: me?.role ?? null, memberPreview: members.slice(-8).map(m => m.userId) };
};

@Injectable()
export class CommunityService {
  constructor(private readonly db: DatabaseService, private readonly events: EventBus) {}
  private get groups() { return this.db.collection<Group>('groups'); }
  private get postsCol() { return this.db.collection<Post>('posts'); }

  private async findGroup(idOrSlug: string) {
    const g = await this.groups.findOne({ $or: [{ id: idOrSlug }, { slug: idOrSlug }], status: 'active' }, PUBLIC);
    if (!g) throw notFound('Community not found');
    return g;
  }
  private role(g: Group, userId: string) { return g.members.find(m => m.userId === userId)?.role; }

  async list(q: Record<string, unknown>, actor?: Actor) {
    const filter: Filter<Group> = { status: 'active' };
    if (typeof q.q === 'string' && q.q.trim()) {
      const rx = new RegExp(escapeRegex(q.q.trim().slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { tagline: rx }, { category: rx }];
    }
    if (typeof q.category === 'string' && q.category) filter.category = q.category;
    const sort: Sort = q.sort === 'new' ? { createdAt: -1 as const } : q.sort === 'active' ? { lastActivityAt: -1 as const } : { memberCount: -1 as const };
    const items = await this.groups.find(filter, PUBLIC).sort(sort).limit(60).toArray();
    return { items: items.map(g => publicGroup(g, actor)) };
  }

  async get(idOrSlug: string, actor?: Actor) {
    const g = await this.findGroup(idOrSlug);
    return { ...publicGroup(g, actor), moderators: g.members.filter(m => m.role !== 'member').map(m => m.userId), memberIds: g.members.slice(0, 60).map(m => m.userId) };
  }

  async mine(actor: Actor) {
    const items = await this.groups.find({ 'members.userId': actor.id, status: 'active' }, PUBLIC).sort({ lastActivityAt: -1 }).toArray();
    return { items: items.map(g => publicGroup(g, actor)) };
  }

  async create(actor: Actor, input: unknown) {
    const d = parse(GroupInput, input);
    const slug = slugify(d.name);
    if (!slug) throw badRequest('Choose a name with letters or numbers');
    if (await this.groups.findOne({ slug })) throw conflict('A community with this name already exists');
    if ((await this.groups.countDocuments({ ownerId: actor.id, status: 'active' })) >= 5) throw badRequest('You can own up to 5 communities');
    const now = nowIso();
    const g: Group = { ...d, id: newId('grp'), slug, ownerId: actor.id, members: [{ userId: actor.id, role: 'owner', joinedAt: now }], memberCount: 1, postCount: 0, status: 'active', createdAt: now, updatedAt: now, lastActivityAt: now };
    await this.groups.insertOne({ ...g });
    return publicGroup(g, actor);
  }

  async update(actor: Actor, input: Record<string, unknown>) {
    const g = await this.findGroup(String(input.id));
    if (this.role(g, actor.id) !== 'owner' && actor.role !== 'admin') throw forbidden('Only the owner can edit this community');
    const d = parse(GroupInput.partial(), input);
    await this.groups.updateOne({ id: g.id }, { $set: { ...d, updatedAt: nowIso() } });
    return this.get(g.id, actor);
  }

  async remove(actor: Actor, id: string) {
    const g = await this.findGroup(id);
    if (g.ownerId !== actor.id && actor.role !== 'admin') throw forbidden('Only the owner or an administrator can archive a community');
    await this.groups.updateOne({ id: g.id }, { $set: { status: 'archived', updatedAt: nowIso() } });
    return { archived: true };
  }

  async join(actor: Actor, id: string) {
    const g = await this.findGroup(id);
    if (this.role(g, actor.id)) return publicGroup(g, actor);
    const r = await this.groups.findOneAndUpdate({ id: g.id, 'members.userId': { $ne: actor.id } }, {
      $push: { members: { userId: actor.id, role: 'member', joinedAt: nowIso() } }, $inc: { memberCount: 1 },
    }, { returnDocument: 'after', projection: { _id: 0 } });
    if (r) this.events.publish(EVENTS.communityJoined, { groupId: g.id, slug: g.slug, toUserId: g.ownerId, byName: actor.name, groupName: g.name });
    return publicGroup(r ?? g, actor);
  }

  async leave(actor: Actor, id: string) {
    const g = await this.findGroup(id);
    if (g.ownerId === actor.id) throw badRequest('Owners cannot leave their own community. Archive it instead.');
    const r = await this.groups.updateOne({ id: g.id, 'members.userId': actor.id }, { $pull: { members: { userId: actor.id } }, $inc: { memberCount: -1 } });
    return { left: r.modifiedCount > 0 };
  }

  async posts(id: string, q: Record<string, unknown>, actor?: Actor) {
    const g = await this.findGroup(id);
    const filter: Filter<Post> = { groupId: g.id };
    if (typeof q.kind === 'string' && q.kind) filter.kind = q.kind as Post['kind'];
    const items = await this.postsCol.find(filter, PUBLIC).sort({ pinned: -1, createdAt: -1 }).limit(50).toArray();
    return { items: items.map(p => ({ ...p, attending: actor ? p.attendees.includes(actor.id) : false })) };
  }

  async createPost(actor: Actor, input: unknown) {
    const d = parse(PostInput, input);
    const g = await this.findGroup(d.id);
    if (!this.role(g, actor.id)) throw forbidden('Join the community to post');
    if (d.kind === 'session' && !d.eventAt) throw badRequest('A group session needs a date and time');
    if (d.kind === 'resource' && !d.link) throw badRequest('A shared resource needs a link');
    const now = nowIso();
    const post: Post = { id: newId('pst'), groupId: g.id, authorId: actor.id, kind: d.kind, title: d.title, body: d.body, link: d.link, eventAt: d.eventAt, attendees: d.kind === 'session' ? [actor.id] : [], replies: [], replyCount: 0, pinned: false, createdAt: now, updatedAt: now };
    await this.postsCol.insertOne({ ...post });
    await this.groups.updateOne({ id: g.id }, { $inc: { postCount: 1 }, $set: { lastActivityAt: now } });
    const others = g.members.map(m => m.userId).filter(u => u !== actor.id).slice(0, 200);
    this.events.publish(EVENTS.communityPosted, { groupId: g.id, slug: g.slug, groupName: g.name, postId: post.id, title: post.title, kind: post.kind, toUserIds: others, byName: actor.name });
    return { ...post, attending: post.attendees.includes(actor.id) };
  }

  async reply(actor: Actor, input: unknown) {
    const d = parse(z.object({ postId: z.string(), body: z.string().trim().min(1).max(3000) }), input);
    const post = await this.postsCol.findOne({ id: d.postId });
    if (!post) throw notFound('Post not found');
    const g = await this.findGroup(post.groupId);
    if (!this.role(g, actor.id)) throw forbidden('Join the community to reply');
    const reply: Reply = { id: newId('rpl'), authorId: actor.id, body: d.body, createdAt: nowIso() };
    const r = await this.postsCol.findOneAndUpdate({ id: d.postId }, { $push: { replies: reply }, $inc: { replyCount: 1 }, $set: { updatedAt: reply.createdAt } }, { returnDocument: 'after', projection: { _id: 0 } });
    await this.groups.updateOne({ id: g.id }, { $set: { lastActivityAt: reply.createdAt } });
    return r;
  }

  async rsvp(actor: Actor, postId: string) {
    const post = await this.postsCol.findOne({ id: postId });
    if (!post || post.kind !== 'session') throw notFound('Session not found');
    const g = await this.findGroup(post.groupId);
    if (!this.role(g, actor.id)) throw forbidden('Join the community to attend');
    const going = post.attendees.includes(actor.id);
    await this.postsCol.updateOne({ id: postId }, going ? { $pull: { attendees: actor.id } } : { $addToSet: { attendees: actor.id } });
    return { attending: !going, attendeeCount: post.attendees.length + (going ? -1 : 1) };
  }

  async removePost(actor: Actor, postId: string) {
    const post = await this.postsCol.findOne({ id: postId });
    if (!post) throw notFound('Post not found');
    const g = await this.groups.findOne({ id: post.groupId });
    const role = g ? this.role(g, actor.id) : undefined;
    if (post.authorId !== actor.id && role !== 'owner' && role !== 'moderator' && actor.role !== 'admin') throw forbidden('You cannot remove this post');
    await this.postsCol.deleteOne({ id: postId });
    await this.groups.updateOne({ id: post.groupId }, { $inc: { postCount: -1 } });
    return { deleted: true };
  }

  async stats() {
    const [groups, posts, members] = await Promise.all([
      this.groups.countDocuments({ status: 'active' }), this.postsCol.countDocuments(),
      this.groups.aggregate<{ n: number }>([{ $match: { status: 'active' } }, { $group: { _id: null, n: { $sum: '$memberCount' } } }]).toArray(),
    ]);
    return { groups, posts, memberships: members[0]?.n ?? 0 };
  }
}
