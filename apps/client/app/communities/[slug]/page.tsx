'use client';
import Link from 'next/link';
import { use, useState, type FormEvent } from 'react';
import { CalendarDays, ExternalLink, FolderKanban, Link2, MessageSquare, UsersRound, LogOut, Check } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Avatar, Badge, Button, Card, ErrorState, Field, Input, Skeleton, Tabs, Textarea } from '@/components/ui';
import { ReportButton } from '@/components/report';
import { groupColor } from '@/components/group-style';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { dateTime, timeAgo } from '@/lib/format';
import type { Group, People, Post } from '@/lib/types';

const KINDS = { discussion: { label: 'Discussion', icon: MessageSquare }, resource: { label: 'Resource', icon: Link2 }, session: { label: 'Group session', icon: CalendarDays }, project: { label: 'Project', icon: FolderKanban } } as const;

export default function Community({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { session } = useAuth();
  const toast = useToast();
  const [kind, setKind] = useState<'' | Post['kind']>('');
  const { data, loading, error, reload } = useApi<{ group: Group; posts: Post[]; people: People }>(`/communities/${slug}`, { kind });
  const [draft, setDraft] = useState({ kind: 'discussion' as Post['kind'], title: '', body: '', link: '', eventAt: '' });
  const [composer, setComposer] = useState(false);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (error) return <AppShell><ErrorState message={error.message} onRetry={reload} /></AppShell>;
  if (loading && !data) return <AppShell><Skeleton className="h-56" /></AppShell>;
  if (!data) return null;
  const g = data.group;
  const c = groupColor(g.color);
  const member = !!g.myRole;

  const act = async (fn: () => Promise<unknown>, ok?: string) => { try { await fn(); if (ok) toast('success', ok); await reload(); } catch (e) { toast('error', (e as Error).message); } };
  async function post(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    await act(() => api(`/communities/${g.id}/posts`, { body: { kind: draft.kind, title: draft.title, body: draft.body, link: draft.link || undefined, eventAt: draft.eventAt ? new Date(draft.eventAt).toISOString() : undefined } }), 'Posted');
    setDraft({ kind: 'discussion', title: '', body: '', link: '', eventAt: '' }); setComposer(false); setBusy(false);
  }

  return (
    <AppShell>
      <div className="relative overflow-hidden rounded-3xl px-6 py-10 text-white sm:px-10" style={{ background: c.bg }}>
        <svg viewBox="0 0 400 200" className="absolute -bottom-4 right-0 h-[120%] opacity-25" aria-hidden><path d="M60 200a140 140 0 0 1 280 0" fill="none" stroke={c.fg} strokeWidth="18" /><path d="M140 200a60 60 0 0 1 120 0" fill="none" stroke={c.fg} strokeWidth="18" /></svg>
        <div className="relative max-w-2xl">
          <p className="eyebrow" style={{ color: c.fg }}>{g.category}</p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">{g.name}</h1>
          <p className="mt-3 text-lg text-white/80">{g.tagline}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {session && !member && <Button variant="legacy" onClick={() => act(() => api(`/communities/${g.id}/join`, { method: 'POST' }), `Welcome to ${g.name}`)}>Join community</Button>}
            {member && <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-sm"><Check className="size-4" />{g.myRole === 'owner' ? 'You own this community' : 'Member'}</span>}
            {member && g.myRole !== 'owner' && <button onClick={() => act(() => api(`/communities/${g.id}/leave`, { method: 'POST' }), 'You left the community')} className="inline-flex items-center gap-1 text-sm text-white/70 hover:text-white"><LogOut className="size-4" />Leave</button>}
            <span className="inline-flex items-center gap-1.5 text-sm text-white/75"><UsersRound className="size-4" />{g.memberCount} members</span>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs value={kind} onChange={setKind} items={[{ value: '', label: 'All' }, ...Object.entries(KINDS).map(([v, k]) => ({ value: v as Post['kind'], label: k.label }))]} />
            {member && !composer && <Button size="sm" onClick={() => setComposer(true)}>New post</Button>}
          </div>
          {composer && (
            <Card className="p-5">
              <form onSubmit={post} className="space-y-4">
                <div className="flex flex-wrap gap-2">{Object.entries(KINDS).map(([v, k]) => <button type="button" key={v} aria-pressed={draft.kind === v} onClick={() => setDraft({ ...draft, kind: v as Post['kind'] })} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${draft.kind === v ? 'border-brand-600 bg-brand-50 font-medium text-brand-800' : 'border-line-strong text-ink-soft'}`}><k.icon className="size-3.5" />{k.label}</button>)}</div>
                <Field label="Title" htmlFor="pt"><Input id="pt" required minLength={5} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></Field>
                <Field label="Details" htmlFor="pb"><Textarea id="pb" required minLength={10} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} /></Field>
                {draft.kind === 'resource' && <Field label="Link" htmlFor="pl"><Input id="pl" type="url" required value={draft.link} onChange={e => setDraft({ ...draft, link: e.target.value })} placeholder="https://" /></Field>}
                {draft.kind === 'session' && <Field label="When" htmlFor="pe"><Input id="pe" type="datetime-local" required value={draft.eventAt} onChange={e => setDraft({ ...draft, eventAt: e.target.value })} /></Field>}
                <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setComposer(false)}>Cancel</Button><Button type="submit" loading={busy}>Publish</Button></div>
              </form>
            </Card>
          )}
          {!data.posts.length && <p className="rounded-2xl border border-dashed border-line-strong p-10 text-center text-sm text-muted">No posts yet. {member ? 'Start the first discussion.' : 'Join to start the first discussion.'}</p>}
          {data.posts.map(p => { const K = KINDS[p.kind]; const author = data.people[p.authorId]; return (
            <Card key={p.id} as="article" className="p-5">
              <div className="flex items-center gap-2 text-xs text-muted"><Badge tone={p.kind === 'session' ? 'legacy' : 'neutral'} icon={<K.icon className="size-3" />}>{K.label}</Badge><Link href={`/people/${p.authorId}`} className="font-medium text-ink-soft hover:text-ink">{author?.name}</Link><span>· {timeAgo(p.createdAt)}</span><span className="ml-auto"><ReportButton targetType="community_post" targetId={p.id} compact /></span></div>
              <h2 className="mt-3 font-display text-xl font-medium">{p.title}</h2>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{p.body}</p>
              {p.link && <a href={p.link} target="_blank" rel="noreferrer noopener" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"><ExternalLink className="size-4" />{new URL(p.link).hostname}</a>}
              {p.kind === 'session' && p.eventAt && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-legacy-50 px-4 py-3">
                  <CalendarDays className="size-5 text-legacy-600" /><div className="flex-1"><p className="text-sm font-medium">{dateTime(p.eventAt)}</p><p className="text-xs text-muted">{p.attendees.length} attending</p></div>
                  {member && <Button size="sm" variant={p.attending ? 'secondary' : 'primary'} onClick={() => act(() => api(`/communities/posts/${p.id}/rsvp`, { method: 'POST' }))}>{p.attending ? 'Attending ✓' : 'Attend'}</Button>}
                </div>
              )}
              {!!p.replies.length && (
                <ul className="mt-4 space-y-3 border-t border-line pt-4">{p.replies.map(r => (
                  <li key={r.id} className="flex gap-2.5"><Avatar name={data.people[r.authorId]?.name ?? '?'} hue={data.people[r.authorId]?.avatarHue} size={28} /><div className="text-sm"><span className="font-medium">{data.people[r.authorId]?.name}</span> <span className="text-xs text-faint">{timeAgo(r.createdAt)}</span><p className="text-ink-soft">{r.body}</p></div></li>
                ))}</ul>
              )}
              {member && (
                <form className="mt-4 flex gap-2" onSubmit={async e => { e.preventDefault(); await act(() => api(`/communities/posts/${p.id}/replies`, { body: { body: replies[p.id] } })); setReplies(r => ({ ...r, [p.id]: '' })); }}>
                  <Input aria-label="Reply" className="h-10 text-sm" placeholder="Write a reply" value={replies[p.id] ?? ''} onChange={e => setReplies(r => ({ ...r, [p.id]: e.target.value }))} required />
                  <Button type="submit" size="sm" variant="secondary" className="h-10">Reply</Button>
                </form>
              )}
            </Card>
          ); })}
        </div>
        <aside className="space-y-4">
          <Card className="p-5"><h2 className="font-medium">About</h2><p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{g.description}</p>{g.guidelines && <><h3 className="mt-4 text-sm font-medium">Guidelines</h3><p className="mt-1 whitespace-pre-line text-sm text-muted">{g.guidelines}</p></>}</Card>
          <Card className="p-5"><h2 className="font-medium">Members</h2>
            <div className="mt-3 flex flex-wrap gap-2">{(g.memberIds ?? []).slice(0, 24).map(id => <Link key={id} href={`/people/${id}`} title={data.people[id]?.name}><Avatar name={data.people[id]?.name ?? '?'} hue={data.people[id]?.avatarHue} size={34} /></Link>)}</div>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}
