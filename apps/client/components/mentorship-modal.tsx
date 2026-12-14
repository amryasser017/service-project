'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { MentorProfile } from '@/lib/types';
import { useToast } from './providers';
import { Avatar, Button, Field, Input, Modal, Textarea } from './ui';

export function MentorshipRequestModal({ open, onClose, mentor }: { open: boolean; onClose: () => void; mentor: { userId: string; name: string; avatarHue: number; mentorProfile: MentorProfile } }) {
  const dirs = mentor.mentorProfile.directions;
  const [direction, setDirection] = useState<'traditional' | 'reverse'>(dirs[0] ?? 'traditional');
  const [topic, setTopic] = useState(mentor.mentorProfile.topics[0] ?? '');
  const [goals, setGoals] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const router = useRouter();
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const m = await api<{ id: string }>('/mentorships', { body: { mentorId: mentor.userId, direction, topic, goals, message } });
      toast('success', `Mentorship request sent to ${mentor.name.split(' ')[0]}`); onClose(); router.push(`/mentorship/${m.id}`);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  return (
    <Modal open={open} onClose={onClose} wide title={`Ask ${mentor.name.split(' ')[0]} to mentor you`} description="Mentorship is a longer relationship with goals and regular sessions. It does not use credits.">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl bg-paper p-3"><Avatar name={mentor.name} hue={mentor.avatarHue} size={40} /><p className="text-sm text-ink-soft">{mentor.mentorProfile.bio}</p></div>
        {error && <p role="alert" className="rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
        {dirs.length > 1 && (
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Direction">
            {(['traditional', 'reverse'] as const).map(d => (
              <button type="button" key={d} role="radio" aria-checked={direction === d} onClick={() => setDirection(d)} className={`rounded-xl border p-3 text-left text-sm ${direction === d ? 'border-brand-500 bg-brand-50' : 'border-line-strong'}`}>
                <p className="font-medium">{d === 'traditional' ? 'Traditional' : 'Reverse mentorship'}</p><p className="text-xs text-muted">{d === 'traditional' ? 'Learn from their experience' : 'They help you with modern tools'}</p>
              </button>
            ))}
          </div>
        )}
        <Field label="Topic" htmlFor="topic"><Input id="topic" required minLength={3} value={topic} onChange={e => setTopic(e.target.value)} list="mentor-topics" />
          <datalist id="mentor-topics">{mentor.mentorProfile.topics.map(t => <option key={t} value={t} />)}</datalist></Field>
        <Field label="Your goals" htmlFor="goals" hint="What would you like to be able to do after a few months?"><Textarea id="goals" required minLength={20} value={goals} onChange={e => setGoals(e.target.value)} /></Field>
        <Field label="Message" htmlFor="mmsg"><Textarea id="mmsg" required minLength={10} className="min-h-20" value={message} onChange={e => setMessage(e.target.value)} placeholder="A little about you and why you chose them" /></Field>
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Send request</Button></div>
      </form>
    </Modal>
  );
}
