'use client';
import { use, useState } from 'react';
import { CalendarPlus, CheckCircle2, Target, Video, XCircle, Star } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Badge, Button, Card, ErrorState, Field, Input, Modal, Select, Skeleton, StarInput, Stars, Textarea } from '@/components/ui';
import { PersonLink } from '@/components/cards';
import { ChatButton } from '@/components/chat-link';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { dateTime, timeAgo } from '@/lib/format';
import type { Mentorship, People, Session } from '@/lib/types';

export default function MentorshipDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useApi<{ mentorship: Mentorship; people: People }>(`/mentorships/${id}`);
  const [modal, setModal] = useState<'schedule' | 'respond' | 'end' | null>(null);
  const [feedbackFor, setFeedbackFor] = useState<Session | null>(null);
  const [form, setForm] = useState({ when: '', duration: 60, agenda: '', link: '', note: '' });
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);

  if (error) return <AppShell requireAuth><ErrorState message={error.message} onRetry={reload} /></AppShell>;
  // Wait for both the data and the signed-in session (the data can arrive first).
  if (loading || !data || !session) return <AppShell requireAuth><Skeleton className="h-72" /></AppShell>;
  const m = data.mentorship;
  const me = session.account.id;
  const isMentor = m.mentorId === me;
  const other = isMentor ? m.menteeId : m.mentorId;
  const sessions = m.sessions ?? [];

  async function run(fn: () => Promise<unknown>, ok: string) {
    setBusy(true);
    try { await fn(); toast('success', ok); setModal(null); setFeedbackFor(null); setForm({ when: '', duration: 60, agenda: '', link: '', note: '' }); await reload(); }
    catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); }
  }

  return (
    <AppShell requireAuth>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap gap-2"><Badge tone={m.status === 'active' ? 'brand' : m.status === 'pending' ? 'legacy' : 'outline'}>{m.status}</Badge><Badge tone={m.direction === 'reverse' ? 'legacy' : 'neutral'}>{m.direction === 'reverse' ? 'Reverse mentorship' : 'Traditional mentorship'}</Badge></div>
            <h1 className="mt-4 font-display text-3xl font-medium">{m.topic}</h1>
            <p className="mt-1 text-sm text-muted">Started {timeAgo(m.createdAt)}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-paper p-4"><p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-faint"><Target className="size-3.5" />Goals</p><p className="mt-1.5 whitespace-pre-line text-sm text-ink-soft">{m.goals}</p></div>
              <div className="rounded-xl bg-paper p-4"><p className="text-xs font-medium uppercase tracking-wide text-faint">Request message</p><p className="mt-1.5 whitespace-pre-line text-sm text-ink-soft">{m.message}</p>{m.responseNote && <p className="mt-2 text-sm"><b>Reply:</b> {m.responseNote}</p>}</div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {m.status === 'pending' && isMentor && <><Button onClick={() => run(() => api(`/mentorships/${id}/respond`, { body: { accept: true, note: form.note } }), 'You are now mentoring this member')} loading={busy} icon={<CheckCircle2 className="size-4" />}>Accept</Button><Button variant="secondary" onClick={() => run(() => api(`/mentorships/${id}/respond`, { body: { accept: false } }), 'Request declined')}>Decline</Button></>}
              {m.status === 'active' && <Button onClick={() => setModal('schedule')} icon={<CalendarPlus className="size-4" />}>Schedule a session</Button>}
              {['pending', 'active'].includes(m.status) && <Button variant="ghost" onClick={() => setModal('end')} icon={<XCircle className="size-4" />}>{m.status === 'pending' ? 'Withdraw' : 'End mentorship'}</Button>}
            </div>
          </Card>

          <section>
            <h2 className="mb-4 font-display text-2xl font-medium">Sessions</h2>
            {!sessions.length ? <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-sm text-muted">{m.status === 'active' ? 'No sessions yet. Schedule the first one to get started.' : 'Sessions appear here once the mentorship is active.'}</p> : (
              <div className="space-y-3">
                {sessions.map(s => {
                  const myFeedback = s.feedback.find(f => f.fromId === me);
                  return (
                    <Card key={s.id} className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div><p className="font-medium">{dateTime(s.scheduledAt)} · {s.durationMinutes} min</p><p className="mt-1 text-sm text-ink-soft">{s.agenda}</p></div>
                        <Badge tone={s.status === 'completed' ? 'success' : s.status === 'scheduled' ? 'brand' : 'outline'}>{s.status}</Badge>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        {s.meetingLink && s.status === 'scheduled' && <a href={s.meetingLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-800"><Video className="size-4" />Join meeting</a>}
                        {s.status === 'scheduled' && <><Button size="sm" variant="secondary" onClick={() => run(() => api(`/mentorships/sessions/${s.id}`, { method: 'PATCH', body: { status: 'completed' } }), 'Session marked as completed')}>Mark completed</Button><Button size="sm" variant="ghost" onClick={() => run(() => api(`/mentorships/sessions/${s.id}`, { method: 'PATCH', body: { status: 'cancelled' } }), 'Session cancelled')}>Cancel</Button></>}
                        {s.status === 'completed' && !myFeedback && <Button size="sm" onClick={() => setFeedbackFor(s)} icon={<Star className="size-4" />}>Give feedback</Button>}
                      </div>
                      {!!s.feedback.length && <ul className="mt-4 space-y-2 border-t border-line pt-3">{s.feedback.map(f => <li key={f.fromId} className="text-sm"><Stars value={f.rating} size={12} /> <span className="font-medium">{f.fromId === me ? 'You' : data.people[f.fromId]?.name}</span>{f.comment && <span className="text-ink-soft">: {f.comment}</span>}</li>)}</ul>}
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        <aside className="space-y-4">
          <Card className="p-5"><p className="mb-3 text-xs font-medium uppercase tracking-wide text-faint">{isMentor ? 'Mentee' : 'Mentor'}</p><PersonLink id={other} person={data.people[other]} size={48} />
            <div className="mt-4"><ChatButton userId={other} context={{ type: 'mentorship', id: m.id, title: m.topic }} label="Mentorship chat" variant="primary" /></div></Card>
          <p className="px-1 text-xs leading-relaxed text-muted">Mentorship does not use credits. It is a commitment of time and attention, recognised by ratings on the mentor&apos;s profile.</p>
        </aside>
      </div>

      <Modal open={modal === 'schedule'} onClose={() => setModal(null)} title="Schedule a session">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Date and time" htmlFor="sw"><Input id="sw" type="datetime-local" required value={form.when} onChange={e => setForm({ ...form, when: e.target.value })} /></Field>
            <Field label="Length" htmlFor="sd"><Select id="sd" value={form.duration} onChange={e => setForm({ ...form, duration: +e.target.value })}>{[30, 45, 60, 90].map(n => <option key={n} value={n}>{n} minutes</option>)}</Select></Field></div>
          <Field label="Agenda" htmlFor="sa"><Textarea id="sa" required value={form.agenda} onChange={e => setForm({ ...form, agenda: e.target.value })} placeholder="What will you work on?" /></Field>
          <Field label="Meeting link" htmlFor="sl" optional hint="Any https:// video call link"><Input id="sl" value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} placeholder="https://" /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button><Button loading={busy} disabled={!form.when || form.agenda.length < 5} onClick={() => run(() => api(`/mentorships/${id}/sessions`, { body: { scheduledAt: new Date(form.when).toISOString(), durationMinutes: form.duration, agenda: form.agenda, meetingLink: form.link } }), 'Session scheduled. Your partner was notified.')}>Schedule</Button></div>
        </div>
      </Modal>
      <Modal open={modal === 'end'} onClose={() => setModal(null)} title={m.status === 'pending' ? 'Withdraw request' : 'End this mentorship'} description="Upcoming sessions will be cancelled.">
        <div className="space-y-4"><Field label="Closing note" htmlFor="en" optional><Textarea id="en" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Thank you for everything…" /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Back</Button><Button variant="danger" loading={busy} onClick={() => run(() => api(`/mentorships/${id}/end`, { body: { note: form.note } }), 'Mentorship closed')}>Confirm</Button></div></div>
      </Modal>
      <Modal open={!!feedbackFor} onClose={() => setFeedbackFor(null)} title="Session feedback" description={isMentor ? 'Private notes on how the session went.' : 'Your rating appears on the mentor\'s profile.'}>
        <div className="space-y-4"><StarInput value={rating} onChange={setRating} /><Field label="Comment" htmlFor="fc" optional><Textarea id="fc" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setFeedbackFor(null)}>Cancel</Button><Button loading={busy} onClick={() => run(() => api(`/mentorships/sessions/${feedbackFor!.id}/feedback`, { body: { rating, comment: form.note } }), 'Thank you for your feedback')}>Send</Button></div></div>
      </Modal>
    </AppShell>
  );
}
