'use client';
import { useState } from 'react';
import { BookOpenText, Plus } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { ButtonLink, CardSkeletons, EmptyState, ErrorState, PageHeader, Select, Tabs } from '@/components/ui';
import { Chips, Pager, SearchBox } from '@/components/filters';
import { ExperienceCard } from '@/components/cards';
import { useApi, useDebounced } from '@/lib/hooks';
import type { Experience, Paged } from '@/lib/types';

type Facets = { fields: { value: string; count: number }[]; categories: { value: string; count: number }[]; industries: { value: string; count: number }[]; tags: { value: string; count: number }[] };

export default function Experiences() {
  const { session } = useAuth();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'' | 'experience' | 'case_study'>('');
  const [field, setField] = useState('');
  const [tag, setTag] = useState('');
  const [sort, setSort] = useState('recent');
  const [media, setMedia] = useState(false);
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const facets = useApi<Facets>('/experiences/facets').data;
  const { data, loading, error, reload } = useApi<Paged<Experience>>('/experiences', { q: dq, kind, field, tag, sort, media: media || undefined, page, pageSize: 12 });
  const reset = () => setPage(1);

  return (
    <AppShell>
      <PageHeader eyebrow="Experience Legacy" title="Your knowledge should never be lost" description="Real situations, real decisions and the lessons people learned along the way. Written and recorded by members from every generation."
        actions={session && <ButtonLink href="/experiences/new" icon={<Plus className="size-4" />}>Share an experience</ButtonLink>} />
      <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start" aria-label="Filters">
          <div>
            <p className="eyebrow mb-3 !text-faint">Professional field</p>
            <ul className="space-y-1 text-sm">
              {[{ value: '', count: undefined as number | undefined }, ...(facets?.fields ?? [])].map(f => (
                <li key={f.value || 'all'}><button onClick={() => { setField(f.value); reset(); }} className={`flex w-full justify-between rounded-lg px-2.5 py-1.5 text-left ${field === f.value ? 'bg-brand-50 font-medium text-brand-800' : 'text-ink-soft hover:bg-ink/[0.04]'}`}><span>{f.value || 'All fields'}</span>{f.count !== undefined && <span className="text-faint">{f.count}</span>}</button></li>
              ))}
            </ul>
          </div>
          {!!facets?.tags.length && (
            <div>
              <p className="eyebrow mb-3 !text-faint">Popular tags</p>
              <div className="flex flex-wrap gap-1.5">{facets.tags.slice(0, 14).map(t => <button key={t.value} onClick={() => { setTag(tag === t.value ? '' : t.value); reset(); }} className={`rounded-md px-2 py-1 text-xs ${tag === t.value ? 'bg-legacy-300 text-ink' : 'bg-ink/5 text-ink-soft hover:bg-ink/10'}`}>#{t.value}</button>)}</div>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-ink-soft"><input type="checkbox" checked={media} onChange={e => { setMedia(e.target.checked); reset(); }} className="size-4 accent-brand-600" />With video, audio or documents</label>
        </aside>
        <div>
          <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
            <SearchBox value={q} onChange={v => { setQ(v); reset(); }} placeholder="Search experiences, challenges, industries…" className="flex-1" />
            <Tabs value={kind} onChange={v => { setKind(v); reset(); }} items={[{ value: '', label: 'All' }, { value: 'experience', label: 'Experiences' }, { value: 'case_study', label: 'Case studies' }]} />
            <Select aria-label="Sort" value={sort} onChange={e => { setSort(e.target.value); reset(); }} className="md:w-44"><option value="recent">Most recent</option><option value="popular">Most valued</option><option value="discussed">Most discussed</option></Select>
          </div>
          {tag && <div className="mb-4"><Chips value={tag} onChange={() => setTag('')} options={[{ value: tag, label: `#${tag}` }]} allLabel="Clear tag" /></div>}
          {error ? <ErrorState message={error.message} onRetry={reload} /> : loading && !data ? <CardSkeletons /> : !data?.items.length ? (
            <EmptyState icon={<BookOpenText className="size-5" />} title="No experiences here yet" description="Be the first to share what you learned. A short story with one lesson is already valuable." action={session && <ButtonLink href="/experiences/new">Share an experience</ButtonLink>} />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{data.items.map(e => <ExperienceCard key={e.id} e={e} people={data.people} />)}</div>
              <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} />
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
