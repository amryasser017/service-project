'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Plus, UsersRound, MessageSquare } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Badge, Button, CardSkeletons, EmptyState, Field, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui';
import { SearchBox } from '@/components/filters';
import { useCategories } from '@/components/skill-forms';
import { GROUP_COLORS, groupColor } from '@/components/group-style';
import { api } from '@/lib/api';
import { useApi, useDebounced } from '@/lib/hooks';
import { timeAgo } from '@/lib/format';
import type { Group } from '@/lib/types';

export default function Communities() {
  const { session } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const cats = useCategories();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('popular');
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', tagline: '', description: '', category: '', color: 'teal', guidelines: '' });
  const [busy, setBusy] = useState(false);
  const dq = useDebounced(q);
  const { data, loading } = useApi<{ items: Group[] }>('/communities', { q: dq, sort });

  async function create(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    try { const g = await api<Group>('/communities', { body: f }); toast('success', 'Community created'); router.push(`/communities/${g.slug}`); }
    catch (err) { toast('error', (err as Error).message); setBusy(false); }
  }

  return (
    <AppShell>
      <PageHeader eyebrow="Learning communities" title="Learn together" description="Groups built around shared interests: discussions, shared resources, group sessions and small projects." actions={session && <Button icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Create a community</Button>} />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row"><SearchBox value={q} onChange={setQ} placeholder="Search communities" className="sm:w-96" /><Select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)} className="sm:w-48"><option value="popular">Most members</option><option value="active">Recently active</option><option value="new">Newest</option></Select></div>
      {loading && !data ? <CardSkeletons /> : !data?.items.length ? <EmptyState icon={<UsersRound className="size-5" />} title="No communities found" description="Start one around a topic you care about." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map(g => { const c = groupColor(g.color); return (
            <Link key={g.id} href={`/communities/${g.slug}`} className="card card-hover overflow-hidden">
              <div className="relative h-24 px-5 pt-5" style={{ background: c.bg }}>
                <svg viewBox="0 0 200 60" className="absolute bottom-0 right-0 h-full opacity-30" aria-hidden><path d="M60 60a70 70 0 0 1 140 0" fill="none" stroke={c.fg} strokeWidth="10" /><path d="M100 60a32 32 0 0 1 64 0" fill="none" stroke={c.fg} strokeWidth="10" /></svg>
                <span className="relative inline-flex size-12 items-center justify-center rounded-xl font-display text-xl font-semibold" style={{ background: c.fg, color: c.bg }}>{g.name.split(' ').slice(0, 2).map(w => w[0]).join('')}</span>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2"><h2 className="font-display text-xl font-medium leading-snug">{g.name}</h2>{g.myRole && <Badge tone="brand">{g.myRole === 'owner' ? 'Owner' : 'Joined'}</Badge>}</div>
                <p className="mt-1 text-sm text-muted">{g.tagline}</p>
                <div className="mt-4 flex items-center gap-4 text-xs text-faint"><span className="inline-flex items-center gap-1"><UsersRound className="size-3.5" />{g.memberCount} members</span><span className="inline-flex items-center gap-1"><MessageSquare className="size-3.5" />{g.postCount} posts</span><span>active {timeAgo(g.lastActivityAt)}</span></div>
              </div>
            </Link>
          ); })}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} wide title="Create a community" description="You will be the owner. You can invite people by sharing the link.">
        <form onSubmit={create} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Name" htmlFor="gn"><Input id="gn" required minLength={4} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Python Learning Community" /></Field>
            <Field label="Category" htmlFor="gc"><Select id="gc" required value={f.category} onChange={e => setF({ ...f, category: e.target.value })}><option value="">Choose</option>{cats.map(c => <option key={c.id}>{c.name}</option>)}</Select></Field></div>
          <Field label="Tagline" htmlFor="gt"><Input id="gt" required minLength={8} value={f.tagline} onChange={e => setF({ ...f, tagline: e.target.value })} /></Field>
          <Field label="Description" htmlFor="gd"><Textarea id="gd" required minLength={30} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
          <Field label="Guidelines" htmlFor="gg" optional><Textarea id="gg" className="min-h-20" value={f.guidelines} onChange={e => setF({ ...f, guidelines: e.target.value })} placeholder="Be kind, share sources…" /></Field>
          <div><p className="mb-2 text-[13px] font-medium">Colour</p><div className="flex gap-2">{Object.entries(GROUP_COLORS).map(([k, c]) => <button type="button" key={k} aria-label={k} aria-pressed={f.color === k} onClick={() => setF({ ...f, color: k })} className={`size-8 rounded-full ring-offset-2 ${f.color === k ? 'ring-2 ring-ink' : ''}`} style={{ background: c.bg }} />)}</div></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" loading={busy}>Create</Button></div>
        </form>
      </Modal>
    </AppShell>
  );
}
