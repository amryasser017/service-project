'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Activity, AlertTriangle, BookOpenText, Coins, Flag, Folder, Gauge, Plus, Scale, Search, Trash2, Users, Wand2, Eye, EyeOff, CircleCheck, CircleX } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Avatar, Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Skeleton, Stat, Textarea, clsx } from '@/components/ui';
import { useCategories } from '@/components/skill-forms';
import { api } from '@/lib/api';
import { useApi, useDebounced } from '@/lib/hooks';
import { shortDate, timeAgo } from '@/lib/format';
import type { Category, Exchange, People } from '@/lib/types';

type Tab = 'overview' | 'users' | 'reports' | 'content' | 'disputes' | 'ledger' | 'categories';
const TABS: { value: Tab; label: string; icon: typeof Gauge }[] = [
  { value: 'overview', label: 'Overview', icon: Gauge }, { value: 'users', label: 'Users', icon: Users }, { value: 'reports', label: 'Reports', icon: Flag },
  { value: 'content', label: 'Content', icon: BookOpenText }, { value: 'disputes', label: 'Disputes', icon: Scale }, { value: 'ledger', label: 'Credit ledger', icon: Coins }, { value: 'categories', label: 'Skill categories', icon: Folder },
];

function Overview() {
  const { data } = useApi<any>('/admin/overview');
  const health = useApi<{ status: string; services: { service: string; transport: string; status: string; latencyMs: number }[] }>('/health').data;
  if (!data) return <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>;
  const ex = data.exchanges?.byStatus ?? {};
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Members" value={data.accounts?.total ?? '–'} hint={`${data.accounts?.newThisWeek ?? 0} joined this week · ${data.realtime.onlineUsers} online now`} icon={<Users className="size-4" />} />
        <Stat label="Mentors" value={data.profiles?.mentors ?? '–'} hint={`${data.profiles?.skillsOffered ?? 0} skills offered`} />
        <Stat label="Experiences" value={(data.knowledge?.experiences ?? 0) + (data.knowledge?.caseStudies ?? 0)} hint={`${data.knowledge?.caseStudies ?? 0} case studies · ${data.knowledge?.withMedia ?? 0} with media`} icon={<BookOpenText className="size-4" />} />
        <Stat label="Problems solved" value={`${data.knowledge?.solved ?? 0}/${data.knowledge?.problems ?? 0}`} hint={`${data.knowledge?.responses ?? 0} community responses`} />
        <Stat label="Exchanges" value={data.exchanges?.total ?? 0} hint={`${ex.completed ?? 0} completed · ${ex.pending ?? 0} pending · ${ex.disputed ?? 0} disputed`} />
        <Stat label="Credits in circulation" value={data.wallet?.circulating ?? 0} hint={`${data.wallet?.held ?? 0} reserved · ${data.wallet?.transactions ?? 0} ledger entries`} icon={<Coins className="size-4" />} />
        <Stat label="Communities" value={data.community?.groups ?? 0} hint={`${data.community?.memberships ?? 0} memberships · ${data.community?.posts ?? 0} posts`} />
        <Stat label="Open reports" value={data.knowledge?.openReports ?? 0} hint="Waiting for moderation" icon={<Flag className="size-4" />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-medium"><Activity className="size-4 text-brand-500" />Service health <Badge tone={health?.status === 'healthy' ? 'success' : 'danger'} className="ml-2">{health?.status ?? '…'}</Badge></h2>
          <p className="mt-1 text-sm text-muted">Checked by the API Gateway over each service&apos;s own transport.</p>
          <table className="mt-4 w-full text-sm"><thead><tr className="text-left text-xs text-faint"><th className="pb-2 font-medium">Service</th><th className="pb-2 font-medium">Transport</th><th className="pb-2 font-medium">Status</th><th className="pb-2 text-right font-medium">Latency</th></tr></thead>
            <tbody className="divide-y divide-line">{health?.services.map(s => (
              <tr key={s.service}><td className="py-2 font-medium">{s.service}</td><td className="py-2"><span className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-xs uppercase">{s.transport}</span></td><td className="py-2">{s.status === 'up' ? <span className="inline-flex items-center gap-1 text-brand-600"><CircleCheck className="size-4" />up</span> : <span className="inline-flex items-center gap-1 text-danger-500"><CircleX className="size-4" />down</span>}</td><td className="py-2 text-right font-mono text-xs">{s.latencyMs} ms</td></tr>
            ))}</tbody></table>
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-medium"><Wand2 className="size-4 text-legacy-500" />AI budget</h2>
            {data.ai ? <>
              <p className="mt-1 text-sm text-muted">{data.ai.enabled ? `Model ${data.ai.model}` : 'No API key configured: offline suggestions only'}</p>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-ink/5"><div className="h-full rounded-full bg-legacy-400" style={{ width: `${Math.min(100, (data.ai.spentUsd / data.ai.budgetUsd) * 100)}%` }} /></div>
              <p className="mt-2 text-sm"><b className="font-mono">${data.ai.spentUsd.toFixed(4)}</b> of ${data.ai.budgetUsd.toFixed(2)} used · {data.ai.calls} calls</p>
              <ul className="mt-3 space-y-1 text-xs text-muted">{data.ai.byTask.map((t: { task: string; calls: number; costUsd: number }) => <li key={t.task} className="flex justify-between"><span>{t.task.replace('_', ' ')}</span><span className="font-mono">{t.calls} · ${t.costUsd.toFixed(4)}</span></li>)}</ul>
            </> : <p className="mt-2 text-sm text-danger-500">AI service unavailable</p>}
          </Card>
          <Card className="p-6"><h2 className="font-display text-xl font-medium">Generations</h2>
            <ul className="mt-3 space-y-2 text-sm">{Object.entries(data.profiles?.careerStages ?? {}).map(([k, v]) => <li key={k} className="flex items-center gap-3"><span className="w-36 capitalize text-muted">{k.replace('_', ' ')}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-ink/5"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${((v as number) / (data.profiles?.people || 1)) * 100}%` }} /></span><span className="w-6 text-right font-mono text-xs">{v as number}</span></li>)}</ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function UsersTab() {
  const { session } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { data, reload } = useApi<{ items: { id: string; name: string; email: string; role: string; status: string; createdAt: string; lastLoginAt?: string }[]; total: number }>('/admin/users', { search: dq, pageSize: 50 });
  const update = async (id: string, body: object) => { try { await api(`/admin/users/${id}`, { method: 'PATCH', body }); toast('success', 'Account updated'); reload(); } catch (e) { toast('error', (e as Error).message); } };
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line p-4"><Search className="size-4 text-faint" /><input className="flex-1 bg-transparent text-sm outline-none" placeholder="Search name or email" value={q} onChange={e => setQ(e.target.value)} aria-label="Search users" /><span className="text-xs text-faint">{data?.total ?? 0} accounts</span></div>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-paper text-left text-xs text-faint"><tr><th className="px-4 py-2.5 font-medium">Member</th><th className="px-4 py-2.5 font-medium">Role</th><th className="px-4 py-2.5 font-medium">Status</th><th className="px-4 py-2.5 font-medium">Joined</th><th className="px-4 py-2.5 font-medium">Last login</th><th /></tr></thead>
        <tbody className="divide-y divide-line">{data?.items.map(u => (
          <tr key={u.id}><td className="px-4 py-3"><Link href={`/people/${u.id}`} className="flex items-center gap-2.5"><Avatar name={u.name} size={30} /><span><span className="block font-medium">{u.name}</span><span className="text-xs text-muted">{u.email}</span></span></Link></td>
            <td className="px-4 py-3"><Badge tone={u.role === 'admin' ? 'legacy' : 'outline'}>{u.role}</Badge></td>
            <td className="px-4 py-3"><Badge tone={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge></td>
            <td className="px-4 py-3 text-muted">{shortDate(u.createdAt)}</td><td className="px-4 py-3 text-muted">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : '–'}</td>
            <td className="px-4 py-3 text-right">{u.id !== session?.account.id && <div className="flex justify-end gap-1">
              <Button size="sm" variant="ghost" onClick={() => update(u.id, { status: u.status === 'active' ? 'suspended' : 'active' })}>{u.status === 'active' ? 'Suspend' : 'Reactivate'}</Button>
              <Button size="sm" variant="ghost" onClick={() => update(u.id, { role: u.role === 'admin' ? 'user' : 'admin' })}>{u.role === 'admin' ? 'Remove admin' : 'Make admin'}</Button></div>}</td></tr>
        ))}</tbody></table></div>
    </Card>
  );
}

function ReportsTab() {
  const toast = useToast();
  const [status, setStatus] = useState('open');
  const { data, reload } = useApi<{ items: { id: string; reporterId: string; targetType: string; targetId: string; reason: string; details: string; status: string; createdAt: string; resolution?: string }[]; people: People }>('/admin/reports', { status });
  const resolve = async (id: string, st: 'dismissed' | 'actioned', hide?: { type: string; id: string }) => {
    try {
      if (hide) await api(`/admin/content/${hide.type}/${hide.id}`, { method: 'PATCH', body: { status: 'hidden' } });
      await api(`/admin/reports/${id}`, { method: 'PATCH', body: { status: st, resolution: hide ? 'Content hidden' : st === 'dismissed' ? 'No violation found' : 'Handled' } });
      toast('success', 'Report resolved'); reload();
    } catch (e) { toast('error', (e as Error).message); }
  };
  const linkFor = (t: string, id: string) => t === 'experience' ? `/experiences/${id}` : t === 'problem' ? `/problems/${id}` : t === 'user' ? `/people/${id}` : null;
  return (
    <div className="space-y-4">
      <Select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)} className="w-48"><option value="open">Open</option><option value="actioned">Actioned</option><option value="dismissed">Dismissed</option><option value="">All</option></Select>
      {!data?.items.length ? <Card className="p-10 text-center text-sm text-muted">No reports in this view. The community is behaving.</Card> : data.items.map(r => (
        <Card key={r.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-center">
          <div className="flex-1"><div className="flex flex-wrap items-center gap-2"><Badge tone="danger">{r.reason}</Badge><Badge tone="outline">{r.targetType.replace('_', ' ')}</Badge><span className="text-xs text-faint">by {data.people[r.reporterId]?.name ?? 'member'} · {timeAgo(r.createdAt)}</span></div>
            {r.details && <p className="mt-2 text-sm text-ink-soft">{r.details}</p>}
            {linkFor(r.targetType, r.targetId) ? <Link href={linkFor(r.targetType, r.targetId)!} target="_blank" className="mt-1 inline-block text-sm text-brand-700 hover:underline">Open reported content</Link> : <p className="mt-1 font-mono text-xs text-faint">{r.targetId}</p>}
            {r.resolution && <p className="mt-1 text-xs text-muted">Resolution: {r.resolution}</p>}</div>
          {r.status === 'open' && <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => resolve(r.id, 'dismissed')}>Dismiss</Button>{r.targetType !== 'user' && <Button size="sm" variant="danger" onClick={() => resolve(r.id, 'actioned', { type: r.targetType, id: r.targetId })}>Hide content</Button>}</div>}
        </Card>
      ))}
    </div>
  );
}

