import Link from 'next/link';
import { MarketingShell } from '@/components/marketing';
import { RenderBadge } from '@/components/render-badge';

/** SSG: an index of the pages each team member built, grouped by Next.js rendering method. */
export const dynamic = 'force-static';
export const metadata = { title: 'Explore' };

const TEAM = [
  { name: 'Amr Yasser', id: '242537', services: 'messaging · profile · mentorship · ai', pages: [
    ['CSR', '/messages', 'Chat with live messages (long polling)'],
    ['SSR', '/explore/people/[id]', 'Public member profile', '/explore/mentors'],
    ['ISR', '/explore/mentors', 'Mentor directory'],
    ['SSG', '/guides/mentorship', 'How mentorship works'],
  ] },
  { name: 'Shady Hany', id: '245331', services: 'notification · knowledge · media', pages: [
    ['CSR', '/notifications', 'Live notifications (Server-Sent Events)'],
    ['SSR', '/explore/experiences/[id]', 'One shared experience with comments', '/explore/experiences'],
    ['ISR', '/explore/experiences', 'Latest shared experiences'],
    ['SSG', '/guides/sharing-knowledge', 'Sharing what you know'],
  ] },
  { name: 'Ahmed Alaa', id: '212553', services: 'exchange · wallet · community', pages: [
    ['CSR', '/wallet', 'Wallet and exchange status (short polling)'],
    ['SSR', '/explore/communities/[slug]', 'A community with its latest posts', '/explore/communities'],
    ['ISR', '/explore/communities', 'All communities'],
    ['SSG', '/guides/credits', 'Credits and skill exchanges'],
  ] },
] as const;

export default function ExplorePage() {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-[1100px] px-5 py-12 sm:px-8">
        <RenderBadge method="SSG" owner="Team" />
        <h1 className="mt-6 font-display text-4xl font-medium">Explore SkillBridge</h1>
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">Public pages, each rendered with the Next.js method that suits its data.</p>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {TEAM.map(m => (
            <div key={m.name} className="card p-6">
              <p className="font-medium">{m.name} <span className="text-sm text-faint">· {m.id}</span></p>
              <p className="text-sm text-muted">{m.services}</p>
              <ul className="mt-4 space-y-3">
                {m.pages.map(([method, path, label, via]) => (
                  <li key={path}>
                    <span className="mr-2 inline-block w-10 rounded bg-ink/5 text-center text-xs font-semibold">{method}</span>
                    {path.includes('[') ? <Link href={via ?? '/explore'} className="hover:underline">{label}</Link> : <Link href={path} className="hover:underline">{label}</Link>}
                    <p className="ml-12 font-mono text-xs text-faint">{path}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </MarketingShell>
  );
}
