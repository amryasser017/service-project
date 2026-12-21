import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Chips, ExploreLayout } from '@/components/explore';
import { serverGet } from '@/lib/server-api';
import type { Experience, People, ResponseItem } from '@/lib/types';

/**
 * SSR (Shady Hany · knowledge-service + media-service).
 * One experience with its comments, rendered on the server for every request: the view counter,
 * likes and comments are always current, and the full text is in the HTML for search engines.
 */
export const dynamic = 'force-dynamic';

type View = { experience: Experience; comments: ResponseItem[]; related: Experience[]; people: People };

const load = (id: string) => serverGet<View>(`/experiences/${encodeURIComponent(id)}`, { ssr: true });

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await load((await params).id);
  return { title: data ? data.experience.title : 'Experience', description: data?.experience.summary };
}

const SECTIONS: [keyof Experience, string][] = [['situation', 'The situation'], ['challenge', 'The challenge'], ['approach', 'What I did'], ['lessons', 'Lessons learned'], ['advice', 'Advice']];

export default async function ExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const e = data.experience;
  const author = data.people[e.authorId];
  return (
    <ExploreLayout method="SSR" owner="Shady Hany" at={new Date()} eyebrow={`${e.category} · ${e.field}`} title={e.title} description={e.summary}>
      <p className="mb-6 text-sm text-muted">by {author ? <Link className="text-brand-600 hover:underline" href={`/explore/people/${author.userId}`}>{author.name}</Link> : 'a member'} · {e.views} views · {e.likeCount} likes</p>
      <article className="card space-y-6 p-6">
        {SECTIONS.filter(([k]) => e[k]).map(([k, label]) => (
          <section key={k}><h2 className="font-display text-xl font-medium">{label}</h2><p className="mt-2 whitespace-pre-line text-ink-soft">{String(e[k])}</p></section>
        ))}
        {!!e.media.length && <p className="text-sm text-muted">{e.media.length} attachment(s) stored by media-service.</p>}
        <Chips items={e.tags} />
      </article>
      <h2 className="mt-10 font-display text-2xl font-medium">Comments ({data.comments.length})</h2>
      <ul className="mt-4 space-y-3">
        {data.comments.map(c => <li key={c.id} className="card p-4"><p className="text-sm font-medium">{data.people[c.authorId]?.name ?? 'Member'}</p><p className="mt-1 text-ink-soft">{c.body}</p></li>)}
      </ul>
      <Link href={`/experiences/${e.id}`} className="mt-8 inline-block font-medium text-brand-600 hover:underline">Open in the app to like, save or comment →</Link>
    </ExploreLayout>
  );
}