function ContentTab() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const { data, reload } = useApi<{ experiences: { id: string; title: string; authorId: string; status: string; createdAt: string; kind: string; likeCount: number }[]; problems: { id: string; title: string; authorId: string; visibility: string; status: string; createdAt: string; responseCount: number }[]; people: People }>('/admin/content', { q: dq });
  const toggle = async (type: string, id: string, hidden: boolean) => { try { await api(`/admin/content/${type}/${id}`, { method: 'PATCH', body: { status: hidden ? 'published' : 'hidden' } }); toast('success', hidden ? 'Restored' : 'Hidden'); reload(); } catch (e) { toast('error', (e as Error).message); } };
  const Row = ({ type, id, title, author, hidden, meta, href }: { type: string; id: string; title: string; author: string; hidden: boolean; meta: string; href: string }) => (
    <li className="flex items-center gap-4 px-5 py-3"><div className="min-w-0 flex-1"><Link href={href} className={clsx('block truncate font-medium hover:text-brand-700', hidden && 'text-faint line-through')}>{title}</Link><p className="text-xs text-muted">{author} · {meta}</p></div>
      <Button size="sm" variant="ghost" icon={hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />} onClick={() => toggle(type, id, hidden)}>{hidden ? 'Restore' : 'Hide'}</Button></li>
  );
  return (
    <div className="space-y-4">
      <Input placeholder="Search titles" value={q} onChange={e => setQ(e.target.value)} className="max-w-md" aria-label="Search content" />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="overflow-hidden"><h2 className="border-b border-line px-5 py-3 font-medium">Experiences</h2><ul className="divide-y divide-line">{data?.experiences.map(e => <Row key={e.id} type="experience" id={e.id} title={e.title} author={data.people[e.authorId]?.name ?? ''} hidden={e.status === 'hidden'} meta={`${e.kind.replace('_', ' ')} · ${e.likeCount} likes`} href={`/experiences/${e.id}`} />)}</ul></Card>
        <Card className="overflow-hidden"><h2 className="border-b border-line px-5 py-3 font-medium">Problems</h2><ul className="divide-y divide-line">{data?.problems.map(p => <Row key={p.id} type="problem" id={p.id} title={p.title} author={data.people[p.authorId]?.name ?? ''} hidden={p.visibility === 'hidden'} meta={`${p.status} · ${p.responseCount} responses`} href={`/problems/${p.id}`} />)}</ul></Card>
      </div>
    </div>
  );
}

