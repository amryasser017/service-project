import Link from 'next/link';
import { Chips, ExploreLayout, Initials, Unavailable } from '@/components/explore';
import { serverGet } from '@/lib/server-api';
import type { MentorProfile, Person } from '@/lib/types';

/**
 * ISR (Amr Yasser · profile-service + mentorship-service).
 * The mentor directory changes slowly, so the page is served as static HTML and Next.js
 * regenerates it in the background at most once every 60 seconds.
 */
export const revalidate = 60;
export const metadata = { title: 'Mentors' };

type MentorRow = Person & { mentorProfile: MentorProfile };

export default async function MentorsPage() {
  const data = await serverGet<{ items: MentorRow[]; total: number }>('/mentors?pageSize=24', { revalidate: 60 });
  return (
    <ExploreLayout method="ISR" owner="Amr Yasser" at={new Date()} eyebrow="Mentorship" title="Mentors who are ready to help"
      description="Experienced members who volunteer their time. Open a profile to see their skills and reviews.">
      {!data ? <Unavailable what="mentor list" /> : (
        <>
          <p className="mb-4 text-sm text-muted">{data.total} mentors</p>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map(m => (
              <li key={m.userId} className="card flex flex-col gap-3 p-5">
                <div className="flex items-center gap-3">
                  <Initials name={m.name} hue={m.avatarHue} />
                  <div className="min-w-0">
                    <Link href={`/explore/people/${m.userId}`} className="font-medium hover:underline">{m.name}</Link>
                    <p className="truncate text-sm text-muted">{m.headline}</p>
                  </div>
                </div>
                <p className="line-clamp-3 text-sm text-ink-soft">{m.mentorProfile.bio}</p>
                <Chips items={m.mentorProfile.expertise.slice(0, 4)} />
                <p className="mt-auto text-xs text-faint">{m.mentorProfile.availability || 'Flexible'} · {m.mentorProfile.format.replace('_', ' ')}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </ExploreLayout>
  );
}
