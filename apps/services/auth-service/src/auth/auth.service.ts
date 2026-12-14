import { Injectable } from '@nestjs/common';
import { EVENTS, type Role } from '@skillbridge/contracts';
import {
  badRequest, conflict, DatabaseService, env, envInt, escapeRegex, EventBus, forbidden, newId, notFound, nowIso,
  parse, PUBLIC, signJwt, unauthorized, z,
} from '@skillbridge/service-kit';
import { hashPassword, verifyPassword } from './password.js';

interface Account {
  id: string; email: string; name: string; passwordHash: string; role: Role;
  status: 'active' | 'suspended'; createdAt: string; lastLoginAt?: string;
}

const RegisterInput = z.object({
  name: z.string().trim().min(2, 'Name must have at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(120),
  password: z.string().min(8, 'Password must have at least 8 characters').max(128)
    .refine(p => /[A-Za-z]/.test(p) && /\d/.test(p), 'Password must contain letters and numbers'),
});
const LoginInput = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) });
const AdminUpdate = z.object({ role: z.enum(['user', 'admin']).optional(), status: z.enum(['active', 'suspended']).optional() });

const publicAccount = ({ passwordHash: _p, ...rest }: Account) => rest;

@Injectable()
export class AuthService {
  private readonly secret = env('JWT_SECRET', 'dev-jwt-secret-change-me');
  private readonly ttl = envInt('JWT_TTL_SECONDS', 60 * 60 * 24 * 7);
  private readonly adminEmails = env('ADMIN_EMAILS', 'admin@skillbridge.dev').split(',').map(e => e.trim().toLowerCase());

  constructor(private readonly db: DatabaseService, private readonly events: EventBus) {}
  private get accounts() { return this.db.collection<Account>('accounts'); }

  private issue(account: Account) {
    const token = signJwt({ sub: account.id, role: account.role, name: account.name }, this.secret, this.ttl);
    return { token, expiresIn: this.ttl, user: publicAccount(account) };
  }

  async register(input: unknown) {
    const data = parse(RegisterInput, input);
    if (await this.accounts.findOne({ email: data.email })) throw conflict('An account with this email already exists');
    const account: Account = {
      id: newId('usr'), email: data.email, name: data.name, passwordHash: await hashPassword(data.password),
      role: this.adminEmails.includes(data.email) ? 'admin' : 'user', status: 'active', createdAt: nowIso(),
    };
    try {
      await this.accounts.insertOne({ ...account });
    } catch (e) {
      if ((e as { code?: number }).code === 11000) throw conflict('An account with this email already exists');
      throw e;
    }
    // Other services react on their own: profile-service creates the profile,
    // wallet-service grants starter credits, notification-service sends a welcome.
    this.events.publish(EVENTS.userRegistered, { userId: account.id, name: account.name, email: account.email });
    return this.issue(account);
  }

  async login(input: unknown) {
    const data = parse(LoginInput, input);
    const account = await this.accounts.findOne({ email: data.email });
    // Same message for unknown email and wrong password: do not leak which accounts exist.
    if (!account || !(await verifyPassword(data.password, account.passwordHash))) throw unauthorized('Incorrect email or password');
    if (account.status === 'suspended') throw forbidden('This account is suspended. Contact the SkillBridge team.');
    await this.accounts.updateOne({ id: account.id }, { $set: { lastLoginAt: nowIso() } });
    return this.issue(account);
  }

  async getAccount(id: string) {
    const account = await this.accounts.findOne({ id }, PUBLIC);
    if (!account) throw notFound('Account not found');
    if (account.status === 'suspended') throw forbidden('This account is suspended');
    return publicAccount(account);
  }

  async updateName(id: string, input: unknown) {
    const { name } = parse(z.object({ name: z.string().trim().min(2).max(60) }), input);
    await this.accounts.updateOne({ id }, { $set: { name } });
    this.events.publish(EVENTS.userUpdated, { userId: id, name });
    const account = await this.accounts.findOne({ id });
    return this.issue(account!);
  }

  async changePassword(id: string, input: unknown) {
    const data = parse(z.object({ currentPassword: z.string().min(1), newPassword: RegisterInput.shape.password }), input);
    const account = await this.accounts.findOne({ id });
    if (!account || !(await verifyPassword(data.currentPassword, account.passwordHash))) throw badRequest('Current password is incorrect');
    await this.accounts.updateOne({ id }, { $set: { passwordHash: await hashPassword(data.newPassword) } });
    return { changed: true };
  }

  async list(q: Record<string, string>) {
    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(q.pageSize) || 25));
    const filter: Record<string, unknown> = {};
    if (q.search) {
      const rx = new RegExp(escapeRegex(q.search.slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    if (q.status === 'active' || q.status === 'suspended') filter.status = q.status;
    if (q.role === 'user' || q.role === 'admin') filter.role = q.role;
    const [items, total] = await Promise.all([
      this.accounts.find(filter, { projection: { _id: 0, passwordHash: 0 } }).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).toArray(),
      this.accounts.countDocuments(filter),
    ]);
    return { items, total, page, pageSize };
  }

  async adminUpdate(adminId: string, id: string, input: unknown) {
    const changes = parse(AdminUpdate, input);
    if (id === adminId && (changes.status === 'suspended' || changes.role === 'user')) throw badRequest('You cannot suspend or demote yourself');
    const updated = await this.accounts.findOneAndUpdate({ id }, { $set: changes }, { returnDocument: 'after', projection: { _id: 0, passwordHash: 0 } });
    if (!updated) throw notFound('Account not found');
    return updated;
  }

  async stats() {
    const since = new Date(Date.now() - 7 * 86400_000).toISOString();
    const [total, suspended, admins, newThisWeek] = await Promise.all([
      this.accounts.countDocuments(), this.accounts.countDocuments({ status: 'suspended' }),
      this.accounts.countDocuments({ role: 'admin' }), this.accounts.countDocuments({ createdAt: { $gte: since } }),
    ]);
    return { total, suspended, admins, newThisWeek };
  }
}
