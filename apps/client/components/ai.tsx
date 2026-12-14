'use client';
import { useState } from 'react';
import { Wand2, Route, Sparkles, Info } from 'lucide-react';
import { api } from '@/lib/api';
import type { Profile } from '@/lib/types';
import { Badge, Button, Card, Field, Input } from './ui';
import { useToast } from './providers';

export type AiResult<T> = { source: 'ai' | 'cache' | 'offline'; result: T; notice?: string };

/** Shows where a suggestion came from. Members always know when AI was involved. */
export function SourceNote({ source, notice }: { source: AiResult<unknown>['source']; notice?: string }) {
  return (
    <div className="flex items-start gap-2 text-xs text-muted">
      <Badge tone={source === 'offline' ? 'outline' : 'legacy'} icon={<Sparkles className="size-3" />}>{source === 'ai' ? 'AI suggestion' : source === 'cache' ? 'AI suggestion (saved)' : 'Automatic suggestion'}</Badge>
      <span className="pt-0.5">{notice ?? 'Review and edit before you use it. Nothing is published automatically.'}</span>
    </div>
  );
}

export function useAiCall<T>(path: string) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const run = async (body: unknown): Promise<AiResult<T> | null> => {
    setBusy(true);
    try { return await api<AiResult<T>>(path, { body }); }
    catch (e) { toast('error', (e as Error).message); return null; }
    finally { setBusy(false); }
  };
  return { run, busy };
}

type Path = { summary: string; steps: { skill: string; why: string; level: string }[] };

/** AI Feature 4: a personal learning path, generated only when the member asks. */
export function LearningPathCard({ profile }: { profile: Profile | null }) {
  const [goal, setGoal] = useState('');
  const [res, setRes] = useState<AiResult<Path> | null>(null);
  const { run, busy } = useAiCall<Path>('/ai/learning-path');
  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-800 px-6 py-5 text-white">
        <div className="flex items-center gap-2"><Route className="size-4 text-legacy-300" /><h2 className="font-display text-xl">Plan your learning path</h2></div>
        <p className="mt-1 text-sm text-white/70">Tell us your goal. We suggest skills to learn next from other members.</p>
      </div>
      <div className="space-y-4 p-6">
        {!res ? (
          <form onSubmit={async e => { e.preventDefault(); setRes(await run({ goal, interests: profile?.interests ?? [], currentSkills: profile?.skillsOffered.map(s => s.name) ?? [] })); }} className="space-y-3">
            <Field label="Your goal" htmlFor="goal"><Input id="goal" required minLength={5} value={goal} onChange={e => setGoal(e.target.value)} placeholder="Become a backend developer" /></Field>
            <Button type="submit" variant="dark" size="sm" loading={busy} icon={<Wand2 className="size-4" />} className="w-full">Suggest a path</Button>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">{res.result.summary}</p>
            <ol className="space-y-2.5">
              {res.result.steps.map((s, i) => (
                <li key={s.skill} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 font-mono text-xs text-brand-700">{i + 1}</span>
                  <div className="min-w-0"><a href={`/skills?q=${encodeURIComponent(s.skill)}`} className="text-sm font-medium hover:text-brand-700">{s.skill}</a><p className="text-xs text-muted">{s.why}</p></div>
                </li>
              ))}
            </ol>
            <SourceNote source={res.source} notice={res.notice} />
            <Button variant="ghost" size="sm" onClick={() => setRes(null)}>Try another goal</Button>
          </div>
        )}
      </div>
    </Card>
  );
}

export function AiInfo() {
  return <p className="flex items-start gap-2 text-xs text-muted"><Info className="mt-0.5 size-3.5 shrink-0" />Optional. Runs only when you press the button and never publishes anything for you.</p>;
}
