import { Injectable } from '@nestjs/common';
import { DatabaseService } from '@skillbridge/service-kit';

interface Usage { task: string; userId: string; day: string; inputTokens: number; outputTokens: number; costUsd: number; model: string; at: string }

const num = (name: string, fallback: number) => {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

/**
 * Hard spending guard for a ~$2 API budget. Every real call is recorded with its
 * measured token usage. Before a call we check the WORST-case cost (full max_tokens)
 * against what is left, so the budget can never be overrun by a single request.
 */
@Injectable()
export class BudgetService {
  readonly budgetUsd = num('AI_BUDGET_USD', 1.8);
  readonly dailyLimitPerUser = num('AI_DAILY_LIMIT_PER_USER', 8);
  private readonly inPrice = num('AI_INPUT_USD_PER_MTOK', 4); // Claude Opus 5.5 list price
  private readonly outPrice = num('AI_OUTPUT_USD_PER_MTOK', 20);
  private spentCache: { value: number; at: number } | null = null;

  constructor(private readonly db: DatabaseService) {}
  private get usage() { return this.db.collection<Usage>('usage'); }

  cost(inputTokens: number, outputTokens: number) { return (inputTokens * this.inPrice + outputTokens * this.outPrice) / 1_000_000; }

  async spent(): Promise<number> {
    if (this.spentCache && Date.now() - this.spentCache.at < 5000) return this.spentCache.value;
    const [agg] = await this.usage.aggregate<{ total: number }>([{ $group: { _id: null, total: { $sum: '$costUsd' } } }]).toArray();
    this.spentCache = { value: agg?.total ?? 0, at: Date.now() };
    return this.spentCache.value;
  }

  async canAfford(estimatedInputTokens: number, maxOutputTokens: number) {
    return (await this.spent()) + this.cost(estimatedInputTokens, maxOutputTokens) <= this.budgetUsd;
  }

  async callsToday(userId: string) { return this.usage.countDocuments({ userId, day: new Date().toISOString().slice(0, 10) }); }

  async record(task: string, userId: string, inputTokens: number, outputTokens: number, model: string) {
    const costUsd = this.cost(inputTokens, outputTokens);
    this.spentCache = null;
    await this.usage.insertOne({ task, userId, day: new Date().toISOString().slice(0, 10), inputTokens, outputTokens, costUsd, model, at: new Date().toISOString() });
    return costUsd;
  }

  async report() {
    const spent = await this.spent();
    const byTask = await this.usage.aggregate<{ _id: string; calls: number; cost: number }>([{ $group: { _id: '$task', calls: { $sum: 1 }, cost: { $sum: '$costUsd' } } }]).toArray();
    return {
      budgetUsd: this.budgetUsd, spentUsd: Math.round(spent * 10000) / 10000,
      remainingUsd: Math.max(0, Math.round((this.budgetUsd - spent) * 10000) / 10000),
      calls: byTask.reduce((s, t) => s + t.calls, 0),
      byTask: byTask.map(t => ({ task: t._id, calls: t.calls, costUsd: Math.round(t.cost * 10000) / 10000 })),
    };
  }
}