function DisputesTab() {
  const toast = useToast();
  const [status, setStatus] = useState('disputed');
  const { data, reload } = useApi<{ items: Exchange[]; people: People }>('/admin/exchanges', { status });
  const [resolving, setResolving] = useState<Exchange | null>(null);
  const [outcome, setOutcome] = useState('refund_learner');
  const [note, setNote] = useState('');
  return (
    <div className="space-y-4">
      <Select aria-label="Status" value={status} onChange={e => setStatus(e.target.value)} className="w-56"><option value="disputed">Disputed</option><option value="resolved">Resolved</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="completed">Completed</option><option value="">All exchanges</option></Select>
      {!data?.items.length ? <Card className="p-10 text-center text-sm text-muted">Nothing to review.</Card> : data.items.map(e => (
        <Card key={e.id} className="p-5">
          <div className="flex flex-wrap items-center gap-2"><Badge tone={e.status === 'disputed' ? 'danger' : 'outline'}>{e.status}</Badge><span className="font-medium">{e.skill.name}</span><span className="text-sm text-muted">· {data.people[e.providerId]?.name} teaching {data.people[e.requesterId]?.name} · {e.type === 'credit' ? `${e.credits} credits held` : 'direct swap'}</span></div>
          {e.dispute && <p className="mt-2 rounded-lg bg-danger-50 px-3 py-2 text-sm"><b>{data.people[e.dispute.byId]?.name}:</b> {e.dispute.reason}</p>}
          {e.dispute?.outcome && <p className="mt-2 text-sm text-muted">Decision: {e.dispute.outcome.replace('_', ' ')} · {e.dispute.note}</p>}
          {e.status === 'disputed' && <div className="mt-3"><Button size="sm" onClick={() => setResolving(e)} icon={<Scale className="size-4" />}>Resolve dispute</Button></div>}
        </Card>
      ))}
      <Modal open={!!resolving} onClose={() => setResolving(null)} title="Resolve dispute" description="Your decision settles the reserved credits and is recorded in the ledger.">
        <div className="space-y-4">
          <Field label="Outcome" htmlFor="oc"><Select id="oc" value={outcome} onChange={e => setOutcome(e.target.value)}><option value="refund_learner">Refund the learner</option><option value="pay_teacher">Pay the teacher</option></Select></Field>
          <Field label="Note to both members" htmlFor="on"><Textarea id="on" required value={note} onChange={e => setNote(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setResolving(null)}>Cancel</Button><Button disabled={note.length < 5} onClick={async () => { try { await api(`/admin/exchanges/${resolving!.id}/resolve`, { body: { outcome, note } }); toast('success', 'Dispute resolved'); setResolving(null); setNote(''); reload(); } catch (e) { toast('error', (e as Error).message); } }}>Confirm decision</Button></div>
        </div>
      </Modal>
    </div>
  );
}

function LedgerTab() {
  const toast = useToast();
  const [type, setType] = useState('');
  const { data, reload } = useApi<{ items: { id: string; userId: string; type: string; amount: number; balanceAfter: number; description: string; createdAt: string }[]; total: number; people: People }>('/admin/ledger', { type, pageSize: 60 });
  const [adj, setAdj] = useState({ userId: '', amount: 1, reason: '' });
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3"><Select aria-label="Type" value={type} onChange={e => setType(e.target.value)} className="w-56"><option value="">All entries</option>{['welcome', 'hold', 'refund', 'earn', 'settled', 'contribution', 'admin_adjustment'].map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</Select><Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => setOpen(true)}>Manual adjustment</Button></div>
      <Card className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-paper text-left text-xs text-faint"><tr><th className="px-4 py-2.5 font-medium">When</th><th className="px-4 py-2.5 font-medium">Member</th><th className="px-4 py-2.5 font-medium">Type</th><th className="px-4 py-2.5 font-medium">Description</th><th className="px-4 py-2.5 text-right font-medium">Amount</th><th className="px-4 py-2.5 text-right font-medium">Balance</th></tr></thead>
        <tbody className="divide-y divide-line">{data?.items.map(t => <tr key={t.id}><td className="whitespace-nowrap px-4 py-2.5 text-muted">{timeAgo(t.createdAt)}</td><td className="px-4 py-2.5">{data.people[t.userId]?.name ?? t.userId}</td><td className="px-4 py-2.5"><span className="rounded bg-ink/5 px-1.5 py-0.5 font-mono text-xs">{t.type}</span></td><td className="max-w-md truncate px-4 py-2.5 text-ink-soft">{t.description}</td><td className={`px-4 py-2.5 text-right font-mono ${t.amount > 0 ? 'text-brand-600' : ''}`}>{t.amount > 0 ? '+' : ''}{t.amount}</td><td className="px-4 py-2.5 text-right font-mono text-muted">{t.balanceAfter}</td></tr>)}</tbody></table></Card>
      <Modal open={open} onClose={() => setOpen(false)} title="Manual credit adjustment" description="Use only to correct mistakes. Every adjustment is recorded with your name and reason.">
        <div className="space-y-4">
          <Field label="Member ID" htmlFor="au" hint="Copy it from the member's profile URL"><Input id="au" value={adj.userId} onChange={e => setAdj({ ...adj, userId: e.target.value.trim() })} placeholder="usr_…" /></Field>
          <Field label="Amount (negative to deduct)" htmlFor="aa"><Input id="aa" type="number" min={-50} max={50} value={adj.amount} onChange={e => setAdj({ ...adj, amount: +e.target.value })} /></Field>
          <Field label="Reason" htmlFor="ar"><Input id="ar" value={adj.reason} onChange={e => setAdj({ ...adj, reason: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button disabled={!adj.userId || !adj.amount || adj.reason.length < 5} onClick={async () => { try { await api('/admin/wallet/adjust', { body: adj }); toast('success', 'Adjustment recorded'); setOpen(false); reload(); } catch (e) { toast('error', (e as Error).message); } }}>Apply</Button></div>
        </div>
      </Modal>
    </div>
  );
}

function CategoriesTab() {
  const toast = useToast();
  const { data, reload } = useApi<Category[]>('/skills/categories');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="divide-y divide-line">{data?.map(c => (
        <div key={c.id} className="flex items-center gap-4 px-5 py-3"><div className="flex-1"><p className="font-medium">{c.name}</p><p className="text-xs text-muted">{c.description}</p></div><span className="text-xs text-faint">{c.skillCount} skills</span>
          <Button size="sm" variant="ghost" aria-label={`Delete ${c.name}`} icon={<Trash2 className="size-4" />} onClick={async () => { if (!confirm(`Delete category "${c.name}"? Existing skills keep their category name.`)) return; try { await api(`/admin/categories/${c.id}`, { method: 'DELETE' }); reload(); } catch (e) { toast('error', (e as Error).message); } }} /></div>
      ))}</Card>
      <Card className="space-y-4 self-start p-5"><h2 className="font-medium">New category</h2>
        <Field label="Name" htmlFor="cn"><Input id="cn" value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Description" htmlFor="cd" optional><Input id="cd" value={description} onChange={e => setDescription(e.target.value)} /></Field>
        <Button className="w-full" disabled={name.length < 2} onClick={async () => { try { await api('/admin/categories', { body: { name, description } }); setName(''); setDescription(''); toast('success', 'Category added'); reload(); } catch (e) { toast('error', (e as Error).message); } }}>Add category</Button></Card>
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState<Tab>('overview');
  useCategories();
  return (
    <AppShell requireAdmin>
      <PageHeader eyebrow="Administration" title="Platform console" description="Moderation, disputes, credit monitoring and platform health. Visible to administrators only." />
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1" role="tablist">
        {TABS.map(t => <button key={t.value} role="tab" aria-selected={tab === t.value} onClick={() => setTab(t.value)} className={clsx('inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium', tab === t.value ? 'bg-ink text-white' : 'text-muted hover:text-ink')}><t.icon className="size-4" />{t.label}</button>)}
      </div>
      {tab === 'overview' && <Overview />}{tab === 'users' && <UsersTab />}{tab === 'reports' && <ReportsTab />}{tab === 'content' && <ContentTab />}
      {tab === 'disputes' && <DisputesTab />}{tab === 'ledger' && <LedgerTab />}{tab === 'categories' && <CategoriesTab />}
    </AppShell>
  );
}
