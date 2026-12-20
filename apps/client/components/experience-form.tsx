'use client';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Wand2, Check } from 'lucide-react';
import { api } from '@/lib/api';
import type { Experience, Media } from '@/lib/types';
import { useToast } from './providers';
import { Button, Card, Field, Input, Select, TagInput, Textarea } from './ui';
import { MediaUploader } from './media';
import { AiInfo, SourceNote, useAiCall, type AiResult } from './ai';
import { useCategories } from './skill-forms';

type Draft = Pick<Experience, 'kind' | 'title' | 'field' | 'industry' | 'category' | 'summary' | 'situation' | 'challenge' | 'approach' | 'lessons' | 'advice' | 'tags' | 'media'> & { yearsInField?: number };
type Assist = { title: string; summary: string; category: string; tags: string[]; situation: string; challenge: string; approach: string; lessons: string; advice: string };

const SECTIONS: { key: 'situation' | 'challenge' | 'approach' | 'lessons' | 'advice'; label: string; hint: string; optional?: boolean }[] = [
  { key: 'situation', label: 'Situation', hint: 'Where were you, what was your role, what was going on?', optional: true },
  { key: 'challenge', label: 'The challenge', hint: 'What problem or decision did you face?' },
  { key: 'approach', label: 'What you did', hint: 'The approach or solution, step by step.' },
  { key: 'lessons', label: 'Lessons learned', hint: 'What would you want someone else to remember?' },
  { key: 'advice', label: 'Practical advice', hint: 'One or two things a reader can do tomorrow.', optional: true },
];

