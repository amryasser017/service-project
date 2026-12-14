import { Injectable, Logger } from '@nestjs/common';
import { EVENTS } from '@skillbridge/contracts';
import {
  badRequest, conflict, DatabaseService, EventBus, newId, notFound, nowIso, parse, PUBLIC, z,
} from '@skillbridge/service-kit';

export const WELCOME_CREDITS = 3;
export const CONTRIBUTION_CREDITS = 1;

interface Account { userId: string; balance: number; held: number; earned: number; spent: number; createdAt: string; updatedAt: string }
type TxType = 'welcome' | 'hold' | 'refund' | 'earn' | 'settled' | 'contribution' | 'admin_adjustment';
interface Transaction {
  id: string; userId: string; type: TxType; amount: number; balanceAfter: number; description: string;
  ref?: { type: string; id: string }; counterpartyId?: string; idempotencyKey?: string; createdAt: string;
}
interface Hold {
  id: string; payerId: string; payeeId: string; amount: number; status: 'held' | 'captured' | 'released';
  refType: string; refId: string; idempotencyKey: string; reason?: string; createdAt: string; settledAt?: string;
}

const HoldInput = z.object({
  payerId: z.string().min(1), payeeId: z.string().min(1),
  amount: z.number().int().min(1).max(20),
  refType: z.string().min(1), refId: z.string().min(1),
  idempotencyKey: z.string().min(8).max(120),
  description: z.string().max(200).optional(),
});
const SettleInput = z.object({ holdId: z.string().min(1), reason: z.string().max(200).optional() });
const AdjustInput = z.object({ userId: z.string().min(1), amount: z.number().int().min(-50).max(50).refine(n => n !== 0, 'amount cannot be 0'), reason: z.string().trim().min(5).max(200) });

const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;

/**
 * The wallet is the ONLY owner of credit balances. Every change is:
 *  1. guarded by an atomic conditional update (no negative balances, no double spend),
 *  2. recorded in an append-only ledger (traceability),
 *  3. protected by an idempotency key (a retried request never applies twice).
 */
@Injectable()
export class WalletService {
  private readonly logger = new Logger('WalletService');
  constructor(private readonly db: DatabaseService, private readonly events: EventBus) {}

  private get accounts() { return this.db.collection<Account>('accounts'); }
  private get txs() { return this.db.collection<Transaction>('transactions'); }
  private get holds() { return this.db.collection<Hold>('holds'); }

  async ensureAccount(userId: string): Promise<Account> {
    const now = nowIso();
    await this.accounts.updateOne(
      { userId },
      { $setOnInsert: { userId, balance: 0, held: 0, earned: 0, spent: 0, createdAt: now, updatedAt: now } },
      { upsert: true },
    ).catch(e => { if (!isDuplicate(e)) throw e; });
    return (await this.accounts.findOne({ userId }, PUBLIC))!;
  }

  async getAccount(userId: string) {
    const account = await this.ensureAccount(userId);
    const activeHolds = await this.holds.find({ payerId: userId, status: 'held' }, PUBLIC).sort({ createdAt: -1 }).toArray();
    return { ...account, available: account.balance, activeHolds };
  }

