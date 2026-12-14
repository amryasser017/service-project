'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { BookOpenText, Wand2, HelpCircle } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useToast } from '@/components/providers';
import { Button, Card, Field, Input, PageHeader, Select, TagInput, Textarea } from '@/components/ui';
import { AiInfo, SourceNote, useAiCall, type AiResult } from '@/components/ai';
import { useCategories } from '@/components/skill-forms';
import { api } from '@/lib/api';
import { useDebounced } from '@/lib/hooks';
import type { Experience, People } from '@/lib/types';

type Assist = { category: string; keywords: string[]; fields: string[]; improvedTitle: string; improvedDescription: string; clarifyingQuestions: string[] };

export default function NewProblem() {
  const router = useRouter();
  const toast = useToast();
  const cats = useCategories();
  const [d, setD] = useState({ title: '', field: '', category: '', context: '', challenge: '', tried: '', helpNeeded: '', urgency: 'normal', tags: [] as string[] });
  const [assist, setAssist] = useState<(AiResult<Assist> & { related: Experience[]; people: People }) | null>(null);
  const [related, setRelated] = useState<{ items: Experience[]; people?: People }>({ items: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ai = useAiCall<Assist>('/ai/problem-assist');
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD(x => ({ ...x, [k]: e.target.value }));

  // Deterministic, free: related experiences update as you type (no AI involved).
  const probe = useDebounced(`${d.title} ${d.tags.join(' ')} ${d.field}`, 600);
  useEffect(() => {
    if (probe.trim().length < 12) return;
    api<{ items: Experience[]; people: People }>('/search/related', { query: { text: probe } }).then(setRelated).catch(() => {});
  }, [probe]);

  async function runAssist() {
    const r = await ai.run({ title: d.title, description: `${d.context}\n\n${d.challenge}\n\n${d.tried}`, field: d.field || undefined }) as (AiResult<Assist> & { related: Experience[]; people: People }) | null;
    if (r) setAssist(r);
  }
  function apply() {
    if (!assist) return;
    const s = assist.result;
    setD(x => ({ ...x, title: s.improvedTitle || x.title, category: s.category || x.category, field: x.field || s.fields[0] || '', tags: [...new Set([...x.tags, ...s.keywords.map(k => k.toLowerCase())])].slice(0, 10) }));
    if (assist.related.length) setRelated({ items: assist.related, people: assist.people });
    toast('success', 'Applied. Your own description is unchanged; edit anything you like.');
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try { const p = await api<{ id: string }>('/problems', { body: d }); toast('success', 'Problem published. Followers will be notified of every answer.'); router.push(`/problems/${p.id}`); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Problems" title="Publish a problem" description="The more context you give, the more practical the answers. Experienced members often solved the same thing years ago." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {error && <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
          <Card className="space-y-5 p-6">
            <Field label="Title" htmlFor="t" hint="Summarise the problem in one sentence."><Input id="t" required value={d.title} onChange={set('title')} placeholder="We throw away stock every week in our small bakery" /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Professional field" htmlFor="f"><Input id="f" required value={d.field} onChange={set('field')} placeholder="Small business" /></Field>
              <Field label="Category" htmlFor="c"><Select id="c" required value={d.category} onChange={set('category')}><option value="">Choose</option>{cats.map(c => <option key={c.id}>{c.name}</option>)}</Select></Field>
              <Field label="Urgency" htmlFor="u"><Select id="u" value={d.urgency} onChange={set('urgency')}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></Select></Field>
            </div>
            <Field label="Context" htmlFor="ctx" hint="Your business or role, size, constraints."><Textarea id="ctx" required value={d.context} onChange={set('context')} /></Field>
            <Field label="The challenge" htmlFor="ch"><Textarea id="ch" required value={d.challenge} onChange={set('challenge')} /></Field>
            <Field label="What you already tried" htmlFor="tr" optional><Textarea id="tr" className="min-h-20" value={d.tried} onChange={set('tried')} /></Field>
            <Field label="What kind of help you need" htmlFor="hn"><Input id="hn" required value={d.helpNeeded} onChange={set('helpNeeded')} placeholder="Practical first steps I can start this week" /></Field>
            <Field label="Keywords" htmlFor="kw" hint="Help people with similar experience find your problem."><TagInput id="kw" value={d.tags} onChange={tags => setD(x => ({ ...x, tags }))} placeholder="inventory, waste…" /></Field>
          </Card>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button><Button type="submit" size="lg" loading={busy}>Publish problem</Button></div>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="flex items-center gap-2 font-medium"><Wand2 className="size-4 text-legacy-500" />Understand my problem</p>
            <p className="mt-1 text-xs text-muted">Suggests a category, keywords and questions helpers may ask. It never proposes a solution.</p>
            {!assist ? <Button type="button" variant="dark" size="sm" className="mt-4 w-full" loading={ai.busy} disabled={d.title.length < 5 || (d.context + d.challenge).length < 40} onClick={runAssist}>Analyse</Button> : (
              <div className="mt-4 space-y-3">
                <SourceNote source={assist.source} notice={assist.notice} />
                <p className="text-sm"><span className="text-faint">Category</span> {assist.result.category}</p>
                <div className="flex flex-wrap gap-1">{assist.result.keywords.map(k => <span key={k} className="rounded bg-ink/5 px-1.5 py-0.5 text-xs">{k}</span>)}</div>
                {!!assist.result.clarifyingQuestions.length && <ul className="space-y-1.5 text-xs text-ink-soft">{assist.result.clarifyingQuestions.map(q => <li key={q} className="flex gap-1.5"><HelpCircle className="mt-0.5 size-3.5 shrink-0 text-legacy-500" />{q}</li>)}</ul>}
                <Button type="button" size="sm" className="w-full" onClick={apply}>Apply category & keywords</Button>
              </div>
            )}
            <div className="mt-3"><AiInfo /></div>
          </Card>
          <Card className="p-5">
            <p className="flex items-center gap-2 font-medium"><BookOpenText className="size-4 text-brand-500" />Experiences that may help</p>
            {!related.items.length ? <p className="mt-2 text-xs text-muted">Start typing a title and keywords; similar experiences from the Experience Legacy appear here.</p> : (
              <ul className="mt-3 space-y-2">{related.items.slice(0, 4).map(r => <li key={r.id}><Link href={`/experiences/${r.id}`} target="_blank" className="block rounded-lg border border-line p-2.5 text-sm hover:border-line-strong"><span className="font-medium leading-snug">{r.title}</span><span className="mt-0.5 block text-xs text-muted">{related.people?.[r.authorId]?.name ?? r.field}</span></Link></li>)}</ul>
            )}
          </Card>
        </aside>
      </form>
    </AppShell>
  );
}
