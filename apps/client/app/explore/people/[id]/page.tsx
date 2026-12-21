import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Chips, ExploreLayout, Initials } from '@/components/explore';
import { serverGet } from '@/lib/server-api';
import type { Profile } from '@/lib/types';

/**
 * SSR (Amr Yasser · profile-service).
 * A member's public profile is built on the server for every request, so it is always up to date
 * (new skills, new reviews) and search engines and link previews receive the full HTML.
 */
export const dynamic = 'force-dynamic';

type ProfileView = { profile: Profile; contributions: { experiences: number; problems: number; acceptedSolutions: number; likesReceived: number }; reviews: { completedSessions: number; mentees: number } };

async function load(id: string) {
  return serverGet<ProfileView>(`/profiles/${encodeURIComponent(id)}`, { ssr: true });
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const data = await load((await params).id);
  return { title: data ? data.profile.name : 'Member' };
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await load(id);
  if (!data) notFound();
  const p = data.profile;
  return (
    <ExploreLayout method="SSR" owner="Amr Yasser" at={new Date()} eyebrow={p.careerStage.replace('_', ' ')} title={p.name} description={p.headline}>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <div className="card flex items-start gap-4 p-6">
            <Initials name={p.name} hue={p.avatarHue} size={64} />
            <div>
              <p className="text-ink-soft">{p.bio || 'No bio yet.'}</p>
              <p className="mt-2 text-sm text-muted">{[p.location, `${p.yearsExperience} years of experience`, p.languages.join(', ')].filter(Boolean).join(' · ')}</p>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-display text-xl font-medium">Can teach</h2>
            <ul className="mt-3 space-y-2">{p.skillsOffered.map(s => <li key={s.id}><strong>{s.name}</strong> <span className="text-sm text-muted">· {s.level} · {s.category}</span></li>)}</ul>
            {!p.skillsOffered.length && <p className="mt-2 text-muted">Nothing listed yet.</p>}
            <h2 className="mt-6 font-display text-xl font-medium">Wants to learn</h2>
            <div className="mt-3"><Chips items={p.skillsWanted.map(s => s.name)} /></div>
          </div>
        </div>
        <aside className="card h-fit space-y-3 p-6 text-sm">
          <p><strong>{data.contributions.experiences}</strong> experiences shared</p>
          <p><strong>{data.contributions.acceptedSolutions}</strong> accepted solutions</p>
          <p><strong>{data.reviews.completedSessions}</strong> completed sessions</p>
          {p.mentor.enabled && <p className="rounded-lg bg-brand-50 p-3 text-brand-700">Mentor · {p.mentor.expertise.join(', ')}</p>}
          <Link href={`/people/${p.userId}`} className="block pt-2 font-medium text-brand-600 hover:underline">Open in the app to message or request an exchange →</Link>
        </aside>
      </div>
    </ExploreLayout>
  );
}
