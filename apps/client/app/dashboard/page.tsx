'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, BellRing, Coins, GraduationCap, MessagesSquare, Repeat2, Sparkles, UsersRound, Plus, LifeBuoy, BookOpenText, Wand2 } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth } from '@/components/providers';
import { Avatar, Badge, Button, ButtonLink, Card, Skeleton, ErrorState } from '@/components/ui';
import { ExchangeStatus, ExperienceCard, PersonLink, ProblemCard } from '@/components/cards';
import { RequestExchangeModal } from '@/components/skill-forms';
import { LearningPathCard } from '@/components/ai';
import { useApi } from '@/lib/hooks';
import { dateTime, timeAgo } from '@/lib/format';
import type { Exchange, Experience, Group, Mentorship, Notification, People, Person, Problem, Profile, Wallet } from '@/lib/types';

interface Match { person: Person; score: number; reasons: string[]; exchangeType: 'direct' | 'credit'; theyTeach: { id: string; name: string }[]; theyWant: { id: string; name: string }[] }
interface Dash {
  profile: Profile | null; wallet: Wallet | null; exchanges: Exchange[]; mentorships: Mentorship[]; notifications: { items: Notification[]; unread: number };
  unreadMessages: { total: number }; matches: Match[]; communities: Group[]; experiences: Experience[]; problems: Problem[]; people: People;
}

