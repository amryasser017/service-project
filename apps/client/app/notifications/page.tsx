'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { Bell, CheckCheck, Coins, GraduationCap, LifeBuoy, Repeat2, Sparkles, UsersRound, BookOpenText } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { NOTIFICATIONS_EVENT, useRealtime } from '@/components/providers';
import { Button, EmptyState, PageHeader, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { timeAgo } from '@/lib/format';
import type { Notification } from '@/lib/types';

const ICON: Record<string, typeof Bell> = { welcome: Sparkles, credits: Coins, exchange: Repeat2, mentorship: GraduationCap, problem: LifeBuoy, experience: BookOpenText, community: UsersRound };

export default function Notifications() {
  const { setUnreadNotifications } = useRealtime();
  const { data, loading, reload, setData } = useApi<{ items: Notification[]; unread: number }>('/notifications', { limit: 60 });
  // CSR page that updates live: the SSE stream (see RealtimeProvider) announces new notifications.
  useEffect(() => {
    const h = () => reload();
    window.addEventListener(NOTIFICATIONS_EVENT, h);
    return () => window.removeEventListener(NOTIFICATIONS_EVENT, h);
  }, [reload]);
  useEffect(() => { if (data) setUnreadNotifications(data.unread); }, [data, setUnreadNotifications]);

  return (
    <AppShell requireAuth>
      <PageHeader title="Notifications" description="Everything that happened around your exchanges, mentorships, problems and communities. New ones arrive live." actions={!!data?.unread && <Button variant="secondary" icon={<CheckCheck className="size-4" />} onClick={async () => { await api('/notifications/read-all', { method: 'POST' }); setData(d => d && { items: d.items.map(n => ({ ...n, read: true })), unread: 0 }); }}>Mark all as read</Button>} />
      {loading && !data ? <div className="space-y-2">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}</div> : !data?.items.length ? <EmptyState icon={<Bell className="size-5" />} title="All quiet" description="When someone requests a session, answers your problem or joins your community, you will see it here." /> : (
        <ul className="card divide-y divide-line overflow-hidden">
          {data.items.map(n => { const I = ICON[n.type] ?? Bell; return (
            <li key={n.id}>
              <Link href={n.link ?? '#'} onClick={() => { if (!n.read) { void api(`/notifications/${n.id}/read`, { method: 'POST' }); setData(d => d && { items: d.items.map(x => x.id === n.id ? { ...x, read: true } : x), unread: Math.max(0, d.unread - 1) }); } }}
                className={`flex gap-4 px-5 py-4 transition-colors hover:bg-paper ${n.read ? '' : 'bg-legacy-50/60'}`}>
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${n.read ? 'bg-ink/5 text-faint' : 'bg-brand-50 text-brand-600'}`}><I className="size-5" /></span>
                <div className="min-w-0 flex-1"><p className={`text-[15px] ${n.read ? '' : 'font-medium'}`}>{n.title}</p>{n.body && <p className="mt-0.5 text-sm text-muted">{n.body}</p>}<p className="mt-1 text-xs text-faint">{timeAgo(n.createdAt)}</p></div>
                {!n.read && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-legacy-400" aria-label="Unread" />}
              </Link>
            </li>
          ); })}
        </ul>
      )}
    </AppShell>
  );
}
