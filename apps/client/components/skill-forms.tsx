'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import type { Category, Format, Level, OfferedSkill, Person, Profile, WantedSkill } from '@/lib/types';
import { FORMAT_LABEL, LEVEL_LABEL } from '@/lib/format';
import { useApi } from '@/lib/hooks';
import { useAuth, useToast } from './providers';
import { Button, Field, Input, Modal, Select, Textarea, Avatar, Badge } from './ui';
import { Coins, Repeat2 } from 'lucide-react';
import Link from 'next/link';

export function useCategories() { return useApi<Category[]>('/skills/categories').data ?? []; }

type Kind = 'offered' | 'wanted';
const LEVELS = Object.keys(LEVEL_LABEL) as Level[];
const FORMATS = Object.keys(FORMAT_LABEL) as Format[];

/** Add or edit a skill you teach (offered) or want to learn (wanted). */
export function SkillModal({ open, onClose, kind, initial, onSaved }: { open: boolean; onClose: () => void; kind: Kind; initial?: OfferedSkill | WantedSkill | null; onSaved: () => void }) {
  const cats = useCategories();
  const toast = useToast();
  const blank = { name: '', category: '', level: 'intermediate' as Level, currentLevel: 'beginner' as Level, description: '', teachingExperience: '', availability: '', objective: '', format: 'online' as Format, language: 'English' };
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { if (open) { setF({ ...blank, ...(initial as object ?? {}) }); setError(''); } }, [open, initial]); // eslint-disable-line
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(x => ({ ...x, [k]: e.target.value }));

  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    const skill = kind === 'offered'
      ? { name: f.name, category: f.category, level: f.level, description: f.description, teachingExperience: f.teachingExperience, availability: f.availability, format: f.format, language: f.language }
      : { name: f.name, category: f.category, currentLevel: f.currentLevel, objective: f.objective, format: f.format, language: f.language };
    try {
      if (initial) await api(`/profiles/me/skills/${kind}/${initial.id}`, { method: 'PATCH', body: skill });
      else await api('/profiles/me/skills', { body: { kind, skill } });
      toast('success', initial ? 'Skill updated' : kind === 'offered' ? 'Skill added to what you teach' : 'Added to your learning goals');
      onSaved(); onClose();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} wide title={initial ? 'Edit skill' : kind === 'offered' ? 'A skill you can teach' : 'A skill you want to learn'}
      description={kind === 'offered' ? 'Be specific: "Excel for small business accounting" matches better than "Excel".' : 'Say what you want to achieve so teachers know how to help.'}>
      <form onSubmit={save} className="space-y-4">
        {error && <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Skill" htmlFor="sk-name"><Input id="sk-name" required value={f.name} onChange={set('name')} placeholder={kind === 'offered' ? 'e.g. Python for automation' : 'e.g. UI design'} /></Field>
          <Field label="Category" htmlFor="sk-cat"><Select id="sk-cat" required value={f.category} onChange={set('category')}><option value="">Choose a category</option>{cats.map(c => <option key={c.id}>{c.name}</option>)}</Select></Field>
          {kind === 'offered'
            ? <Field label="Your level" htmlFor="sk-level"><Select id="sk-level" value={f.level} onChange={set('level')}>{LEVELS.map(l => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}</Select></Field>
            : <Field label="Your current level" htmlFor="sk-level"><Select id="sk-level" value={f.currentLevel} onChange={set('currentLevel')}>{LEVELS.map(l => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}</Select></Field>}
          <Field label="Preferred format" htmlFor="sk-format"><Select id="sk-format" value={f.format} onChange={set('format')}>{FORMATS.map(x => <option key={x} value={x}>{FORMAT_LABEL[x]}</option>)}</Select></Field>
          <Field label="Language" htmlFor="sk-lang"><Input id="sk-lang" value={f.language} onChange={set('language')} /></Field>
          {kind === 'offered' && <Field label="Availability" htmlFor="sk-av" optional><Input id="sk-av" value={f.availability} onChange={set('availability')} placeholder="Weekday evenings, Saturdays" /></Field>}
        </div>
        {kind === 'offered' ? <>
          <Field label="What you teach" htmlFor="sk-desc" optional><Textarea id="sk-desc" value={f.description} onChange={set('description')} placeholder="What will a learner be able to do after a few sessions?" /></Field>
          <Field label="Teaching experience" htmlFor="sk-exp" optional><Input id="sk-exp" value={f.teachingExperience} onChange={set('teachingExperience')} placeholder="Trained 20 junior engineers at my company" /></Field>
        </> : <Field label="Learning objective" htmlFor="sk-obj" optional><Textarea id="sk-obj" value={f.objective} onChange={set('objective')} placeholder="I want to design the logo and social posts for my bakery" /></Field>}
        <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>{initial ? 'Save changes' : 'Add skill'}</Button></div>
      </form>
    </Modal>
  );
}

/**
 * Request an exchange with a member for one of their skills: a direct swap
 * (you teach something back) or a credit session (credits are reserved now).
 */
export function RequestExchangeModal({ open, onClose, person, skill, onDone }: { open: boolean; onClose: () => void; person: Pick<Person, 'userId' | 'name' | 'avatarHue' | 'headline'>; skill: { id: string; name: string }; onDone?: (id: string) => void }) {
  const { session, setBalance } = useAuth();
  const toast = useToast();
  const mine = session?.profile?.skillsOffered ?? [];
  const [type, setType] = useState<'credit' | 'direct'>('credit');
  const [returnSkillId, setReturn] = useState('');
  const [duration, setDuration] = useState(60);
  const [when, setWhen] = useState('');
  const [format, setFormat] = useState<Format>('online');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const credits = Math.max(1, Math.round(duration / 60));
  const balance = session?.wallet?.balance ?? 0;

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const ex = await api<{ id: string }>('/exchanges', { body: { providerId: person.userId, skillId: skill.id, type, returnSkillId: type === 'direct' ? returnSkillId : undefined, durationMinutes: duration, scheduledAt: when ? new Date(when).toISOString() : undefined, format, message } });
      if (type === 'credit') setBalance(balance - credits);
      toast('success', `Request sent to ${person.name.split(' ')[0]}`);
      onClose(); onDone?.(ex.id);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <Modal open={open} onClose={onClose} wide title={`Learn ${skill.name}`} description="Your request is private between you and the teacher.">
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl bg-paper p-3"><Avatar name={person.name} hue={person.avatarHue} size={40} /><div className="min-w-0"><p className="font-medium">{person.name}</p><p className="truncate text-sm text-muted">{person.headline || 'SkillBridge member'}</p></div></div>
        {error && <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Exchange type">
          {([['credit', Coins, 'Use credits', `${credits} credit${credits > 1 ? 's' : ''} reserved now, paid after the session`], ['direct', Repeat2, 'Direct swap', 'You teach one of your skills in return']] as const).map(([v, I, t, d]) => (
            <button type="button" key={v} role="radio" aria-checked={type === v} onClick={() => setType(v)} className={`rounded-xl border p-4 text-left transition-colors ${type === v ? 'border-brand-500 bg-brand-50 ring-4 ring-brand-500/10' : 'border-line-strong hover:border-faint'}`}>
              <I className={`size-5 ${type === v ? 'text-brand-600' : 'text-faint'}`} /><p className="mt-2 font-medium">{t}</p><p className="text-xs text-muted">{d}</p>
            </button>
          ))}
        </div>
        {type === 'direct' && (mine.length ? (
          <Field label="What will you teach in return?" htmlFor="ret"><Select id="ret" required value={returnSkillId} onChange={e => setReturn(e.target.value)}><option value="">Choose one of your skills</option>{mine.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
        ) : <p className="rounded-xl bg-legacy-50 px-4 py-3 text-sm text-legacy-700">Add a skill you can teach on <Link href="/profile" className="font-medium underline">your profile</Link> to propose a swap.</p>)}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Length" htmlFor="dur"><Select id="dur" value={duration} onChange={e => setDuration(+e.target.value)}>{[30, 60, 90, 120].map(m => <option key={m} value={m}>{m} minutes</option>)}</Select></Field>
          <Field label="Format" htmlFor="fmt"><Select id="fmt" value={format} onChange={e => setFormat(e.target.value as Format)}>{FORMATS.map(x => <option key={x} value={x}>{FORMAT_LABEL[x]}</option>)}</Select></Field>
          <Field label="Proposed time" htmlFor="when" optional><Input id="when" type="datetime-local" value={when} onChange={e => setWhen(e.target.value)} /></Field>
        </div>
        <Field label="Message" htmlFor="msg" hint="Introduce yourself and what you hope to learn."><Textarea id="msg" required minLength={10} value={message} onChange={e => setMessage(e.target.value)} placeholder={`Hi ${person.name.split(' ')[0]}, I run a small bakery and want to…`} /></Field>
        {type === 'credit' && <p className="flex items-center gap-2 text-sm text-muted"><Coins className="size-4 text-legacy-500" />You have <b className="text-ink">{balance}</b> credits. {balance < credits && <Badge tone="danger">Not enough credits</Badge>}</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy} disabled={(type === 'credit' && balance < credits) || (type === 'direct' && !returnSkillId)}>Send request</Button></div>
      </form>
    </Modal>
  );
}

export type { Profile };