export function ExperienceForm({ initial, id }: { initial?: Partial<Draft>; id?: string }) {
  const router = useRouter();
  const toast = useToast();
  const cats = useCategories();
  const [d, setD] = useState<Draft>({ kind: 'experience', title: '', field: '', industry: '', category: '', summary: '', situation: '', challenge: '', approach: '', lessons: '', advice: '', tags: [], media: [], ...initial });
  const [story, setStory] = useState('');
  const [suggestion, setSuggestion] = useState<AiResult<Assist> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ai = useAiCall<Assist>('/ai/experience-assist');
  const set = <K extends keyof Draft>(k: K) => (v: Draft[K]) => setD(x => ({ ...x, [k]: v }));

  function applySuggestion() {
    if (!suggestion) return;
    const s = suggestion.result;
    setD(x => ({ ...x, title: s.title || x.title, summary: s.summary || x.summary, category: s.category || x.category, tags: s.tags.length ? s.tags.map(t => t.toLowerCase()).slice(0, 10) : x.tags,
      situation: s.situation || x.situation, challenge: s.challenge || x.challenge, approach: s.approach || x.approach, lessons: s.lessons || x.lessons, advice: s.advice || x.advice }));
    setSuggestion(null);
    toast('success', 'Suggestion applied. Review every section before publishing.');
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const r = await api<{ id: string }>(id ? `/experiences/${id}` : '/experiences', { method: id ? 'PATCH' : 'POST', body: d });
      toast('success', id ? 'Experience updated' : 'Your experience is published. Thank you for sharing it.');
      router.push(`/experiences/${r.id}`);
    } catch (err) { setError((err as Error).message); setBusy(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {error && <p role="alert" data-testid="form-error" className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
        <Card className="space-y-5 p-6">
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Type">
            {([['experience', 'Experience', 'A story and what you learned'], ['case_study', 'Case study', 'A structured project with results']] as const).map(([v, t, s]) => (
              <button type="button" key={v} role="radio" aria-checked={d.kind === v} onClick={() => set('kind')(v)} className={`rounded-xl border p-3 text-left ${d.kind === v ? 'border-brand-500 bg-brand-50' : 'border-line-strong hover:border-faint'}`}><p className="font-medium">{t}</p><p className="text-xs text-muted">{s}</p></button>
            ))}
          </div>
          <Field label="Title" htmlFor="t"><Input id="t" required value={d.title} onChange={e => set('title')(e.target.value)} placeholder="How we cut scrap by 40% without new machines" /></Field>
          <Field label="Short summary" htmlFor="s" hint="One or two sentences shown on the card."><Textarea id="s" required className="min-h-20" value={d.summary} onChange={e => set('summary')(e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Professional field" htmlFor="f"><Input id="f" required value={d.field} onChange={e => set('field')(e.target.value)} placeholder="Manufacturing" /></Field>
            <Field label="Industry" htmlFor="i" optional><Input id="i" value={d.industry} onChange={e => set('industry')(e.target.value)} placeholder="Plastics" /></Field>
            <Field label="Category" htmlFor="c"><Select id="c" required value={d.category} onChange={e => set('category')(e.target.value)}><option value="">Choose</option>{cats.map(c => <option key={c.id}>{c.name}</option>)}</Select></Field>
          </div>
        </Card>
        <Card className="space-y-5 p-6">
          {SECTIONS.map(s => (
            <Field key={s.key} label={s.label} htmlFor={s.key} hint={s.hint} optional={s.optional}>
              <Textarea id={s.key} required={!s.optional} className={s.key === 'approach' ? 'min-h-40' : ''} value={d[s.key] ?? ''} onChange={e => set(s.key)(e.target.value)} />
            </Field>
          ))}
          <Field label="Tags" htmlFor="tags" hint="Press Enter after each tag. Tags help people with similar problems find you."><TagInput id="tags" value={d.tags} onChange={set('tags')} placeholder="quality, maintenance…" /></Field>
        </Card>
        <Card className="p-6">
          <h2 className="font-display text-xl font-medium">Attachments</h2>
          <p className="mb-4 mt-1 text-sm text-muted">A two-minute video or voice note explaining a difficult moment is often the most valuable part.</p>
          <MediaUploader value={d.media as Media[]} onChange={set('media')} />
        </Card>
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => router.back()}>Cancel</Button><Button type="submit" size="lg" loading={busy} icon={<Check className="size-4" />}>{id ? 'Save changes' : 'Publish experience'}</Button></div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card className="overflow-hidden">
          <div className="border-b border-line bg-legacy-50 px-5 py-4"><p className="flex items-center gap-2 font-medium text-legacy-700"><Wand2 className="size-4" />Organisation assistant</p><p className="mt-1 text-xs text-ink-soft">Paste your story as you would tell it. We suggest a title, summary, tags and the five sections.</p></div>
          <div className="space-y-3 p-5">
            {!suggestion ? <>
              <Textarea aria-label="Your story" className="min-h-48 text-sm" value={story} onChange={e => setStory(e.target.value)} placeholder="In 2009 I was production manager at a plastics plant. Line 3 was losing…" />
              <Button type="button" variant="dark" size="sm" className="w-full" loading={ai.busy} disabled={story.trim().length < 80} onClick={async () => setSuggestion(await ai.run({ text: story, title: d.title || undefined, field: d.field || undefined }))} icon={<Wand2 className="size-4" />}>Organise my story</Button>
              <AiInfo />
            </> : <>
              <SourceNote source={suggestion.source} notice={suggestion.notice} />
              <div className="space-y-2 rounded-xl bg-paper p-3 text-sm">
                <p className="font-medium">{suggestion.result.title}</p><p className="text-muted">{suggestion.result.summary}</p>
                <p className="text-xs text-faint">{suggestion.result.category} · {suggestion.result.tags.map(t => `#${t}`).join(' ')}</p>
              </div>
              <div className="flex gap-2"><Button type="button" size="sm" className="flex-1" onClick={applySuggestion}>Use suggestion</Button><Button type="button" size="sm" variant="ghost" onClick={() => setSuggestion(null)}>Discard</Button></div>
            </>}
          </div>
        </Card>
        <p className="px-1 text-xs leading-relaxed text-muted">You stay in control: suggestions only fill the form. You can edit everything, and nothing is published until you press Publish.</p>
      </aside>
    </form>
  );
}
