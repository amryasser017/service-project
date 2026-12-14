import { Injectable, Logger } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { DatabaseService, parse, ServiceError, z as kz } from '@skillbridge/service-kit';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { BudgetService } from './budget.service.js';
import { ClaudeClient } from './claude.client.js';
import { firstSentence, guessCategory, keywords, LEARNING_GRAPH, structure } from './offline.js';

type Source = 'ai' | 'cache' | 'offline';
const CATEGORIES = ['Programming & Software', 'Data & AI', 'Design & Creative', 'Business & Entrepreneurship', 'Engineering & Manufacturing', 'Marketing & Communication', 'Career & Leadership', 'Finance & Accounting', 'Languages', 'Health & Wellbeing', 'Crafts & Trades', 'Music & Arts'] as const;

// ---- Output contracts (validated by the SDK against these schemas) ----
const ExperienceOut = z.object({
  title: z.string(), summary: z.string(), category: z.enum(CATEGORIES), tags: z.array(z.string()),
  situation: z.string(), challenge: z.string(), approach: z.string(), lessons: z.string(), advice: z.string(),
});
const ProblemOut = z.object({
  category: z.enum(CATEGORIES), keywords: z.array(z.string()), fields: z.array(z.string()),
  improvedTitle: z.string(), improvedDescription: z.string(), clarifyingQuestions: z.array(z.string()),
});
const LearningOut = z.object({
  summary: z.string(),
  steps: z.array(z.object({ skill: z.string(), why: z.string(), level: z.enum(['beginner', 'intermediate', 'advanced']) })),
});
const MatchOut = z.object({ summary: z.string(), sessionIdeas: z.array(z.string()) });

// ---- Inputs (validated before any call: no money is spent on junk) ----
const ExperienceIn = kz.object({ text: kz.string().trim().min(80, 'Write at least a few sentences first (80+ characters)').max(6000), title: kz.string().trim().max(140).optional(), field: kz.string().trim().max(60).optional() });
const ProblemIn = kz.object({ title: kz.string().trim().min(5).max(140), description: kz.string().trim().min(40, 'Describe the problem a little more (40+ characters)').max(4000), field: kz.string().trim().max(60).optional() });
const LearningIn = kz.object({ goal: kz.string().trim().min(5).max(200), interests: kz.array(kz.string().trim().max(40)).max(10).default([]), currentSkills: kz.array(kz.string().trim().max(60)).max(15).default([]) });
const MatchIn = kz.object({
  me: kz.object({ name: kz.string().max(60), offered: kz.array(kz.string().max(60)).max(15), wanted: kz.array(kz.string().max(60)).max(15) }),
  them: kz.object({ name: kz.string().max(60), offered: kz.array(kz.string().max(60)).max(15), wanted: kz.array(kz.string().max(60)).max(15), headline: kz.string().max(120).default('') }),
});

const SYSTEM = 'You help members of SkillBridge, a community platform for skill exchange, mentorship and preserving professional experience. ' +
  'Be concise, practical and respectful. Never invent facts the member did not give you. Write in the same language as the member.';

