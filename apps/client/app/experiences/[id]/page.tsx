'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck, Eye, Heart, Pencil, Trash2, MessageCircle, Lightbulb, Clock } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Avatar, Badge, Button, ButtonLink, Card, ErrorState, Skeleton, Textarea } from '@/components/ui';
import { PersonLink } from '@/components/cards';
import { MediaView } from '@/components/media';
import { ReportButton } from '@/components/report';
import { api } from '@/lib/api';
import { useApi } from '@/lib/hooks';
import { STAGE_LABEL, shortDate, timeAgo } from '@/lib/format';
import type { Experience, People, ResponseItem } from '@/lib/types';

type Data = { experience: Experience; comments: ResponseItem[]; related: Experience[]; people: People };

export default function ExperienceDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { session } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const { data, loading, error, reload, setData } = useApi<Data>(`/experiences/${id}`);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  if (error) return <AppShell><ErrorState message={error.message} onRetry={reload} /></AppShell>;
  if (loading || !data) return <AppShell><div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-10 w-3/4" /><Skeleton className="h-5 w-1/2" /><Skeleton className="h-96" /></div></AppShell>;
  const e = data.experience;
  const author = data.people[e.authorId];
  const mine = session?.account.id === e.authorId;
  const readMin = Math.max(1, Math.round([e.situation, e.challenge, e.approach, e.lessons, e.advice].join(' ').split(/\s+/).length / 200));

  const toggle = async (what: 'like' | 'save') => {
    if (!session) return router.push('/login');
    try {
      const r = await api<{ liked?: boolean; likeCount?: number; saved?: boolean }>(`/experiences/${id}/${what}`, { method: 'POST' });
      setData(d => d && ({ ...d, experience: { ...d.experience, ...(what === 'like' ? { liked: r.liked, likeCount: r.likeCount! } : { saved: r.saved }) } }));
      if (what === 'save') toast('success', r.saved ? 'Saved to your library' : 'Removed from your library');
    } catch (err) { toast('error', (err as Error).message); }
  };

  const sections = [
    { key: 'Situation', text: e.situation }, { key: 'The challenge', text: e.challenge }, { key: 'What I did', text: e.approach },
  ].filter(s => s.text);

  return (
    <AppShell>
      <article className="mx-auto max-w-[1100px]">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge tone={e.kind === 'case_study' ? 'legacy' : 'brand'}>{e.kind === 'case_study' ? 'Case study' : 'Experience'}</Badge>
            <Link href={`/experiences?field=${encodeURIComponent(e.field)}`} className="hover:text-ink">{e.field}</Link>{e.industry && <span>· {e.industry}</span>}<span>· {e.category}</span>
            {e.status === 'hidden' && <Badge tone="danger">Hidden by moderators</Badge>}
          </div>
          <h1 className="mt-4 font-display text-4xl font-medium leading-[1.12] sm:text-5xl">{e.title}</h1>
          <p className="mt-4 text-xl leading-relaxed text-ink-soft">{e.summary}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
            <PersonLink id={e.authorId} person={author} size={44} sub={author ? `${STAGE_LABEL[author.careerStage]} · ${e.yearsInField ?? author.yearsExperience} years in the field` : undefined} />
            <div className="flex items-center gap-1 text-sm text-muted">
              <span className="mr-2 inline-flex items-center gap-1"><Clock className="size-4" />{readMin} min read · {shortDate(e.createdAt)}</span>
              <Button variant={e.liked ? 'legacy' : 'secondary'} size="sm" onClick={() => toggle('like')} icon={<Heart className={`size-4 ${e.liked ? 'fill-current' : ''}`} />} aria-pressed={!!e.liked}>{e.likeCount}</Button>
              <Button variant="secondary" size="sm" onClick={() => toggle('save')} aria-label={e.saved ? 'Saved' : 'Save'} icon={e.saved ? <BookmarkCheck className="size-4 text-brand-600" /> : <Bookmark className="size-4" />} />
              {mine && <ButtonLink href={`/experiences/${id}/edit`} variant="ghost" size="sm" icon={<Pencil className="size-4" />}>Edit</ButtonLink>}
              {mine && <Button variant="ghost" size="sm" aria-label="Delete" icon={<Trash2 className="size-4" />} onClick={async () => { if (confirm('Delete this experience permanently?')) { await api(`/experiences/${id}`, { method: 'DELETE' }); router.push('/experiences'); } }} />}
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_300px]">
          <div className="mx-auto w-full max-w-3xl space-y-10 lg:mx-0">
            {!!e.media.length && <MediaView items={e.media} />}
            {sections.map(s => (<section key={s.key}><h2 className="eyebrow mb-3">{s.key}</h2><div className="prose-sb text-[17px]"><p>{s.text}</p></div></section>))}
            <section className="rounded-2xl border border-legacy-100 bg-legacy-50 p-6">
              <h2 className="flex items-center gap-2 font-display text-2xl font-medium text-legacy-700"><Lightbulb className="size-5" />Lessons learned</h2>
              <div className="prose-sb mt-2 text-[17px]"><p>{e.lessons}</p></div>
            </section>
            {e.advice && <section><h2 className="eyebrow mb-3">Practical advice</h2><blockquote className="border-l-4 border-brand-400 pl-5 font-display text-xl italic leading-relaxed text-ink">{e.advice}</blockquote></section>}
            {!!e.tags.length && <div className="flex flex-wrap gap-2">{e.tags.map(t => <Link key={t} href={`/experiences?tag=${encodeURIComponent(t)}`} className="rounded-lg bg-ink/5 px-2.5 py-1 text-sm text-ink-soft hover:bg-ink/10">#{t}</Link>)}</div>}

            <section aria-labelledby="discussion">
              <h2 id="discussion" className="flex items-center gap-2 font-display text-2xl font-medium"><MessageCircle className="size-5 text-brand-500" />Discussion <span className="text-base text-faint">{data.comments.length}</span></h2>
              {session ? (
                <form className="mt-4 space-y-2" onSubmit={async ev => { ev.preventDefault(); setBusy(true); try { await api(`/experiences/${id}/comments`, { body: { body: comment, kind: comment.trim().endsWith('?') ? 'question' : 'comment' } }); setComment(''); await reload(); } catch (err) { toast('error', (err as Error).message); } finally { setBusy(false); } }}>
                  <Textarea aria-label="Your comment" required value={comment} onChange={ev => setComment(ev.target.value)} placeholder={`Ask ${author?.name.split(' ')[0] ?? 'the author'} a question or thank them for sharing`} className="min-h-24" />
                  <div className="flex justify-end"><Button type="submit" size="sm" loading={busy}>Post</Button></div>
                </form>
              ) : <p className="mt-3 text-sm text-muted"><Link href="/login" className="font-medium text-brand-700">Sign in</Link> to join the discussion.</p>}
              <ul className="mt-6 space-y-5">
                {data.comments.map(c => (
                  <li key={c.id} className="flex gap-3">
                    <Avatar name={data.people[c.authorId]?.name ?? '?'} hue={data.people[c.authorId]?.avatarHue} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm"><Link href={`/people/${c.authorId}`} className="font-medium hover:text-brand-700">{data.people[c.authorId]?.name}</Link> <span className="text-faint">· {timeAgo(c.createdAt)}</span>{c.kind === 'question' && <Badge tone="legacy" className="ml-2">Question</Badge>}</p>
                      <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{c.body}</p>
                      <div className="mt-1"><ReportButton targetType="response" targetId={c.id} /></div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            <Card className="p-5">
              <div className="flex items-center gap-3"><Avatar name={author?.name ?? '?'} hue={author?.avatarHue} size={48} /><div><Link href={`/people/${e.authorId}`} className="font-medium hover:text-brand-700">{author?.name}</Link><p className="text-xs text-muted">{author?.headline}</p></div></div>
              <div className="mt-4 flex gap-2"><ButtonLink href={`/people/${e.authorId}`} variant="secondary" size="sm" className="flex-1">Profile</ButtonLink>{author?.mentor && <ButtonLink href="/mentors" size="sm" className="flex-1">Mentor</ButtonLink>}</div>
            </Card>
            <div className="flex items-center gap-4 px-1 text-sm text-muted"><span className="inline-flex items-center gap-1"><Eye className="size-4" />{e.views} views</span><span className="inline-flex items-center gap-1"><Bookmark className="size-4" />{e.saveCount} saved</span><ReportButton targetType="experience" targetId={e.id} /></div>
            {!!data.related.length && (
              <div>
                <p className="eyebrow mb-3 !text-faint">Related experiences</p>
                <div className="space-y-3">{data.related.map(r => (
                  <Link key={r.id} href={`/experiences/${r.id}`} className="card card-hover block p-4"><p className="font-display text-[17px] leading-snug">{r.title}</p><p className="mt-1 text-xs text-muted">{data.people[r.authorId]?.name} · {r.field}</p></Link>
                ))}</div>
              </div>
            )}
          </aside>
        </div>
      </article>
    </AppShell>
  );
}