function greeting() { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

export default function Dashboard() {
  const { session } = useAuth();
  const { data, loading, error, reload } = useApi<Dash>('/dashboard');
  const [req, setReq] = useState<Match | null>(null);
  const me = session?.account.id;
  const p = data?.profile;
  const incomplete = p && (!p.skillsOffered.length || !p.skillsWanted.length || !p.headline);

  return (
    <AppShell requireAuth>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-2 font-display text-4xl font-medium">{greeting()}, {session?.account.name.split(' ')[0]}</h1>
        </div>
        <div className="flex gap-2"><ButtonLink href="/experiences/new" variant="secondary" icon={<BookOpenText className="size-4" />}>Share an experience</ButtonLink><ButtonLink href="/skills" icon={<Sparkles className="size-4" />}>Find a skill</ButtonLink></div>
      </div>

      {error && <ErrorState message={error.message} onRetry={reload} />}
      {incomplete && (
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-legacy-200 bg-legacy-50 p-5 sm:flex-row sm:items-center">
          <Wand2 className="size-6 shrink-0 text-legacy-600" />
          <div className="flex-1"><p className="font-medium">Complete your profile to get better matches</p><p className="text-sm text-ink-soft">Add a headline, one skill you can teach and one you want to learn.</p></div>
          <ButtonLink href="/onboarding" variant="dark" size="sm">Finish setup</ButtonLink>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Credits available', value: data?.wallet?.balance, hint: data?.wallet?.held ? `${data.wallet.held} reserved for sessions` : 'Earn by teaching and helping', icon: Coins, href: '/wallet' },
          { label: 'Active exchanges', value: data?.exchanges.length, hint: 'Pending or accepted', icon: Repeat2, href: '/exchanges' },
          { label: 'Mentorships', value: data?.mentorships.length, hint: 'Pending or active', icon: GraduationCap, href: '/mentorship' },
          { label: 'Unread messages', value: data?.unreadMessages.total, hint: 'Across all conversations', icon: MessagesSquare, href: '/messages' },
        ].map(s => (
          <Link key={s.label} href={s.href} className="card card-hover p-5">
            <div className="flex items-center justify-between text-[13px] text-muted">{s.label}<s.icon className="size-4 text-brand-500" /></div>
            {loading ? <Skeleton className="mt-3 h-8 w-16" /> : <p className="mt-2 font-display text-3xl font-medium tabular-nums">{s.value ?? 0}</p>}
            <p className="mt-1 text-xs text-faint">{s.hint}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center justify-between"><div><h2 className="font-display text-2xl font-medium">Recommended for you</h2><p className="text-sm text-muted">People who teach what you want to learn</p></div><Sparkles className="size-5 text-legacy-500" /></div>
            <div className="mt-5 space-y-3">
              {loading && [0, 1, 2].map(i => <Skeleton key={i} className="h-20" />)}
              {!loading && !data?.matches.length && <p className="rounded-xl bg-paper px-4 py-6 text-center text-sm text-muted">No matches yet. <Link href="/profile" className="font-medium text-brand-700 underline">Add skills you want to learn</Link> and we will find people for you.</p>}
              {data?.matches.map(m => (
                <div key={m.person.userId} className="flex flex-col gap-4 rounded-xl border border-line p-4 transition-colors hover:border-line-strong sm:flex-row sm:items-center">
                  <Avatar name={m.person.name} hue={m.person.avatarHue} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><Link href={`/people/${m.person.userId}`} className="font-medium hover:text-brand-700">{m.person.name}</Link>{m.exchangeType === 'direct' && <Badge tone="brand" icon={<Repeat2 className="size-3" />}>Swap possible</Badge>}</div>
                    <p className="mt-0.5 text-sm text-muted">{m.reasons.slice(0, 2).join(' · ')}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-brand-50 px-2 py-1 font-mono text-xs font-medium text-brand-700" title="Match score">{m.score}</span>
                    {m.theyTeach[0] && <Button size="sm" onClick={() => setReq(m)}>Request</Button>}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between"><h2 className="font-display text-2xl font-medium">Your exchanges</h2><Link href="/exchanges" className="text-sm font-medium text-brand-700 hover:underline">View all</Link></div>
            <div className="mt-4 divide-y divide-line">
              {loading && <Skeleton className="h-16" />}
              {!loading && !data?.exchanges.length && <p className="py-6 text-center text-sm text-muted">No open exchanges. Request a session from a match above.</p>}
              {data?.exchanges.slice(0, 5).map(e => {
                const other = e.participants.find(x => x !== me)!;
                const teaching = e.providerId === me;
                return (
                  <Link key={e.id} href={`/exchanges/${e.id}`} className="flex items-center gap-4 py-3.5 hover:opacity-90">
                    <Avatar name={data.people[other]?.name ?? '?'} hue={data.people[other]?.avatarHue} size={36} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{teaching ? 'Teaching' : 'Learning'} {e.skill.name}</p><p className="truncate text-xs text-muted">with {data.people[other]?.name} {e.scheduledAt ? `· ${dateTime(e.scheduledAt)}` : ''}</p></div>
                    <ExchangeStatus status={e.status} />
                  </Link>
                );
              })}
            </div>
          </Card>

          <div>
            <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-2xl font-medium">Valuable experiences</h2><Link href="/experiences" className="text-sm font-medium text-brand-700 hover:underline">Experience Legacy</Link></div>
            <div className="grid gap-4 sm:grid-cols-2">{data?.experiences.map(e => <ExperienceCard key={e.id} e={e} people={data.people} />)}</div>
          </div>
        </div>

        <div className="space-y-6">
          <LearningPathCard profile={p ?? null} />
          <Card className="p-6">
            <div className="flex items-center justify-between"><h2 className="font-display text-xl font-medium">Mentorship</h2><Link href="/mentors" className="text-sm font-medium text-brand-700 hover:underline">Find a mentor</Link></div>
            <div className="mt-4 space-y-3">
              {!loading && !data?.mentorships.length && <p className="text-sm text-muted">No mentorships yet. Mentors share decades of practice, and reverse mentors teach modern tools.</p>}
              {data?.mentorships.map(m => {
                const other = m.participants.find(x => x !== me)!;
                return (
                  <Link key={m.id} href={`/mentorship/${m.id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-line-strong">
                    <Avatar name={data.people[other]?.name ?? '?'} hue={data.people[other]?.avatarHue} size={34} />
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.topic}</p><p className="truncate text-xs text-muted">{m.mentorId === me ? 'You mentor' : 'Mentored by'} {data.people[other]?.name}{m.nextSession ? ` · next ${dateTime(m.nextSession.scheduledAt)}` : ''}</p></div>
                    <Badge tone={m.status === 'active' ? 'brand' : 'legacy'}>{m.status}</Badge>
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-xl font-medium"><BellRing className="size-4 text-legacy-500" />Recent activity</h2><Link href="/notifications" className="text-sm font-medium text-brand-700 hover:underline">All</Link></div>
            <ul className="mt-4 space-y-3">
              {!loading && !data?.notifications.items.length && <li className="text-sm text-muted">Nothing new yet.</li>}
              {data?.notifications.items.map(n => (
                <li key={n.id}><Link href={n.link ?? '/notifications'} className="flex gap-3 rounded-lg p-1 hover:bg-ink/[0.03]">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? 'bg-line-strong' : 'bg-legacy-400'}`} />
                  <span className="min-w-0"><span className="block text-sm leading-snug">{n.title}</span><span className="text-xs text-faint">{timeAgo(n.createdAt)}</span></span>
                </Link></li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-xl font-medium"><LifeBuoy className="size-4 text-brand-500" />Problems you could help with</h2></div>
            <div className="mt-4 space-y-3">
              {data?.problems.slice(0, 3).map(pr => (
                <Link key={pr.id} href={`/problems/${pr.id}`} className="block rounded-xl border border-line p-3 hover:border-line-strong">
                  <p className="text-sm font-medium leading-snug">{pr.title}</p><p className="mt-1 text-xs text-muted">{pr.field} · {pr.responseCount} responses</p>
                </Link>
              ))}
              <ButtonLink href="/problems/new" variant="secondary" size="sm" icon={<Plus className="size-4" />} className="w-full">Publish a problem</ButtonLink>
            </div>
          </Card>

          {!!data?.communities.length && (
            <Card className="p-6">
              <h2 className="flex items-center gap-2 font-display text-xl font-medium"><UsersRound className="size-4 text-brand-500" />Your communities</h2>
              <div className="mt-4 space-y-2">{data.communities.slice(0, 4).map(g => <Link key={g.id} href={`/communities/${g.slug}`} className="flex items-center justify-between rounded-lg px-2 py-2 text-sm hover:bg-ink/[0.03]"><span className="font-medium">{g.name}</span><span className="text-xs text-faint">{g.memberCount} members</span></Link>)}</div>
            </Card>
          )}
        </div>
      </div>

      {req?.theyTeach[0] && <RequestExchangeModal open onClose={() => setReq(null)} person={req.person} skill={req.theyTeach[0]} onDone={() => reload()} />}
    </AppShell>
  );
}
