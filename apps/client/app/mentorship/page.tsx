'use client';
import Link from 'next/link';
import { useState } from 'react';
import { GraduationCap, Repeat } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { Avatar, Badge, ButtonLink, CardSkeletons, EmptyState, PageHeader, Tabs } from '@/components/ui';
import { useApi } from '@/lib/hooks';
import { dateTime, timeAgo } from '@/lib/format';
import type { Mentorship, People } from '@/lib/types';

const TONE = { pending: 'legacy', active: 'brand', declined: 'outline', ended: 'neutral', cancelled: 'outline' } as const;

export default function MentorshipList() {
  const { session } = useAuth();
  const [role, setRole] = useState<'' | 'mentor' | 'mentee'>('');
  const { data, loading } = useApi<{ items: Mentorship[]; people: People }>('/mentorships', { role });
  const me = session?.account.id;
  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Mentorship" title="My mentorships" description="Long-term relationships with goals, sessions and feedback." actions={<><ButtonLink href="/profile#mentor" variant="secondary">Mentor settings</ButtonLink><ButtonLink href="/mentors">Find a mentor</ButtonLink></>} />
      <div className="mb-6"><Tabs value={role} onChange={setRole} items={[{ value: '', label: 'All' }, { value: 'mentee', label: 'I am learning' }, { value: 'mentor', label: 'I am mentoring' }]} /></div>
      {loading && !data ? <CardSkeletons n={2} /> : !data?.items.length ? <EmptyState icon={<GraduationCap className="size-5" />} title="No mentorships yet" description="Find a mentor with decades of experience, or a reverse mentor who can teach you modern tools." action={<ButtonLink href="/mentors">Browse mentors</ButtonLink>} /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.items.map(m => {
            const other = m.participants.find(p => p !== me)!;
            const pp = data.people[other];
            return (
              <Link key={m.id} href={`/mentorship/${m.id}`} className="card card-hover p-5">
                <div className="flex items-center justify-between"><div className="flex items-center gap-2"><Badge tone={TONE[m.status]}>{m.status}</Badge>{m.direction === 'reverse' && <Badge tone="legacy" icon={<Repeat className="size-3" />}>Reverse</Badge>}</div><span className="text-xs text-faint">{timeAgo(m.updatedAt)}</span></div>
                <h2 className="mt-3 font-display text-xl font-medium">{m.topic}</h2>
                <div className="mt-4 flex items-center gap-3"><Avatar name={pp?.name ?? '?'} hue={pp?.avatarHue} size={36} /><div className="text-sm"><p className="font-medium">{pp?.name}</p><p className="text-muted">{m.mentorId === me ? 'Your mentee' : 'Your mentor'}</p></div></div>
                {m.nextSession && <p className="mt-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">Next session: {dateTime(m.nextSession.scheduledAt)}</p>}
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
