'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, GraduationCap, Sparkles, Plus, Check } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Button, Card, Field, Input, Select, TagInput, Badge } from '@/components/ui';
import { SkillModal } from '@/components/skill-forms';
import { api } from '@/lib/api';
import { STAGE_LABEL } from '@/lib/format';
import type { Stage } from '@/lib/types';

export default function Onboarding() {
  const { session, refresh } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const p = session?.profile;
  const [step, setStep] = useState(0);
  const [about, setAbout] = useState({ headline: '', careerStage: 'early_career' as Stage, yearsExperience: 0, location: '', fields: [] as string[], languages: ['English'] });
  const [modal, setModal] = useState<'offered' | 'wanted' | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (p) setAbout(a => ({ ...a, headline: p.headline, careerStage: p.careerStage, yearsExperience: p.yearsExperience, location: p.location, fields: p.fields, languages: p.languages.length ? p.languages : ['English'] })); }, [p?.userId]); // eslint-disable-line

  async function saveAbout() {
    setBusy(true);
    try { await api('/profiles/me', { method: 'PATCH', body: about }); await refresh(); setStep(1); }
    catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); }
  }
  const steps = ['About you', 'What you can teach', 'What you want to learn'];

  return (
    <AppShell requireAuth>
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Welcome, {session?.account.name.split(' ')[0]}</p>
        <h1 className="mt-2 font-display text-4xl font-medium">Let&apos;s set up your profile</h1>
        <p className="mt-2 text-muted">Three short steps. You already have <b className="text-legacy-600">3 starter credits</b> in your wallet.</p>
        <ol className="mt-8 flex gap-2" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s} className="flex-1"><div className={`h-1.5 rounded-full ${i <= step ? 'bg-brand-600' : 'bg-line'}`} /><p className={`mt-2 text-xs ${i === step ? 'font-medium text-ink' : 'text-faint'}`}>{s}</p></li>
          ))}
        </ol>

        <Card className="mt-6 p-6 sm:p-8">
          {step === 0 && (
            <div className="space-y-5">
              <Field label="Headline" htmlFor="hl" hint="One line people see next to your name."><Input id="hl" value={about.headline} onChange={e => setAbout({ ...about, headline: e.target.value })} placeholder="Retired production engineer · 35 years in manufacturing" /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Career stage" htmlFor="st"><Select id="st" value={about.careerStage} onChange={e => setAbout({ ...about, careerStage: e.target.value as Stage })}>{(Object.keys(STAGE_LABEL) as Stage[]).map(s => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</Select></Field>
                <Field label="Years of experience" htmlFor="yrs"><Input id="yrs" type="number" min={0} max={70} value={about.yearsExperience} onChange={e => setAbout({ ...about, yearsExperience: Math.max(0, Math.min(70, +e.target.value)) })} /></Field>
              </div>
              <Field label="Professional fields" htmlFor="flds" hint="Press Enter after each one."><TagInput id="flds" value={about.fields} onChange={fields => setAbout({ ...about, fields })} placeholder="Manufacturing, Software…" max={8} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Languages" htmlFor="lng"><TagInput id="lng" value={about.languages} onChange={languages => setAbout({ ...about, languages })} placeholder="Arabic" max={8} /></Field>
                <Field label="Location" htmlFor="loc" optional><Input id="loc" value={about.location} onChange={e => setAbout({ ...about, location: e.target.value })} placeholder="Cairo, Egypt" /></Field>
              </div>
              <div className="flex justify-end"><Button onClick={saveAbout} loading={busy} icon={<ArrowRight className="size-4" />} className="flex-row-reverse">Continue</Button></div>
            </div>
          )}
          {step > 0 && (() => {
            const kind = step === 1 ? 'offered' : 'wanted';
            const list = kind === 'offered' ? p?.skillsOffered ?? [] : p?.skillsWanted ?? [];
            return (
              <div>
                <div className="flex items-start gap-4">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${kind === 'offered' ? 'bg-brand-50 text-brand-600' : 'bg-legacy-50 text-legacy-600'}`}>{kind === 'offered' ? <GraduationCap className="size-5" /> : <BookOpen className="size-5" />}</span>
                  <div><h2 className="font-display text-2xl font-medium">{kind === 'offered' ? 'What can you teach?' : 'What do you want to learn?'}</h2>
                    <p className="mt-1 text-sm text-muted">{kind === 'offered' ? 'Everyone has something. A trade, a language, a tool you use every day, a way of managing people.' : 'Add at least one goal so we can find people for you.'}</p></div>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {list.map(s => <Badge key={s.id} tone={kind === 'offered' ? 'brand' : 'legacy'} icon={<Check className="size-3" />} className="!px-3 !py-1.5 !text-sm">{s.name}</Badge>)}
                  <Button variant="secondary" size="sm" icon={<Plus className="size-4" />} onClick={() => setModal(kind)}>Add a skill</Button>
                </div>
                <div className="mt-8 flex justify-between">
                  <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>
                  {step === 1 ? <Button onClick={() => setStep(2)} icon={<ArrowRight className="size-4" />} className="flex-row-reverse">{list.length ? 'Continue' : 'Skip for now'}</Button>
                    : <Button onClick={() => router.push('/dashboard')} icon={<Sparkles className="size-4" />}>See my matches</Button>}
                </div>
                <SkillModal open={modal === kind} onClose={() => setModal(null)} kind={kind} onSaved={refresh} />
              </div>
            );
          })()}
        </Card>
      </div>
    </AppShell>
  );
}
