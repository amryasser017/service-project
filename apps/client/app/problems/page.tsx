'use client';
import { useState } from 'react';
import { LifeBuoy, Plus } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { ButtonLink, CardSkeletons, EmptyState, ErrorState, PageHeader, Tabs } from '@/components/ui';
import { Pager, SearchBox } from '@/components/filters';
import { ProblemCard } from '@/components/cards';
import { useApi, useDebounced } from '@/lib/hooks';
import type { Paged, Problem } from '@/lib/types';

export default function Problems() {
  const { session } = useAuth();
  const [view, setView] = useState<'all' | 'open' | 'unanswered' | 'solved' | 'mine' | 'following'>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const query = { q: dq, page, pageSize: 12, status: view === 'open' || view === 'solved' ? view : undefined, sort: view === 'unanswered' ? 'unanswered' : 'active', mine: view === 'mine' || undefined, following: view === 'following' || undefined };
  const { data, loading, error, reload } = useApi<Paged<Problem>>('/problems', query);
  const tabs = [{ value: 'all' as const, label: 'Active' }, { value: 'open' as const, label: 'Open' }, { value: 'unanswered' as const, label: 'Unanswered' }, { value: 'solved' as const, label: 'Solved' }, ...(session ? [{ value: 'mine' as const, label: 'Mine' }, { value: 'following' as const, label: 'Following' }] : [])];
  return (
    <AppShell>
      <PageHeader eyebrow="Community collaboration" title="Solve problems together" description="Publish a real challenge. People with relevant experience answer, share what worked for them, and you mark the solution." actions={session && <ButtonLink href="/problems/new" icon={<Plus className="size-4" />}>Publish a problem</ButtonLink>} />
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="overflow-x-auto"><Tabs value={view} onChange={v => { setView(v); setPage(1); }} items={tabs} /></div>
        <SearchBox value={q} onChange={v => { setQ(v); setPage(1); }} placeholder="Search problems" className="lg:ml-auto lg:w-80" />
      </div>
      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading && !data ? <CardSkeletons n={4} className="!grid-cols-1 lg:!grid-cols-2" /> : !data?.items.length ? (
        <EmptyState icon={<LifeBuoy className="size-5" />} title="Nothing here" description="No problems match this view. Publishing one takes two minutes and experienced members are notified." action={session && <ButtonLink href="/problems/new">Publish a problem</ButtonLink>} />
      ) : (
        <><div className="grid gap-4 lg:grid-cols-2">{data.items.map(p => <ProblemCard key={p.id} p={p} people={data.people} />)}</div><Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} /></>
      )}
    </AppShell>
  );
}
