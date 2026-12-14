'use client';
import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Pencil, Plus, Trash2, Eye } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Badge, Button, ButtonLink, Card, Field, Input, PageHeader, Select, TagInput, Textarea } from '@/components/ui';
import { SkillModal } from '@/components/skill-forms';
import { api } from '@/lib/api';
import { FORMAT_LABEL, LEVEL_LABEL, STAGE_LABEL } from '@/lib/format';
import type { Format, OfferedSkill, Stage, WantedSkill } from '@/lib/types';

export default function ProfileEditor() {
  const { session, refresh } = useAuth();
  const toast = useToast();
  const p = session?.profile;
  const [f, setF] = useState({ headline: '', bio: '', location: '', careerStage: 'early_career' as Stage, yearsExperience: 0, fields: [] as string[], languages: [] as string[], interests: [] as string[] });
  const [m, setM] = useState({ enabled: false, expertise: [] as string[], topics: [] as string[], availability: '', format: 'online' as Format, bio: '', directions: ['traditional'] as ('traditional' | 'reverse')[] });
  const [modal, setModal] = useState<{ kind: 'offered' | 'wanted'; skill?: OfferedSkill | WantedSkill } | null>(null);
  const [busy, setBusy] = useState<'' | 'profile' | 'mentor'>('');
  useEffect(() => {
    if (!p) return;
    setF({ headline: p.headline, bio: p.bio, location: p.location, careerStage: p.careerStage, yearsExperience: p.yearsExperience, fields: p.fields, languages: p.languages, interests: p.interests });
    setM({ enabled: p.mentor.enabled, expertise: p.mentor.expertise, topics: p.mentor.topics, availability: p.mentor.availability, format: p.mentor.format, bio: p.mentor.bio, directions: p.mentor.directions });
  }, [p?.userId]); // eslint-disable-line

  const save = async (what: 'profile' | 'mentor') => {
    setBusy(what);
    try { await api(what === 'profile' ? '/profiles/me' : '/profiles/me/mentor', { method: what === 'profile' ? 'PATCH' : 'PUT', body: what === 'profile' ? f : m }); await refresh(); toast('success', what === 'profile' ? 'Profile saved' : m.enabled ? 'You are listed as a mentor' : 'Mentor settings saved'); }
    catch (e) { toast('error', (e as Error).message); } finally { setBusy(''); }
  };
  const remove = async (kind: 'offered' | 'wanted', id: string) => { try { await api(`/profiles/me/skills/${kind}/${id}`, { method: 'DELETE' }); await refresh(); } catch (e) { toast('error', (e as Error).message); } };
  if (!p) return <AppShell requireAuth><div /></AppShell>;

  const SkillList = ({ kind }: { kind: 'offered' | 'wanted' }) => {
    const list = kind === 'offered' ? p.skillsOffered : p.skillsWanted;
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-xl font-medium">{kind === 'offered' ? <><GraduationCap className="size-5 text-brand-500" />Skills I can teach</> : <><BookOpen className="size-5 text-legacy-500" />My learning goals</>}</h2>
          <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => setModal({ kind })}>Add</Button></div>
        {!list.length && <p className="mt-4 text-sm text-muted">{kind === 'offered' ? 'Everyone can teach something. Add your first skill.' : 'Add what you want to learn to get matched.'}</p>}
        <ul className="mt-4 divide-y divide-line">{list.map(s => (
          <li key={s.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1"><p className="font-medium">{s.name}</p><p className="text-xs text-muted">{s.category} · {LEVEL_LABEL['level' in s ? s.level : s.currentLevel]} · {FORMAT_LABEL[s.format]} · {s.language}</p></div>
            <Button size="sm" variant="ghost" aria-label={`Edit ${s.name}`} icon={<Pencil className="size-4" />} onClick={() => setModal({ kind, skill: s })} />
            <Button size="sm" variant="ghost" aria-label={`Remove ${s.name}`} icon={<Trash2 className="size-4" />} onClick={() => remove(kind, s.id)} />
          </li>
        ))}</ul>
      </Card>
    );
  };

  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Your profile" title="Profile & skills" description="A complete profile gets better matches and more trust." actions={<ButtonLink href={`/people/${p.userId}`} variant="secondary" icon={<Eye className="size-4" />}>View public profile</ButtonLink>} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="space-y-5 p-6 xl:row-span-2">
          <h2 className="font-display text-xl font-medium">About you</h2>
          <Field label="Headline" htmlFor="h"><Input id="h" value={f.headline} onChange={e => setF({ ...f, headline: e.target.value })} /></Field>
          <Field label="Bio" htmlFor="b" hint="Your journey, what you care about, how you like to teach and learn."><Textarea id="b" className="min-h-36" value={f.bio} onChange={e => setF({ ...f, bio: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Career stage" htmlFor="cs"><Select id="cs" value={f.careerStage} onChange={e => setF({ ...f, careerStage: e.target.value as Stage })}>{(Object.keys(STAGE_LABEL) as Stage[]).map(s => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</Select></Field>
            <Field label="Years of experience" htmlFor="ye"><Input id="ye" type="number" min={0} max={70} value={f.yearsExperience} onChange={e => setF({ ...f, yearsExperience: Math.max(0, Math.min(70, +e.target.value)) })} /></Field>
          </div>
          <Field label="Location" htmlFor="lo" optional><Input id="lo" value={f.location} onChange={e => setF({ ...f, location: e.target.value })} /></Field>
          <Field label="Professional fields" htmlFor="fi"><TagInput id="fi" value={f.fields} onChange={fields => setF({ ...f, fields })} max={8} /></Field>
          <Field label="Languages" htmlFor="la"><TagInput id="la" value={f.languages} onChange={languages => setF({ ...f, languages })} max={8} /></Field>
          <Field label="Interests" htmlFor="in" optional><TagInput id="in" value={f.interests} onChange={interests => setF({ ...f, interests })} max={15} /></Field>
          <div className="flex justify-end"><Button onClick={() => save('profile')} loading={busy === 'profile'}>Save profile</Button></div>
        </Card>
        <SkillList kind="offered" />
        <SkillList kind="wanted" />
        <Card id="mentor" className="scroll-mt-24 space-y-5 p-6 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="font-display text-xl font-medium">Mentorship</h2><p className="text-sm text-muted">Offer longer-term guidance. Reverse mentorship means helping more experienced people with modern skills.</p></div>
            <label className="flex cursor-pointer items-center gap-3"><span className="text-sm font-medium">{m.enabled ? 'Accepting mentees' : 'Not mentoring'}</span>
              <button type="button" role="switch" aria-checked={m.enabled} onClick={() => setM({ ...m, enabled: !m.enabled })} className={`relative h-6 w-11 rounded-full transition-colors ${m.enabled ? 'bg-brand-600' : 'bg-line-strong'}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${m.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} /></button>
            </label>
          </div>
          {m.enabled && (
            <div className="grid gap-5 md:grid-cols-2">
              <Field label="Mentor bio" htmlFor="mb" hint="Who you help and how."><Textarea id="mb" value={m.bio} onChange={e => setM({ ...m, bio: e.target.value })} /></Field>
              <div className="space-y-5">
                <Field label="Areas of expertise" htmlFor="me"><TagInput id="me" value={m.expertise} onChange={expertise => setM({ ...m, expertise })} /></Field>
                <Field label="Topics you can mentor on" htmlFor="mt"><TagInput id="mt" value={m.topics} onChange={topics => setM({ ...m, topics })} /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Availability" htmlFor="ma"><Input id="ma" value={m.availability} onChange={e => setM({ ...m, availability: e.target.value })} placeholder="Two evenings a week" /></Field>
                <Field label="Format" htmlFor="mf"><Select id="mf" value={m.format} onChange={e => setM({ ...m, format: e.target.value as Format })}>{Object.entries(FORMAT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
              </div>
              <div><p className="mb-2 text-[13px] font-medium">Direction</p><div className="flex flex-wrap gap-2">{(['traditional', 'reverse'] as const).map(d => (
                <button type="button" key={d} aria-pressed={m.directions.includes(d)} onClick={() => setM({ ...m, directions: m.directions.includes(d) ? (m.directions.length > 1 ? m.directions.filter(x => x !== d) : m.directions) : [...m.directions, d] })}
                  className={`rounded-xl border px-4 py-2 text-sm ${m.directions.includes(d) ? 'border-brand-500 bg-brand-50 font-medium text-brand-800' : 'border-line-strong'}`}>{d === 'traditional' ? 'Traditional' : 'Reverse'}</button>))}</div></div>
            </div>
          )}
          <div className="flex items-center justify-between">{p.mentor.ratingCount > 0 ? <Badge tone="legacy">Rated {p.mentor.rating} by {p.mentor.ratingCount} mentees</Badge> : <span />}<Button onClick={() => save('mentor')} loading={busy === 'mentor'}>Save mentor settings</Button></div>
        </Card>
      </div>
      {modal && <SkillModal open onClose={() => setModal(null)} kind={modal.kind} initial={modal.skill ?? null} onSaved={refresh} />}
    </AppShell>
  );
}
