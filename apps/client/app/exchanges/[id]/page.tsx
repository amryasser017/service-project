'use client';
import { use, useRef, useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, Coins, Repeat2, XCircle, Star, Circle } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Avatar, Badge, Button, Card, ErrorState, Field, Input, Modal, Skeleton, StarInput, Stars, Textarea } from '@/components/ui';
import { ExchangeStatus, PersonLink } from '@/components/cards';
import { ChatButton } from '@/components/chat-link';
import { api } from '@/lib/api';
import { useApi, usePolling } from '@/lib/hooks';
import { FORMAT_LABEL, dateTime, timeAgo } from '@/lib/format';
import type { Exchange, People } from '@/lib/types';

const ACTION_LABEL: Record<string, string> = { requested: 'Requested the session', accepted: 'Accepted', declined: 'Declined', cancelled: 'Cancelled', confirmed: 'Confirmed the session took place', completed: 'Completed: credits settled', disputed: 'Opened a dispute', resolved: 'Dispute resolved by SkillBridge' };

export default function ExchangeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session, refresh } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useApi<{ exchange: Exchange; people: People }>(`/exchanges/${id}`);
  // Real-time status by SHORT POLLING: every 4 s ask exchange-service for a small status snapshot;
  // reload the page data only when its version changes (e.g. the other member accepted).
  const version = useRef<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  usePolling(async () => {
    const s = await api<{ version: string; status: string }>(`/exchanges/${id}/status`).catch(() => null);
    if (!s) return;
    setLastChecked(new Date());
    if (version.current && version.current !== s.version) { toast('info', `This exchange was updated: ${s.status}`); await reload(); void refresh(); }
    version.current = s.version;
  }, 4000, !!data);
  const [modal, setModal] = useState<'accept' | 'decline' | 'cancel' | 'dispute' | 'review' | null>(null);
  const [text, setText] = useState('');
  const [when, setWhen] = useState('');
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);

  if (error) return <AppShell requireAuth><ErrorState message={error.message} onRetry={reload} /></AppShell>;
  // Wait for both the data and the signed-in session (the data can arrive first).
  if (loading || !data || !session) return <AppShell requireAuth><Skeleton className="h-72" /></AppShell>;
  const e = data.exchange;
  const me = session.account.id;
  const other = e.participants.find(x => x !== me)!;
  const person = data.people[other];
  const isTeacher = e.providerId === me;
  const iConfirmed = !!e.confirmations[me];
  const theyConfirmed = !!e.confirmations[other];
  const reviewed = e.reviews.some(r => r.fromId === me);
  const canReview = (e.status === 'completed' || (e.status === 'resolved' && e.dispute?.outcome === 'pay_teacher')) && !reviewed;

  async function run(path: string, body: object = {}, ok?: string) {
    setBusy(true);
    try { await api(`/exchanges/${id}/${path}`, { body }); if (ok) toast('success', ok); setModal(null); setText(''); version.current = null; await reload(); void refresh(); }
    catch (err) { toast('error', (err as Error).message); } finally { setBusy(false); }
  }

  const steps = [
    { label: 'Requested', done: true },
    { label: 'Accepted', done: ['accepted', 'completed', 'disputed', 'resolved'].includes(e.status) },
    { label: 'Both confirmed', done: e.status === 'completed' || Object.keys(e.confirmations).length === 2 },
    { label: e.type === 'credit' ? 'Credits paid' : 'Completed', done: e.status === 'completed' },
  ];

  return (
    <AppShell requireAuth>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2"><ExchangeStatus status={e.status} /><span data-testid="status-polling" className="inline-flex items-center gap-1.5 text-xs text-faint" title="Short polling every 4 seconds"><span className="size-1.5 rounded-full bg-brand-400" />{lastChecked ? `Live status · checked ${lastChecked.toLocaleTimeString()}` : 'Live status'}</span><Badge tone={e.type === 'credit' ? 'legacy' : 'brand'} icon={e.type === 'credit' ? <Coins className="size-3" /> : <Repeat2 className="size-3" />}>{e.type === 'credit' ? `${e.credits} credit${e.credits > 1 ? 's' : ''}` : 'Direct swap'}</Badge></div>
            <h1 className="mt-4 font-display text-3xl font-medium">{e.type === 'direct' ? `${e.skill.name} ⇄ ${e.returnSkill?.name}` : `${isTeacher ? 'Teaching' : 'Learning'} ${e.skill.name}`}</h1>
            <p className="mt-2 text-muted">{e.durationMinutes} minutes · {FORMAT_LABEL[e.format]}{e.scheduledAt ? ` · ${dateTime(e.scheduledAt)}` : ' · time to be agreed'}</p>

            <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Progress">
              {steps.map((s, i) => (
                <li key={s.label} className="flex flex-col gap-2">
                  <div className={`h-1.5 rounded-full ${s.done ? 'bg-brand-500' : 'bg-line'}`} />
                  <span className={`flex items-center gap-1 text-xs ${s.done ? 'font-medium text-ink' : 'text-faint'}`}>{s.done ? <CheckCircle2 className="size-3.5 text-brand-500" /> : <Circle className="size-3.5" />}{s.label}</span>
                </li>
              ))}
            </ol>

            <div className="mt-8 rounded-xl bg-paper p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-faint">Request message</p>
              <p className="mt-1.5 whitespace-pre-line text-ink-soft">{e.message}</p>
            </div>

            {e.dispute && (
              <div className="mt-4 rounded-xl border border-danger-500/20 bg-danger-50 p-4 text-sm">
                <p className="flex items-center gap-2 font-medium text-danger-600"><AlertTriangle className="size-4" />Dispute opened by {data.people[e.dispute.byId]?.name ?? 'a participant'}</p>
                <p className="mt-1 text-ink-soft">{e.dispute.reason}</p>
                {e.dispute.outcome && <p className="mt-2 font-medium">Decision: {e.dispute.outcome === 'pay_teacher' ? 'credits paid to the teacher' : 'credits returned to the learner'}. {e.dispute.note}</p>}
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              {e.status === 'pending' && isTeacher && <><Button onClick={() => setModal('accept')} icon={<CheckCircle2 className="size-4" />}>Accept</Button><Button variant="secondary" onClick={() => setModal('decline')}>Decline</Button></>}
              {e.status === 'accepted' && !iConfirmed && <Button onClick={() => run('confirm', {}, theyConfirmed ? 'Session completed. Thank you!' : 'Confirmed. Waiting for the other person.')} loading={busy} icon={<CheckCircle2 className="size-4" />}>The session took place</Button>}
              {e.status === 'accepted' && iConfirmed && <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2 text-sm text-brand-800"><CheckCircle2 className="size-4" />You confirmed. Waiting for {person?.name.split(' ')[0]}.</p>}
              {['pending', 'accepted'].includes(e.status) && !iConfirmed && !theyConfirmed && <Button variant="ghost" onClick={() => setModal('cancel')} icon={<XCircle className="size-4" />}>Cancel</Button>}
              {e.status === 'accepted' && <Button variant="ghost" onClick={() => setModal('dispute')} icon={<AlertTriangle className="size-4" />}>Report a problem</Button>}
              {canReview && <Button onClick={() => setModal('review')} icon={<Star className="size-4" />}>Leave a review</Button>}
            </div>
            {e.type === 'credit' && e.status === 'accepted' && <p className="mt-3 text-xs text-muted">{isTeacher ? `${e.credits} credit${e.credits > 1 ? 's are' : ' is'} reserved by the learner and will be paid to you when you both confirm.` : `${e.credits} credit${e.credits > 1 ? 's are' : ' is'} reserved from your wallet and paid only after you both confirm.`}</p>}
          </Card>

          {!!e.reviews.length && (
            <Card className="p-6">
              <h2 className="font-display text-xl font-medium">Reviews</h2>
              <ul className="mt-4 space-y-4">{e.reviews.map(r => <li key={r.fromId} className="flex gap-3"><Avatar name={data.people[r.fromId]?.name ?? '?'} hue={data.people[r.fromId]?.avatarHue} size={34} /><div><p className="text-sm font-medium">{data.people[r.fromId]?.name} <Stars value={r.rating} size={12} /></p><p className="mt-1 text-sm text-ink-soft">{r.comment || 'No comment'}</p></div></li>)}</ul>
            </Card>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <PersonLink id={other} person={person} size={48} />
            <p className="mt-3 text-sm text-muted">{isTeacher ? 'is learning from you' : e.type === 'direct' ? 'swaps skills with you' : 'is teaching you'}</p>
            <div className="mt-4"><ChatButton userId={other} context={{ type: 'exchange', id: e.id, title: e.skill.name }} label="Session chat" variant="primary" /></div>
          </Card>
          <Card className="p-5">
            <p className="flex items-center gap-2 font-medium"><CalendarClock className="size-4 text-brand-500" />Timeline</p>
            <ol className="mt-4 space-y-3 border-l border-line pl-4">
              {e.timeline.map((t, i) => <li key={i} className="relative text-sm"><span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-brand-400" /><p>{t.by === 'system' ? 'SkillBridge' : t.by === me ? 'You' : data.people[t.by]?.name ?? 'Administrator'}: {ACTION_LABEL[t.action] ?? t.action}</p>{t.note && <p className="text-xs text-muted">{t.note}</p>}<p className="text-xs text-faint">{timeAgo(t.at)}</p></li>)}
            </ol>
          </Card>
        </aside>
      </div>

      <Modal open={modal === 'accept'} onClose={() => setModal(null)} title="Accept this request" description="Confirm the time and add a note for the learner.">
        <div className="space-y-4"><Field label="Session time" htmlFor="w" optional><Input id="w" type="datetime-local" value={when} onChange={ev => setWhen(ev.target.value)} /></Field><Field label="Note" htmlFor="n" optional><Textarea id="n" className="min-h-20" value={text} onChange={ev => setText(ev.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Back</Button><Button loading={busy} onClick={() => run('respond', { accept: true, scheduledAt: when ? new Date(when).toISOString() : undefined, note: text || undefined }, 'Request accepted')}>Accept</Button></div></div>
      </Modal>
      <Modal open={modal === 'decline' || modal === 'cancel'} onClose={() => setModal(null)} title={modal === 'decline' ? 'Decline this request' : 'Cancel this session'} description="Any reserved credits are returned to the learner automatically.">
        <div className="space-y-4"><Field label="Reason" htmlFor="r" optional><Textarea id="r" className="min-h-20" value={text} onChange={ev => setText(ev.target.value)} placeholder="A kind word helps" /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Back</Button><Button variant="danger" loading={busy} onClick={() => modal === 'decline' ? run('respond', { accept: false, note: text || undefined }, 'Request declined') : run('cancel', { reason: text || undefined }, 'Session cancelled')}>{modal === 'decline' ? 'Decline' : 'Cancel session'}</Button></div></div>
      </Modal>
      <Modal open={modal === 'dispute'} onClose={() => setModal(null)} title="Report a problem with this session" description="Credits stay reserved and a SkillBridge administrator reviews what happened.">
        <div className="space-y-4"><Field label="What went wrong?" htmlFor="d"><Textarea id="d" required minLength={15} value={text} onChange={ev => setText(ev.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Back</Button><Button variant="danger" loading={busy} disabled={text.trim().length < 15} onClick={() => run('dispute', { reason: text }, 'Dispute opened. We will be in touch.')}>Open dispute</Button></div></div>
      </Modal>
      <Modal open={modal === 'review'} onClose={() => setModal(null)} title={`Review ${person?.name.split(' ')[0]}`} description="Reviews help others find great teachers and learners.">
        <div className="space-y-4"><StarInput value={rating} onChange={setRating} /><Field label="Comment" htmlFor="c" optional><Textarea id="c" value={text} onChange={ev => setText(ev.target.value)} placeholder="What made this session valuable?" /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setModal(null)}>Back</Button><Button loading={busy} onClick={() => run('review', { rating, comment: text }, 'Thank you for your review')}>Submit review</Button></div></div>
      </Modal>
    </AppShell>
  );
}