/**
 * AI is an optional enhancement. Each endpoint is called only when a member clicks an
 * "Assist" button, never during browsing. Order of preference: cache → offline when the
 * budget/key is missing → one short Claude call → offline fallback on any error.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger('AiService');
  constructor(private readonly db: DatabaseService, private readonly budget: BudgetService, private readonly claude: ClaudeClient) {}
  private get cache() { return this.db.collection<{ key: string; task: string; value: unknown; createdAtDate: Date }>('cache'); }

  private async run<T>(task: string, actor: Actor, input: unknown, call: () => Promise<{ data: T; inputTokens: number; outputTokens: number; model: string }>, offline: () => T, maxTokens: number): Promise<{ source: Source; result: T; notice?: string }> {
    const key = createHash('sha256').update(`${task}:${this.claude.model}:${JSON.stringify(input)}`).digest('hex');
    const hit = await this.cache.findOne({ key });
    if (hit) return { source: 'cache', result: hit.value as T };

    if (!this.claude.configured) return { source: 'offline', result: offline(), notice: 'AI is not configured on this server, these are automatic suggestions.' };
    if ((await this.budget.callsToday(actor.id)) >= this.budget.dailyLimitPerUser) {
      return { source: 'offline', result: offline(), notice: `You reached today's AI limit (${this.budget.dailyLimitPerUser}). These are automatic suggestions.` };
    }
    const estimatedInput = Math.ceil(JSON.stringify(input).length / 3) + 400;
    if (!(await this.budget.canAfford(estimatedInput, maxTokens))) {
      return { source: 'offline', result: offline(), notice: 'The AI budget for this demo is used up. These are automatic suggestions.' };
    }
    try {
      const r = await call();
      const cost = await this.budget.record(task, actor.id, r.inputTokens, r.outputTokens, r.model);
      this.logger.log(`${task}: ${r.inputTokens} in / ${r.outputTokens} out tokens, $${cost.toFixed(4)}`);
      await this.cache.updateOne({ key }, { $set: { key, task, value: r.data, createdAtDate: new Date() } }, { upsert: true });
      return { source: 'ai', result: r.data };
    } catch (error) {
      const usage = (error as { usage?: { inputTokens: number; outputTokens: number; model: string } }).usage;
      if (usage) await this.budget.record(task, actor.id, usage.inputTokens, usage.outputTokens, usage.model);
      this.logger.warn(`${task} failed (${ClaudeClient.describeError(error)}), using offline suggestions`);
      return { source: 'offline', result: offline(), notice: 'The AI assistant is unavailable right now. These are automatic suggestions.' };
    }
  }

  experienceAssist(actor: Actor, body: unknown) {
    const d = parse(ExperienceIn, body);
    return this.run('experience_assist', actor, d, () => this.claude.structured(SYSTEM,
      `Organise this professional experience into a clear, structured post. Keep the author's voice and facts; improve readability only. ` +
      `Return: a clear title (max 90 chars), a 1-2 sentence summary, the best category, 3-6 lowercase tags, and the sections ` +
      `situation, challenge, approach, lessons, advice (empty string if the text does not cover one).\n` +
      `${d.title ? `Working title: ${d.title}\n` : ''}${d.field ? `Field: ${d.field}\n` : ''}Text:\n"""${d.text}"""`, ExperienceOut, 3000),
    () => {
      const s = structure(d.text);
      return { title: d.title || firstSentence(d.text, 90), summary: firstSentence(d.text, 220), category: guessCategory(d.text) as (typeof CATEGORIES)[number], tags: keywords(d.text, 5), ...s };
    }, 3000);
  }

  problemAssist(actor: Actor, body: unknown) {
    const d = parse(ProblemIn, body);
    return this.run('problem_assist', actor, d, () => this.claude.structured(SYSTEM,
      `A member is publishing a problem to get help from experienced people. Help them describe it well. Do NOT propose a solution. ` +
      `Return: the best category, 4-8 search keywords, 1-3 relevant professional fields, an improved title, an improved description ` +
      `(clear and well structured, same facts), and up to 3 clarifying questions helpers might ask.\n` +
      `${d.field ? `Field: ${d.field}\n` : ''}Title: ${d.title}\nDescription:\n"""${d.description}"""`, ProblemOut, 2500),
    () => ({
      category: guessCategory(`${d.title} ${d.description}`) as (typeof CATEGORIES)[number], keywords: keywords(`${d.title} ${d.description}`, 6),
      fields: d.field ? [d.field] : [], improvedTitle: d.title, improvedDescription: d.description,
      clarifyingQuestions: ['What have you already tried, and what happened?', 'What constraints (budget, time, tools) do you have?', 'What would a good outcome look like for you?'],
    }), 2500);
  }

  learningPath(actor: Actor, body: unknown) {
    const d = parse(LearningIn, body);
    return this.run('learning_path', actor, d, () => this.claude.structured(SYSTEM,
      `Suggest a short learning path (4-6 steps) for this member. Each step is a skill they could learn from another member on SkillBridge, ` +
      `with one sentence on why it matters for their goal and a target level. Skip skills they already have.\n` +
      `Goal: ${d.goal}\nInterests: ${d.interests.join(', ') || 'not given'}\nCurrent skills: ${d.currentSkills.join(', ') || 'not given'}`, LearningOut, 2000),
    () => {
      const text = `${d.goal} ${d.interests.join(' ')}`.toLowerCase();
      const track = Object.keys(LEARNING_GRAPH).find(k => text.includes(k)) ?? (text.includes('develop') ? 'backend' : 'leadership');
      const have = new Set(d.currentSkills.map(s => s.toLowerCase()));
      const steps = LEARNING_GRAPH[track]!.filter(s => !have.has(s.toLowerCase())).map((skill, i) => ({ skill, why: `A common next step on the ${track} path.`, level: (i < 2 ? 'beginner' : i < 4 ? 'intermediate' : 'advanced') as 'beginner' | 'intermediate' | 'advanced' }));
      return { summary: `A starter ${track} path based on your goal. Ask a mentor to refine it for you.`, steps };
    }, 2000);
  }

  matchExplain(actor: Actor, body: unknown) {
    const d = parse(MatchIn, body);
    return this.run('match_explain', actor, d, () => this.claude.structured(SYSTEM,
      `Explain in 2 sentences why these two members could help each other, then suggest 3 concrete first-session ideas.\n` +
      `Member A (${d.me.name}) teaches: ${d.me.offered.join(', ') || '-'}; wants: ${d.me.wanted.join(', ') || '-'}\n` +
      `Member B (${d.them.name}, ${d.them.headline}) teaches: ${d.them.offered.join(', ') || '-'}; wants: ${d.them.wanted.join(', ') || '-'}`, MatchOut, 1500),
    () => {
      const teach = d.them.offered.filter(s => d.me.wanted.map(w => w.toLowerCase()).includes(s.toLowerCase()));
      const learn = d.them.wanted.filter(s => d.me.offered.map(w => w.toLowerCase()).includes(s.toLowerCase()));
      return {
        summary: `${d.them.name} can teach you ${teach.join(', ') || 'related skills'}${learn.length ? `, and wants to learn ${learn.join(', ')} from you` : ''}.`,
        sessionIdeas: [`A 30-minute introduction to ${teach[0] ?? d.them.offered[0] ?? 'their field'}`, 'Share one real project each and review it together', 'Agree on a small goal to reach before the next session'],
      };
    }, 1500);
  }

  async status() {
    const report = await this.budget.report();
    return { enabled: this.claude.configured, model: this.claude.model, dailyLimitPerUser: this.budget.dailyLimitPerUser, ...report, available: this.claude.configured && report.remainingUsd > 0.02 };
  }

  static assertAdmin(actor: Actor) { if (actor.role !== 'admin') throw new ServiceError(403, 'Administrator access required'); }
}
