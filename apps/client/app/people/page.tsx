'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Contact, MapPin } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { Avatar, Badge, CardSkeletons, EmptyState, PageHeader } from '@/components/ui';
import { Chips, Pager, SearchBox } from '@/components/filters';
import { useApi, useDebounced } from '@/lib/hooks';
import { STAGE_LABEL } from '@/lib/format';
import type { Person, Stage } from '@/lib/types';

type Row = Person & { skillsOffered: string[]; skillsWanted: string[] };

export default function People() {
  const [q, setQ] = useState('');
  const [stage, setStage] = useState<Stage | ''>('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  const { data, loading } = useApi<{ items: Row[]; total: number; page: number; pageSize: number }>('/people', { q: dq, careerStage: stage, page, pageSize: 18 });
  return (
    <AppShell>
      <PageHeader eyebrow="Community" title="People" description="Students, professionals and retired experts. Everyone here has something to teach." />
      <div className="mb-6 space-y-4">
        <SearchBox value={q} onChange={v => { setQ(v); setPage(1); }} placeholder="Search by name, field or skill" className="max-w-xl" />
        <Chips value={stage} onChange={v => { setStage(v); setPage(1); }} options={(Object.keys(STAGE_LABEL) as Stage[]).map(s => ({ value: s, label: STAGE_LABEL[s] }))} allLabel="Every generation" />
      </div>
      {loading && !data ? <CardSkeletons /> : !data?.items.length ? <EmptyState icon={<Contact className="size-5" />} title="Nobody found" description="Try another search or remove a filter." /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map(p => (
              <Link key={p.userId} href={`/people/${p.userId}`} className="card card-hover flex flex-col p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} hue={p.avatarHue} size={48} />
                  <div className="min-w-0"><p className="truncate font-medium">{p.name}</p><p className="truncate text-sm text-muted">{p.headline || STAGE_LABEL[p.careerStage]}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5"><Badge tone="outline">{STAGE_LABEL[p.careerStage]}</Badge>{p.mentor && <Badge tone="legacy">Mentor</Badge>}{p.location && <Badge icon={<MapPin className="size-3" />}>{p.location}</Badge>}</div>
                {!!p.skillsOffered.length && <p className="mt-4 text-sm"><span className="text-faint">Teaches </span>{p.skillsOffered.join(', ')}</p>}
                {!!p.skillsWanted.length && <p className="mt-1 text-sm"><span className="text-faint">Learning </span>{p.skillsWanted.join(', ')}</p>}
              </Link>
            ))}
          </div>
          <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} />
        </>
      )}
    </AppShell>
  );
}