  async transactions(userId: string, q: { page?: number; pageSize?: number }) {
    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(q.pageSize) || 20));
    const filter = { userId };
    const [items, total] = await Promise.all([
      this.txs.find(filter, PUBLIC).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).toArray(),
      this.txs.countDocuments(filter),
    ]);
    return { items, total, page, pageSize };
  }

  /** Append a ledger line. Returns false when the idempotency key was already used. */
  private async record(tx: Omit<Transaction, 'id' | 'createdAt'>): Promise<boolean> {
    try {
      await this.txs.insertOne({ ...tx, id: newId('txn'), createdAt: nowIso() });
      return true;
    } catch (e) {
      if (isDuplicate(e)) return false;
      throw e;
    }
  }

  /** Credit an account once per idempotency key (welcome bonus, contribution reward). */
  private async grant(userId: string, amount: number, type: TxType, description: string, key: string, ref?: Transaction['ref']) {
    await this.ensureAccount(userId);
    // Claim the key first: a duplicate event can never credit twice.
    const claimed = await this.record({ userId, type, amount, balanceAfter: -1, description, idempotencyKey: key, ref });
    if (!claimed) return { applied: false };
    const after = await this.accounts.findOneAndUpdate(
      { userId },
      { $inc: { balance: amount, earned: type === 'welcome' ? 0 : amount }, $set: { updatedAt: nowIso() } },
      { returnDocument: 'after' },
    );
    await this.txs.updateOne({ idempotencyKey: key }, { $set: { balanceAfter: after!.balance } });
    this.events.publish(EVENTS.walletCredited, { userId, amount, type, description, balance: after!.balance });
    return { applied: true, balance: after!.balance };
  }

  grantWelcome(userId: string) {
    this.logger.log(`Welcome credits for ${userId}`);
    return this.grant(userId, WELCOME_CREDITS, 'welcome', `Welcome to SkillBridge: ${WELCOME_CREDITS} starter credits`, `welcome:${userId}`);
  }

  grantContribution(e: { problemId: string; responseId: string; helperId: string; authorId: string; title: string }) {
    if (!e?.helperId || e.helperId === e.authorId) return { applied: false };
    return this.grant(e.helperId, CONTRIBUTION_CREDITS, 'contribution',
      `Your answer was accepted as the solution to "${e.title.slice(0, 80)}"`,
      `solution:${e.problemId}`, { type: 'problem', id: e.problemId });
  }

  /** Escrow: move credits from available balance to "held" while a session is pending. */
  async hold(input: unknown) {
    const h = parse(HoldInput, input);
    if (h.payerId === h.payeeId) throw badRequest('You cannot pay yourself');
    const existing = await this.holds.findOne({ idempotencyKey: h.idempotencyKey }, PUBLIC);
    if (existing) return existing; // retried request: same answer, no second charge

    await this.ensureAccount(h.payerId);
    const debited = await this.accounts.findOneAndUpdate(
      { userId: h.payerId, balance: { $gte: h.amount } },
      { $inc: { balance: -h.amount, held: h.amount }, $set: { updatedAt: nowIso() } },
      { returnDocument: 'after' },
    );
    if (!debited) throw conflict(`Not enough credits: this session needs ${h.amount} credit${h.amount > 1 ? 's' : ''}`);

    const hold: Hold = {
      id: newId('hold'), payerId: h.payerId, payeeId: h.payeeId, amount: h.amount, status: 'held',
      refType: h.refType, refId: h.refId, idempotencyKey: h.idempotencyKey, createdAt: nowIso(),
    };
    try {
      await this.holds.insertOne({ ...hold });
    } catch (e) {
      // Lost a race with an identical request: undo our debit and return the winner.
      await this.accounts.updateOne({ userId: h.payerId }, { $inc: { balance: h.amount, held: -h.amount } });
      if (isDuplicate(e)) return this.holds.findOne({ idempotencyKey: h.idempotencyKey }, PUBLIC);
      throw e;
    }
    await this.record({
      userId: h.payerId, type: 'hold', amount: -h.amount, balanceAfter: debited.balance,
      description: h.description ?? 'Credits reserved for a learning session',
      ref: { type: h.refType, id: h.refId }, counterpartyId: h.payeeId, idempotencyKey: `hold:${hold.id}`,
    });
    return hold;
  }

  /** Session completed: held credits are transferred to the teacher. */
  async capture(input: unknown) {
    const { holdId, reason } = parse(SettleInput, input);
    const hold = await this.holds.findOneAndUpdate(
      { id: holdId, status: 'held' },
      { $set: { status: 'captured', settledAt: nowIso(), reason } },
      { returnDocument: 'after', projection: { _id: 0 } },
    );
    if (!hold) return this.alreadySettled(holdId, 'captured');

    await this.accounts.updateOne({ userId: hold.payerId }, { $inc: { held: -hold.amount, spent: hold.amount }, $set: { updatedAt: nowIso() } });
    await this.ensureAccount(hold.payeeId);
    const payee = await this.accounts.findOneAndUpdate(
      { userId: hold.payeeId },
      { $inc: { balance: hold.amount, earned: hold.amount }, $set: { updatedAt: nowIso() } },
      { returnDocument: 'after' },
    );
    const payer = await this.accounts.findOne({ userId: hold.payerId });
    const ref = { type: hold.refType, id: hold.refId };
    await this.record({ userId: hold.payerId, type: 'settled', amount: 0, balanceAfter: payer?.balance ?? 0,
      description: `Session completed: ${hold.amount} reserved credit${hold.amount > 1 ? 's' : ''} paid to your teacher`,
      ref, counterpartyId: hold.payeeId, idempotencyKey: `settle:${hold.id}` });
    await this.record({ userId: hold.payeeId, type: 'earn', amount: hold.amount, balanceAfter: payee!.balance,
      description: `Earned for teaching a completed session`, ref, counterpartyId: hold.payerId, idempotencyKey: `earn:${hold.id}` });
    this.events.publish(EVENTS.walletCredited, { userId: hold.payeeId, amount: hold.amount, type: 'earn', description: 'Earned for teaching a completed session', balance: payee!.balance });
    return hold;
  }

  /** Session cancelled, declined or refunded after a dispute: credits go back to the learner. */
  async release(input: unknown) {
    const { holdId, reason } = parse(SettleInput, input);
    const hold = await this.holds.findOneAndUpdate(
      { id: holdId, status: 'held' },
      { $set: { status: 'released', settledAt: nowIso(), reason } },
      { returnDocument: 'after', projection: { _id: 0 } },
    );
    if (!hold) return this.alreadySettled(holdId, 'released');
    const payer = await this.accounts.findOneAndUpdate(
      { userId: hold.payerId },
      { $inc: { balance: hold.amount, held: -hold.amount }, $set: { updatedAt: nowIso() } },
      { returnDocument: 'after' },
    );
    await this.record({ userId: hold.payerId, type: 'refund', amount: hold.amount, balanceAfter: payer!.balance,
      description: reason ? `Refund: ${reason}` : 'Reserved credits returned', ref: { type: hold.refType, id: hold.refId },
      counterpartyId: hold.payeeId, idempotencyKey: `refund:${hold.id}` });
    return hold;
  }

  private async alreadySettled(holdId: string, wanted: Hold['status']) {
    const current = await this.holds.findOne({ id: holdId }, PUBLIC);
    if (!current) throw notFound('Hold not found');
    if (current.status === wanted) return current; // idempotent retry
    throw conflict(`This hold was already ${current.status}`);
  }

  async adjust(input: unknown, adminId: string) {
    const a = parse(AdjustInput, input);
    await this.ensureAccount(a.userId);
    const updated = await this.accounts.findOneAndUpdate(
      a.amount < 0 ? { userId: a.userId, balance: { $gte: -a.amount } } : { userId: a.userId },
      { $inc: { balance: a.amount }, $set: { updatedAt: nowIso() } },
      { returnDocument: 'after' },
    );
    if (!updated) throw conflict('Adjustment would make the balance negative');
    await this.record({ userId: a.userId, type: 'admin_adjustment', amount: a.amount, balanceAfter: updated.balance,
      description: `Administrator adjustment: ${a.reason}`, counterpartyId: adminId, idempotencyKey: `adjust:${newId('k')}` });
    return { userId: a.userId, balance: updated.balance };
  }

  async ledger(q: { page?: number; pageSize?: number; type?: string }) {
    const page = Math.max(1, Number(q.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(q.pageSize) || 30));
    const filter = q.type ? { type: q.type as TxType } : {};
    const [items, total] = await Promise.all([
      this.txs.find(filter, PUBLIC).sort({ createdAt: -1 }).skip((page - 1) * pageSize).limit(pageSize).toArray(),
      this.txs.countDocuments(filter),
    ]);
    return { items, total, page, pageSize };
  }

  async stats() {
    const [agg] = await this.accounts.aggregate<{ balance: number; held: number; earned: number; accounts: number }>([
      { $group: { _id: null, balance: { $sum: '$balance' }, held: { $sum: '$held' }, earned: { $sum: '$earned' }, accounts: { $sum: 1 } } },
    ]).toArray();
    const [transactions, activeHolds] = await Promise.all([this.txs.countDocuments(), this.holds.countDocuments({ status: 'held' })]);
    return { circulating: agg?.balance ?? 0, held: agg?.held ?? 0, earnedByTeaching: agg?.earned ?? 0, accounts: agg?.accounts ?? 0, transactions, activeHolds };
  }
}
