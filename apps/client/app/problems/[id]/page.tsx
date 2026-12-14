'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { BellPlus, BellRing, BookOpenText, CheckCircle2, CornerDownRight, HelpCircle, Lightbulb, MessageCircle, ThumbsUp, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Avatar, Badge, Button, Card, ErrorState, Select, Skeleton, Textarea } from '@/components/ui';
import { PersonLink } from '@/components/cards';
import { ReportButton } from '@/components/report';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { timeAgo } from '@/lib/format';
import type { Experience, People, Problem, ResponseItem } from '@/lib/types';

type Data = { problem: Problem; responses: ResponseItem[]; related: Experience[]; people: People };
const KIND = { solution: { label: 'Suggested solution', icon: Lightbulb, tone: 'brand' as const }, experience: { label: 'Shared experience', icon: BookOpenText, tone: 'legacy' as const }, question: { label: 'Question', icon: HelpCircle, tone: 'outline' as const }, comment: { label: 'Comment', icon: MessageCircle, tone: 'neutral' as const } };

export default function ProblemDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi<Data>(`/problems/${id}`);
  const [body, setBody] = useState('');
  const [kind, setKind] = useState<ResponseItem['kind']>('solution');
  const [linked, setLinked] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  if (error) return <AppShell><ErrorState message={error.message} onRetry={reload} /></AppShell>;
  if (loading || !data) return <AppShell><Skeleton className="h-64" /></AppShell>;
  const p = data.problem;
  const me = session?.account.id;
  const isAuthor = me === p.authorId;
  const top = data.responses.filter(r => !r.parentId);
  const children = (rid: string) => data.responses.filter(r => r.parentId === rid);

  async function post(payload: object) {
    setBusy(true);
    try { await api(`/problems/${id}/responses`, { body: payload }); await reload(); return true; }
    catch (e) { toast('error', (e as Error).message); return false; } finally { setBusy(false); }
  }
  const act = async (fn: () => Promise<unknown>, ok?: string) => { try { await fn(); if (ok) toast('success', ok); await reload(); } catch (e) { toast('error', (e as Error).message); } };

  const Item = ({ r, nested }: { r: ResponseItem; nested?: boolean }) => {
    const k = KIND[r.kind];
    const person = data.people[r.authorId];
    return (
      <div className={`${nested ? 'ml-10 mt-3 border-l-2 border-line pl-4' : ''}`}>
        <div className={`rounded-2xl ${r.accepted ? 'border-2 border-brand-400 bg-brand-50/50' : nested ? '' : 'border border-line bg-surface'} ${nested ? '' : 'p-5'}`}>
          {r.accepted && <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-brand-700"><CheckCircle2 className="size-4" />Accepted solution</p>}
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/people/${r.authorId}`} className="flex items-center gap-2"><Avatar name={person?.name ?? '?'} hue={person?.avatarHue} size={nested ? 26 : 32} /><span className="text-sm font-medium">{person?.name}</span></Link>
            {!nested && <Badge tone={k.tone} icon={<k.icon className="size-3" />}>{k.label}</Badge>}
            <span className="text-xs text-faint">{timeAgo(r.createdAt)}</span>
          </div>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-ink-soft">{r.body}</p>
          {r.linkedExperienceId && <Link href={`/experiences/${r.linkedExperienceId}`} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-legacy-50 px-3 py-1.5 text-sm font-medium text-legacy-700"><BookOpenText className="size-4" />Read the related experience</Link>}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <button disabled={!session || r.authorId === me} onClick={() => act(() => api(`/responses/${r.id}/helpful`, { method: 'POST' }))} className={`inline-flex items-center gap-1 ${me && r.helpful.includes(me) ? 'font-medium text-brand-700' : 'text-muted hover:text-ink'} disabled:opacity-50`}><ThumbsUp className="size-3.5" />Helpful {r.helpfulCount > 0 && r.helpfulCount}</button>
            {session && !nested && <button onClick={() => { setReplyTo(replyTo === r.id ? null : r.id); setReply(''); }} className="inline-flex items-center gap-1 text-muted hover:text-ink"><CornerDownRight className="size-3.5" />Reply</button>}
            {isAuthor && p.status === 'open' && !nested && r.authorId !== me && <Button size="sm" variant="secondary" onClick={() => act(() => api(`/problems/${id}/accept`, { body: { responseId: r.id } }), 'Marked as the solution. The helper earned a contribution credit.')} icon={<CheckCircle2 className="size-4" />}>Mark as solution</Button>}
            {r.authorId === me && !r.accepted && <button onClick={() => act(() => api(`/responses/${r.id}`, { method: 'DELETE' }))} className="inline-flex items-center gap-1 text-faint hover:text-danger-500"><Trash2 className="size-3.5" />Delete</button>}
            <ReportButton targetType="response" targetId={r.id} compact />
          </div>
          {replyTo === r.id && (
            <form className="mt-3 flex gap-2" onSubmit={async e => { e.preventDefault(); if (await post({ body: reply, kind: 'comment', parentId: r.id })) { setReplyTo(null); } }}>
              <Textarea aria-label="Reply" required className="min-h-11 py-2" value={reply} onChange={e => setReply(e.target.value)} placeholder="Ask a clarifying question or add a detail" />
              <Button type="submit" size="sm" loading={busy} className="self-end">Reply</Button>
            </form>
          )}
        </div>
        {!nested && children(r.id).map(c => <Item key={c.id} r={c} nested />)}
      </div>
    );
  };

  return (
    <AppShell>
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-8">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {p.status === 'solved' ? <Badge tone="success" icon={<CheckCircle2 className="size-3" />}>Solved</Badge> : <Badge tone="outline">Open</Badge>}
              {p.urgency === 'high' && <Badge tone="danger">Urgent</Badge>}
              <span className="text-muted">{p.field} · {p.category}</span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-medium leading-tight sm:text-4xl">{p.title}</h1>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <PersonLink id={p.authorId} person={data.people[p.authorId]} size={36} sub={`asked ${timeAgo(p.createdAt)} · ${p.views} views`} />
              {session && <Button variant="secondary" size="sm" onClick={async () => { const r = await api<{ following: boolean }>(`/problems/${id}/follow`, { method: 'POST' }); setData(d => d && ({ ...d, problem: { ...d.problem, following: r.following } })); }} icon={p.following ? <BellRing className="size-4 text-brand-600" /> : <BellPlus className="size-4" />}>{p.following ? 'Following' : 'Follow'}</Button>}
            </div>
            <div className="mt-6 space-y-5">
              {[['Context', p.context], ['The challenge', p.challenge], ['Already tried', p.tried], ['Help needed', p.helpNeeded]].filter(([, t]) => t).map(([l, t]) => (
                <section key={l}><h2 className="eyebrow mb-1.5">{l}</h2><p className="whitespace-pre-line leading-relaxed text-ink-soft">{t}</p></section>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between"><div className="flex flex-wrap gap-1.5">{p.tags.map(t => <span key={t} className="rounded-md bg-ink/5 px-2 py-0.5 text-xs text-ink-soft">#{t}</span>)}</div><ReportButton targetType="problem" targetId={p.id} /></div>
          </Card>

          <section aria-labelledby="responses">
            <h2 id="responses" className="mb-4 font-display text-2xl font-medium">{top.length} {top.length === 1 ? 'response' : 'responses'}</h2>
            <div className="space-y-4">{top.map(r => <Item key={r.id} r={r} />)}</div>
            {session ? (
              <Card className="mt-6 p-5">
                <h3 className="font-medium">Help {data.people[p.authorId]?.name.split(' ')[0] ?? 'them'}</h3>
                <form className="mt-3 space-y-3" onSubmit={async e => { e.preventDefault(); if (await post({ body, kind, linkedExperienceId: linked || undefined })) { setBody(''); setLinked(''); toast('success', 'Thank you for helping.'); } }}>
                  <div className="flex flex-wrap gap-2">{(['solution', 'experience', 'question', 'comment'] as const).map(k => { const K = KIND[k]; return <button type="button" key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${kind === k ? 'border-brand-600 bg-brand-50 font-medium text-brand-800' : 'border-line-strong text-ink-soft'}`}><K.icon className="size-3.5" />{K.label}</button>; })}</div>
                  <Textarea aria-label="Your response" required value={body} onChange={e => setBody(e.target.value)} placeholder={kind === 'solution' ? 'Practical steps that worked for you…' : kind === 'experience' ? 'When I faced something similar…' : 'Your message'} />
                  {kind === 'experience' && !!data.related.length && <Select aria-label="Link an experience" value={linked} onChange={e => setLinked(e.target.value)}><option value="">Link a published experience (optional)</option>{data.related.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</Select>}
                  <div className="flex justify-end"><Button type="submit" loading={busy}>Post response</Button></div>
                </form>
              </Card>
            ) : <p className="mt-6 text-sm text-muted"><Link href="/login" className="font-medium text-brand-700">Sign in</Link> to answer.</p>}
          </section>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <p className="flex items-center gap-2 font-medium"><BookOpenText className="size-4 text-legacy-500" />From the Experience Legacy</p>
            <p className="mt-1 text-xs text-muted">Members who faced a similar challenge before.</p>
            {!data.related.length ? <p className="mt-3 text-sm text-faint">No related experiences yet.</p> : (
              <ul className="mt-4 space-y-3">{data.related.map(r => (
                <li key={r.id}><Link href={`/experiences/${r.id}`} className="block rounded-xl border border-line p-3 hover:border-line-strong"><p className="font-display text-[16px] leading-snug">{r.title}</p><p className="mt-1 text-xs text-muted">{data.people[r.authorId]?.name} · {r.likeCount} found it valuable</p></Link></li>
              ))}</ul>
            )}
          </Card>
          <p className="px-1 text-xs leading-relaxed text-faint">Advice from the community is shared in good faith. Check it against your own situation before acting.</p>
        </aside>
      </div>
    </AppShell>
  );
}
