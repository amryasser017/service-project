import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExploreLayout } from '@/components/explore';
import { serverGet } from '@/lib/server-api';
import type { Group, People, Post } from '@/lib/types';

/**
 * SSR (Ahmed Alaa · community-service).
 * A community page with its latest posts, rendered on the server for every request so the
 * member count and newest posts are always current.
 */
export const dynamic = 'force-dynamic';

type View = { group: Group; posts: Post[]; people: People };
const load = (slug: string) => serverGet<View>(`/communities/${encodeURIComponent(slug)}`, { ssr: true });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const data = await load((await params).slug);
  return { title: data ? data.group.name : 'Community', description: data?.group.tagline };
}

export default async function CommunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const g = data.group;
  return (
    <ExploreLayout method="SSR" owner="Ahmed Alaa" at={new Date()} eyebrow={g.category} title={g.name} description={g.tagline}>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div>
          <p className="card whitespace-pre-line p-6 text-ink-soft">{g.description}</p>
          <h2 className="mt-8 font-display text-2xl font-medium">Latest posts</h2>
          <ul className="mt-4 space-y-3">
            {data.posts.slice(0, 10).map(p => (
              <li key={p.id} className="card p-4">
                <p className="text-xs uppercase tracking-wide text-faint">{p.kind}{p.eventAt ? ` · ${new Date(p.eventAt).toUTCString().slice(0, 22)}` : ''}</p>
                <p className="mt-1 font-medium">{p.title}</p>
                <p className="mt-1 line-clamp-3 text-sm text-ink-soft">{p.body}</p>
                <p className="mt-2 text-xs text-faint">{data.people[p.authorId]?.name ?? 'Member'} · {p.replyCount} replies</p>
              </li>
            ))}
            {!data.posts.length && <li className="text-muted">No posts yet.</li>}
          </ul>
        </div>
        <aside className="card h-fit space-y-2 p-6 text-sm">
          <p><strong>{g.memberCount}</strong> members</p>
          <p><strong>{g.postCount}</strong> posts</p>
          <Link href={`/communities/${g.slug}`} className="block pt-2 font-medium text-brand-600 hover:underline">Open in the app to join and post →</Link>
        </aside>
      </div>
    </ExploreLayout>
  );
}
