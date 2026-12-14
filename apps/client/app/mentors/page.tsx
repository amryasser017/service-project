'use client';
import Link from 'next/link';
import { useState } from 'react';
import { GraduationCap, Repeat, Star } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { Avatar, Badge, Button, CardSkeletons, EmptyState, PageHeader, Stars } from '@/components/ui';
import { Chips, SearchBox } from '@/components/filters';
import { MentorshipRequestModal } from '@/components/mentorship-modal';
import { useApi, useDebounced } from '@/lib/hooks';
import { FORMAT_LABEL, STAGE_LABEL } from '@/lib/format';
import type { MentorProfile, Person } from '@/lib/types';

type Mentor = Person & { mentorProfile: MentorProfile; fields: string[]; bio: string };

export default function Mentors() {
  const { session } = useAuth();
  const [q, setQ] = useState('');
  const [direction, setDirection] = useState<'traditional' | 'reverse' | ''>('');
  const [req, setReq] = useState<Mentor | null>(null);
  const dq = useDebounced(q);
  const { data, loading } = useApi<{ items: Mentor[]; total: number }>('/mentors', { q: dq, direction, pageSize: 30 });
  return (
    <AppShell>
      <PageHeader eyebrow="Mentorship" title="Find a mentor" description="Experienced people guiding the next generation, and younger people helping experienced professionals with modern skills." actions={session && <Button variant="secondary" onClick={() => (window.location.href = '/profile#mentor')}>Become a mentor</Button>} />
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center">
        <SearchBox value={q} onChange={setQ} placeholder="Search expertise, topic or name" className="md:w-96" />
        <Chips value={direction} onChange={setDirection} options={[{ value: 'traditional', label: 'Traditional mentorship' }, { value: 'reverse', label: 'Reverse mentorship' }]} allLabel="Both directions" />
      </div>
      {loading && !data ? <CardSkeletons /> : !data?.items.length ? <EmptyState icon={<GraduationCap className="size-5" />} title="No mentors found" description="Try a broader search. You can also offer mentorship yourself from your profile." /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.items.map(m => (
            <article key={m.userId} className="card flex flex-col p-6">
              <div className="flex items-start gap-4">
                <Avatar name={m.name} hue={m.avatarHue} size={56} />
                <div className="min-w-0 flex-1">
                  <Link href={`/people/${m.userId}`} className="font-display text-xl font-medium hover:text-brand-700">{m.name}</Link>
                  <p className="text-sm text-muted">{m.headline}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge tone="outline">{STAGE_LABEL[m.careerStage]} · {m.yearsExperience} yrs</Badge>
                    {m.mentorProfile.directions.includes('reverse') && <Badge tone="legacy" icon={<Repeat className="size-3" />}>Reverse mentor</Badge>}
                    {m.mentorProfile.ratingCount > 0 ? <span className="inline-flex items-center gap-1 text-xs text-muted"><Stars value={m.mentorProfile.rating} size={12} />{m.mentorProfile.rating} ({m.mentorProfile.ratingCount})</span> : <span className="text-xs text-faint">New mentor</span>}
                  </div>
                </div>
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-soft">{m.mentorProfile.bio}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{m.mentorProfile.expertise.map(e => <Badge key={e} tone="brand">{e}</Badge>)}</div>
              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
                <span>{FORMAT_LABEL[m.mentorProfile.format]}{m.mentorProfile.availability ? ` · ${m.mentorProfile.availability}` : ''}</span>
                {session ? <Button size="sm" onClick={() => setReq(m)}>Request mentorship</Button> : <Link href="/register" className="font-medium text-brand-700">Join to request</Link>}
              </div>
            </article>
          ))}
        </div>
      )}
      {req && <MentorshipRequestModal open onClose={() => setReq(null)} mentor={req} />}
    </AppShell>
  );
}
