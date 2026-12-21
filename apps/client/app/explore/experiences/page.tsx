import Link from 'next/link';
import { Chips, ExploreLayout, Unavailable } from '@/components/explore';
import { serverGet } from '@/lib/server-api';
import type { Experience, Paged } from '@/lib/types';

/**
 * ISR (Shady Hany · knowledge-service).
 * The newest shared experiences. Served as static HTML for speed and regenerated in the
 * background at most every 60 seconds, so new posts appear within a minute.
 */
export const revalidate = 60;
export const metadata = { title: 'Shared experiences' };

export default async function ExperiencesPage() {
  const data = await serverGet<Paged<Experience>>('/experiences?pageSize=18&sort=recent', { revalidate: 60 });
  return (
    <ExploreLayout method="ISR" owner="Shady Hany" at={new Date()} eyebrow="Knowledge" title="Experiences shared by the community"
      description="Real situations, what people tried and the lessons they learned.">
      {!data ? <Unavailable what="experience list" /> : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map(e => (
            <li key={e.id} className="card flex flex-col gap-2 p-5">
              <p className="text-xs uppercase tracking-wide text-faint">{e.category}</p>
              <Link href={`/explore/experiences/${e.id}`} className="line-clamp-2 font-medium hover:underline">{e.title}</Link>
              <p className="line-clamp-3 text-sm text-ink-soft">{e.summary}</p>
              <Chips items={e.tags.slice(0, 4)} />
              <p className="mt-auto text-xs text-faint">by {data.people?.[e.authorId]?.name ?? 'a member'} · {e.likeCount} likes · {e.commentCount} comments</p>
            </li>
          ))}
        </ul>
      )}
    </ExploreLayout>
  );
}
