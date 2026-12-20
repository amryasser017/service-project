'use client';
import { Suspense, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Globe2, MapPin, Sparkles, Clock } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { Badge, Button, CardSkeletons, EmptyState, ErrorState, PageHeader, Select, Tabs, Avatar } from '@/components/ui';
import { Chips, Pager, SearchBox } from '@/components/filters';
import { RequestExchangeModal, useCategories } from '@/components/skill-forms';
import { useApi, useDebounced } from '@/lib/hooks';
import { FORMAT_LABEL, LEVEL_LABEL, STAGE_LABEL } from '@/lib/format';
import type { OfferedSkill, Person, WantedSkill } from '@/lib/types';

type Row = { skill: OfferedSkill & WantedSkill; person: Person };

function Explore() {
  const params = useSearchParams();
  const router = useRouter();
  const { session } = useAuth();
  const cats = useCategories();
  const [kind, setKind] = useState<'offered' | 'wanted'>('offered');
  const [q, setQ] = useState(params.get('q') ?? '');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [format, setFormat] = useState('');
  const [page, setPage] = useState(1);
  const [req, setReq] = useState<Row | null>(null);
  const dq = useDebounced(q);
  const { data, loading, error, reload } = useApi<{ items: Row[]; total: number; page: number; pageSize: number }>('/skills', { kind, q: dq, category, level, format, page, pageSize: 12 });

  return (
    <>
      <PageHeader eyebrow="Skill exchange" title="Explore skills" description="Find someone who teaches what you want to learn, or someone who wants to learn what you know." actions={<Tabs value={kind} onChange={v => { setKind(v); setPage(1); }} items={[{ value: 'offered', label: 'People teaching' }, { value: 'wanted', label: 'People learning' }]} />} />
      <div className="mb-6 space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
          <SearchBox value={q} onChange={v => { setQ(v); setPage(1); }} placeholder="Search skills: Python, lean, public speaking…" />
          <Select aria-label="Level" value={level} onChange={e => { setLevel(e.target.value); setPage(1); }}><option value="">Any level</option>{Object.entries(LEVEL_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <Select aria-label="Format" value={format} onChange={e => { setFormat(e.target.value); setPage(1); }}><option value="">Any format</option>{Object.entries(FORMAT_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        </div>
        <Chips value={category} onChange={v => { setCategory(v); setPage(1); }} options={cats.filter(c => c.skillCount || category === c.name).map(c => ({ value: c.name, label: c.name, count: c.skillCount }))} allLabel="All categories" />
      </div>

      {error ? <ErrorState message={error.message} onRetry={reload} /> : loading && !data ? <CardSkeletons /> : !data?.items.length ? (
        <EmptyState icon={<Sparkles className="size-5" />} title="No skills match yet" description={kind === 'offered' ? 'Nobody teaches this yet. Add it to your learning goals and we will match you as soon as someone does.' : 'Nobody is looking for this right now.'} action={<Button variant="secondary" onClick={() => router.push('/profile')}>Update my skills</Button>} />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">{data.total} {data.total === 1 ? 'result' : 'results'}</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.items.map(({ skill, person }) => (
              <article key={skill.id} data-testid="skill-card" className="card card-hover flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><p className="text-xs text-muted">{skill.category}</p><h3 className="mt-1 font-display text-xl font-medium leading-snug">{skill.name}</h3></div>
                  <Badge tone={kind === 'offered' ? 'brand' : 'legacy'}>{LEVEL_LABEL[kind === 'offered' ? skill.level : skill.currentLevel]}</Badge>
                </div>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{(kind === 'offered' ? skill.description : skill.objective) || 'No description yet.'}</p>
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-faint">
                  <span className="inline-flex items-center gap-1"><Globe2 className="size-3.5" />{FORMAT_LABEL[skill.format]} · {skill.language}</span>
                  {skill.availability && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{skill.availability}</span>}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                  <Link href={`/people/${person.userId}`} className="flex min-w-0 items-center gap-2.5 hover:opacity-80">
                    <Avatar name={person.name} hue={person.avatarHue} size={32} />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{person.name}</span><span className="block truncate text-xs text-muted">{STAGE_LABEL[person.careerStage]}{person.location ? ` · ${person.location}` : ''}</span></span>
                  </Link>
                  {kind === 'offered' && session && <Button size="sm" onClick={() => setReq({ skill, person })}>Request</Button>}
                  {kind === 'offered' && !session && <Link href="/register" className="text-sm font-medium text-brand-700">Join to learn</Link>}
                </div>
              </article>
            ))}
          </div>
          <Pager page={data.page} total={data.total} pageSize={data.pageSize} onPage={setPage} />
        </>
      )}
      {req && <RequestExchangeModal open onClose={() => setReq(null)} person={req.person} skill={req.skill} onDone={id => router.push(`/exchanges/${id}`)} />}
    </>
  );
}

export default function SkillsPage() { return <AppShell><Suspense><Explore /></Suspense></AppShell>; }
