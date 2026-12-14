'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpenText, CheckCircle2, GraduationCap, Heart, MapPin, MessageSquare, Languages, Sparkles, Briefcase } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useRealtime, useToast } from '@/components/providers';
import { Avatar, Badge, Button, ButtonLink, Card, ErrorState, Skeleton, Stars } from '@/components/ui';
import { ExperienceCard } from '@/components/cards';
import { RequestExchangeModal } from '@/components/skill-forms';
import { MentorshipRequestModal } from '@/components/mentorship-modal';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { FORMAT_LABEL, LEVEL_LABEL, STAGE_LABEL, shortDate } from '@/lib/format';
import type { Experience, OfferedSkill, People, Profile } from '@/lib/types';

interface Data {
  profile: Profile; contributions: { experiences: number; problems: number; acceptedSolutions: number; likesReceived: number } | null;
  reviews: { items: { fromId: string; rating: number; comment: string; createdAt: string }[]; completedSessions: number; mentees: number } | null;
  experiences: Experience[]; people: People;
}

export default function PublicProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session } = useAuth();
  const { online } = useRealtime();
  const router = useRouter();
  const toast = useToast();
  const { data, loading, error, reload } = useApi<Data>(`/profiles/${id}`);
  const [req, setReq] = useState<OfferedSkill | null>(null);
  const [mentorReq, setMentorReq] = useState(false);
  const [opening, setOpening] = useState(false);
  const isMe = session?.account.id === id;

  async function message() {
    if (!session) return router.push('/login');
    setOpening(true);
    try { const r = await api<{ conversation: { id: string } }>('/conversations', { body: { userId: id } }); router.push(`/messages?c=${r.conversation.id}`); }
    catch (e) { toast('error', (e as Error).message); setOpening(false); }
  }

  if (error) return <AppShell><ErrorState message={error.message} onRetry={reload} /></AppShell>;
  if (loading || !data) return <AppShell><Skeleton className="h-48" /><div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]"><Skeleton className="h-96" /><Skeleton className="h-64" /></div></AppShell>;
  const p = data.profile;
  const c = data.contributions;

  return (
    <AppShell>
      <Card className="overflow-hidden">
        <div className="h-28 bg-brand-800" style={{ backgroundImage: 'radial-gradient(circle at 85% 120%, rgb(240 179 84 / 0.35), transparent 45%), linear-gradient(to right, rgb(255 255 255 / 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.04) 1px, transparent 1px)', backgroundSize: 'auto, 32px 32px, 32px 32px' }} />
        <div className="px-6 pb-6 sm:px-8">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="rounded-full bg-surface p-1.5 shadow-raised"><Avatar name={p.name} hue={p.avatarHue} size={96} online={online.has(id) || undefined} /></div>
            <div className="flex flex-wrap gap-2">
              {isMe ? <ButtonLink href="/profile" variant="secondary">Edit profile</ButtonLink> : <>
                <Button variant="secondary" onClick={message} loading={opening} icon={<MessageSquare className="size-4" />}>Message</Button>
                {p.mentor.enabled && session && <Button onClick={() => setMentorReq(true)} icon={<GraduationCap className="size-4" />}>Request mentorship</Button>}
              </>}
            </div>
          </div>
          <h1 className="mt-4 font-display text-4xl font-medium">{p.name}</h1>
          <p className="mt-1 text-lg text-ink-soft">{p.headline}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><Briefcase className="size-4" />{STAGE_LABEL[p.careerStage]} · {p.yearsExperience} years</span>
            {p.location && <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" />{p.location}</span>}
            <span className="inline-flex items-center gap-1.5"><Languages className="size-4" />{p.languages.join(', ')}</span>
            <span>Member since {shortDate(p.createdAt)}</span>
          </div>
          {!!p.fields.length && <div className="mt-4 flex flex-wrap gap-1.5">{p.fields.map(f => <Badge key={f} tone="outline">{f}</Badge>)}</div>}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          {p.bio && <Card className="p-6"><h2 className="font-display text-xl font-medium">About</h2><p className="mt-3 whitespace-pre-line leading-relaxed text-ink-soft">{p.bio}</p></Card>}
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-medium"><Sparkles className="size-4 text-brand-500" />Can teach</h2>
            {!p.skillsOffered.length && <p className="mt-3 text-sm text-muted">No skills listed yet.</p>}
            <div className="mt-4 space-y-3">
              {p.skillsOffered.map(s => (
                <div key={s.id} className="flex flex-col gap-3 rounded-xl border border-line p-4 sm:flex-row sm:items-start">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2"><p className="font-medium">{s.name}</p><Badge tone="brand">{LEVEL_LABEL[s.level]}</Badge><span className="text-xs text-faint">{s.category}</span></div>
                    {s.description && <p className="mt-1 text-sm text-muted">{s.description}</p>}
                    <p className="mt-1.5 text-xs text-faint">{FORMAT_LABEL[s.format]} · {s.language}{s.availability ? ` · ${s.availability}` : ''}{s.teachingExperience ? ` · ${s.teachingExperience}` : ''}</p>
                  </div>
                  {!isMe && session && <Button size="sm" variant="secondary" onClick={() => setReq(s)}>Learn this</Button>}
                </div>
              ))}
            </div>
          </Card>
          {!!p.skillsWanted.length && (
            <Card className="p-6">
              <h2 className="font-display text-xl font-medium">Wants to learn</h2>
              <div className="mt-4 flex flex-wrap gap-2">{p.skillsWanted.map(s => <span key={s.id} className="rounded-xl border border-legacy-100 bg-legacy-50 px-3 py-2 text-sm"><b className="font-medium text-legacy-700">{s.name}</b>{s.objective && <span className="block text-xs text-ink-soft">{s.objective}</span>}</span>)}</div>
            </Card>
          )}
          {!!data.experiences.length && (
            <div>
              <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-medium"><BookOpenText className="size-5 text-legacy-500" />Experience legacy</h2>
              <div className="grid gap-4 sm:grid-cols-2">{data.experiences.map(e => <ExperienceCard key={e.id} e={e} people={{ [p.userId]: { ...p, mentor: p.mentor.enabled, rating: p.mentor.rating } }} />)}</div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card className="grid grid-cols-2 gap-px overflow-hidden bg-line p-0">
            {[['Sessions taught', p.stats.sessionsTaught], ['Sessions learned', p.stats.sessionsLearned], ['Experiences shared', c?.experiences ?? 0], ['Accepted solutions', c?.acceptedSolutions ?? 0]].map(([l, v]) => (
              <div key={l as string} className="bg-surface p-5"><p className="font-display text-3xl font-medium tabular-nums">{v}</p><p className="text-xs text-muted">{l}</p></div>
            ))}
          </Card>
          {p.mentor.enabled && (
            <Card className="p-6">
              <div className="flex items-center justify-between"><h2 className="font-display text-xl font-medium">Mentor</h2>{p.mentor.directions.includes('reverse') && <Badge tone="legacy">Reverse mentor</Badge>}</div>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{p.mentor.bio}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{p.mentor.topics.map(t => <Badge key={t}>{t}</Badge>)}</div>
              {p.mentor.ratingCount > 0 && <p className="mt-4 flex items-center gap-2 text-sm"><Stars value={p.mentor.rating} />{p.mentor.rating} from {p.mentor.ratingCount} sessions</p>}
            </Card>
          )}
          {!!data.reviews?.items.length && (
            <Card className="p-6">
              <h2 className="font-display text-xl font-medium">What mentees say</h2>
              <ul className="mt-4 space-y-4">{data.reviews.items.slice(0, 5).map((r, i) => (
                <li key={i} className="text-sm"><Stars value={r.rating} size={12} /><p className="mt-1 text-ink-soft">{r.comment || 'No comment'}</p><p className="mt-1 text-xs text-faint">{data.people[r.fromId]?.name}</p></li>
              ))}</ul>
            </Card>
          )}
          {c && c.likesReceived > 0 && <p className="flex items-center gap-2 px-2 text-sm text-muted"><Heart className="size-4 text-legacy-500" />{c.likesReceived} people found {p.name.split(' ')[0]}&apos;s experiences valuable</p>}
          {c && c.acceptedSolutions > 0 && <p className="flex items-center gap-2 px-2 text-sm text-muted"><CheckCircle2 className="size-4 text-brand-500" />Helped solve {c.acceptedSolutions} community problem{c.acceptedSolutions > 1 ? 's' : ''}</p>}
        </div>
      </div>
      {req && <RequestExchangeModal open onClose={() => setReq(null)} person={p} skill={req} onDone={xid => router.push(`/exchanges/${xid}`)} />}
      {mentorReq && <MentorshipRequestModal open onClose={() => setMentorReq(false)} mentor={{ ...p, mentorProfile: p.mentor }} />}
    </AppShell>
  );
}
