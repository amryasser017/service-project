import Link from 'next/link';
import { ExploreLayout, Unavailable } from '@/components/explore';
import { serverGet } from '@/lib/server-api';
import type { Group, Paged } from '@/lib/types';

/**
 * ISR (Ahmed Alaa · community-service).
 * The list of communities is the same for every visitor and changes rarely: static HTML,
 * regenerated in the background at most every 60 seconds.
 */
export const revalidate = 60;
export const metadata = { title: 'Communities' };

export default async function CommunitiesPage() {
  const data = await serverGet<Paged<Group>>('/communities?pageSize=24', { revalidate: 60 });
  return (
    <ExploreLayout method="ISR" owner="Ahmed Alaa" at={new Date()} eyebrow="Communities" title="Learn together in communities"
      description="Groups around a subject, with discussions, resources and live study sessions.">
      {!data ? <Unavailable what="community list" /> : (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map(g => (
            <li key={g.id} className="card flex flex-col gap-2 p-5">
              <p className="text-xs uppercase tracking-wide text-faint">{g.category}</p>
              <Link href={`/explore/communities/${g.slug}`} className="font-medium hover:underline">{g.name}</Link>
              <p className="text-sm text-ink-soft">{g.tagline}</p>
              <p className="mt-auto text-xs text-faint">{g.memberCount} members · {g.postCount} posts</p>
            </li>
          ))}
        </ul>
      )}
    </ExploreLayout>
  );
}
