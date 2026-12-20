'use client';
import Link from 'next/link';
import { BookOpenText, CheckCircle2, Eye, Heart, MessageCircle, PlayCircle, Mic, FileText, Image as ImageIcon, Flame } from 'lucide-react';
import type { Exchange, Experience, People, Person, Problem } from '@/lib/types';
import { STAGE_LABEL, timeAgo } from '@/lib/format';
import { Avatar, Badge } from './ui';

export function PersonLink({ person, id, size = 28, sub }: { person?: Person; id: string; size?: number; sub?: string }) {
  const name = person?.name ?? 'SkillBridge member';
  return (
    <Link href={`/people/${id}`} className="group inline-flex min-w-0 items-center gap-2.5">
      <Avatar name={name} hue={person?.avatarHue} size={size} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-ink group-hover:text-brand-700">{name}</span>
        {(sub ?? person?.headline) && <span className="block truncate text-xs text-muted">{sub ?? person?.headline}</span>}
      </span>
    </Link>
  );
}

const MEDIA_ICON = { video: PlayCircle, audio: Mic, document: FileText, image: ImageIcon };

export function ExperienceCard({ e, people }: { e: Experience; people?: People }) {
  const author = people?.[e.authorId];
  const kinds = [...new Set(e.media?.map(m => m.kind) ?? [])];
  return (
    <article data-testid="experience-card" className="card card-hover group relative flex flex-col p-5">
      <div className="flex items-center gap-2">
        <Badge tone={e.kind === 'case_study' ? 'legacy' : 'brand'}>{e.kind === 'case_study' ? 'Case study' : 'Experience'}</Badge>
        <span className="truncate text-xs text-muted">{e.field}{e.industry ? ` · ${e.industry}` : ''}</span>
      </div>
      <h3 className="mt-3 font-display text-[1.3rem] font-medium leading-snug text-ink">
        <Link href={`/experiences/${e.id}`} className="after:absolute after:inset-0 group-hover:text-brand-800">{e.title}</Link>
      </h3>
      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">{e.summary}</p>
      {kinds.length > 0 && <div className="mt-3 flex gap-1.5">{kinds.map(k => { const I = MEDIA_ICON[k]; return <span key={k} className="inline-flex items-center gap-1 rounded-md bg-legacy-50 px-2 py-0.5 text-[11px] font-medium capitalize text-legacy-700"><I className="size-3" />{k}</span>; })}</div>}
      <div className="relative z-10 mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
        <PersonLink id={e.authorId} person={author} size={26} sub={author ? `${author.yearsExperience} yrs · ${STAGE_LABEL[author.careerStage]}` : undefined} />
        <span className="flex shrink-0 items-center gap-3 text-xs text-faint">
          <span className="inline-flex items-center gap-1"><Heart className="size-3.5" />{e.likeCount}</span>
          <span className="inline-flex items-center gap-1"><Eye className="size-3.5" />{e.views}</span>
        </span>
      </div>
    </article>
  );
}

export function ProblemCard({ p, people }: { p: Problem; people?: People }) {
  const author = people?.[p.authorId];
  return (
    <article className="card card-hover group relative p-5">
      <div className="flex flex-wrap items-center gap-2">
        {p.status === 'solved' ? <Badge tone="success" icon={<CheckCircle2 className="size-3" />}>Solved</Badge> : <Badge tone="outline">Open</Badge>}
        {p.urgency === 'high' && p.status === 'open' && <Badge tone="danger" icon={<Flame className="size-3" />}>Urgent</Badge>}
        <span className="text-xs text-muted">{p.field} · {timeAgo(p.createdAt)}</span>
      </div>
      <h3 className="mt-3 font-display text-xl font-medium leading-snug"><Link href={`/problems/${p.id}`} className="after:absolute after:inset-0 group-hover:text-brand-800">{p.title}</Link></h3>
      <p className="mt-2 line-clamp-2 text-sm text-muted">{p.challenge}</p>
      <div className="relative z-10 mt-4 flex items-center justify-between gap-3">
        <PersonLink id={p.authorId} person={author} size={24} sub="" />
        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-faint"><MessageCircle className="size-3.5" />{p.responseCount} {p.responseCount === 1 ? 'response' : 'responses'}</span>
      </div>
    </article>
  );
}

const EX_STATUS: Record<Exchange['status'], { label: string; tone: 'neutral' | 'brand' | 'legacy' | 'success' | 'danger' | 'outline' }> = {
  pending: { label: 'Waiting for reply', tone: 'legacy' }, accepted: { label: 'Accepted', tone: 'brand' }, declined: { label: 'Declined', tone: 'outline' },
  cancelled: { label: 'Cancelled', tone: 'outline' }, completed: { label: 'Completed', tone: 'success' }, disputed: { label: 'In dispute', tone: 'danger' }, resolved: { label: 'Resolved', tone: 'neutral' },
};
export function ExchangeStatus({ status }: { status: Exchange['status'] }) { const s = EX_STATUS[status]; return <Badge tone={s.tone}>{s.label}</Badge>; }

export function EmptyIcon() { return <BookOpenText className="size-5" />; }
