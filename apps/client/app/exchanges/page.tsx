'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Coins, Repeat2, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { Avatar, ButtonLink, CardSkeletons, EmptyState, PageHeader, Tabs } from '@/components/ui';
import { ExchangeStatus } from '@/components/cards';
import { useApi } from '@/lib/hooks';
import { dateTime, timeAgo } from '@/lib/format';
import type { Exchange, People } from '@/lib/types';

export default function Exchanges() {
  const { session } = useAuth();
  const [role, setRole] = useState<'' | 'learning' | 'teaching'>('');
  const [status, setStatus] = useState<'open' | 'completed' | ''>('open');
  const { data, loading } = useApi<{ items: Exchange[]; people: People }>('/exchanges', { role, status });
  const me = session?.account.id;
  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Skill exchange" title="My exchanges" description="Every session you teach or learn, from request to review." actions={<ButtonLink href="/skills" icon={<Sparkles className="size-4" />}>Find a skill</ButtonLink>} />
      <div className="mb-6 flex flex-wrap gap-3">
        <Tabs value={role} onChange={setRole} items={[{ value: '', label: 'All' }, { value: 'learning', label: 'Learning' }, { value: 'teaching', label: 'Teaching' }]} />
        <Tabs value={status} onChange={setStatus} items={[{ value: 'open', label: 'Active' }, { value: 'completed', label: 'Completed' }, { value: '', label: 'Everything' }]} />
      </div>
      {loading && !data ? <CardSkeletons n={3} className="!grid-cols-1" /> : !data?.items.length ? (
        <EmptyState icon={<Repeat2 className="size-5" />} title="No exchanges here" description="Request a session from someone who teaches what you want to learn. Your 3 starter credits are enough for your first sessions." action={<ButtonLink href="/skills">Explore skills</ButtonLink>} />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {data.items.map(e => {
            const other = e.participants.find(x => x !== me)!;
            const person = data.people[other];
            const teaching = e.type === 'direct' ? null : e.providerId === me;
            const waitingForMe = (e.status === 'pending' && e.providerId === me) || (e.status === 'accepted' && me && !e.confirmations[me]);
            return (
              <Link key={e.id} href={`/exchanges/${e.id}`} className="flex flex-col gap-3 p-5 transition-colors hover:bg-paper sm:flex-row sm:items-center">
                <Avatar name={person?.name ?? '?'} hue={person?.avatarHue} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e.type === 'direct' ? <>Swap: {e.skill.name} <Repeat2 className="inline size-4 text-brand-500" /> {e.returnSkill?.name}</> : <>{teaching ? 'Teaching' : 'Learning'} {e.skill.name}</>}</p>
                  <p className="text-sm text-muted">with {person?.name} · {e.durationMinutes} min{e.scheduledAt ? ` · ${dateTime(e.scheduledAt)}` : ''} · updated {timeAgo(e.updatedAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  {waitingForMe && <span className="text-xs font-medium text-legacy-600">Your action</span>}
                  {e.type === 'credit' && <span className="inline-flex items-center gap-1 text-sm text-legacy-600"><Coins className="size-4" />{e.credits}</span>}
                  <ExchangeStatus status={e.status} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
