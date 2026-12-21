import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExploreLayout } from '@/components/explore';

/**
 * SSG: every guide is generated once at build time (generateStaticParams) and served as a
 * plain HTML file from the CDN. The content only changes with a new deployment.
 *   /guides/mentorship        -> Amr Yasser   (mentorship-service, messaging-service)
 *   /guides/sharing-knowledge -> Shady Hany   (knowledge-service, notification-service)
 *   /guides/credits           -> Ahmed Alaa   (exchange-service, wallet-service)
 */
export const dynamic = 'force-static';
export const dynamicParams = false; // any other slug is a 404

const GUIDES = {
  mentorship: {
    owner: 'Amr Yasser', eyebrow: 'Guide · Mentorship', title: 'How mentorship works',
    intro: 'Mentorship connects a person who wants guidance with someone who has walked the same road.',
    steps: [
      ['Find a mentor', 'Browse the mentor directory and open a profile to read their expertise, availability and reviews.'],
      ['Send a request', 'Explain your goal in a few sentences. The mentor accepts or declines, and you are notified either way.'],
      ['Talk and plan', 'A private conversation opens automatically. Messages arrive live (long polling), so you can plan the first session.'],
      ['Meet and give feedback', 'Schedule sessions, meet, then rate the mentorship so others can find good mentors.'],
    ],
    links: [['/explore/mentors', 'Browse mentors (ISR)'], ['/messages', 'Open messages (CSR, live)']],
  },
  'sharing-knowledge': {
    owner: 'Shady Hany', eyebrow: 'Guide · Knowledge', title: 'Sharing what you know',
    intro: 'Your experience can save someone months of trial and error. Here is how to share it well.',
    steps: [
      ['Describe the situation', 'Where were you, what was at stake? Context makes a lesson usable.'],
      ['Explain what you tried', 'Include what failed. Mistakes are often the most valuable part.'],
      ['Write the lessons', 'Two or three clear takeaways. Attach photos, documents or recordings if they help.'],
      ['Follow the conversation', 'You are notified live (Server-Sent Events) when someone comments or likes your experience.'],
    ],
    links: [['/explore/experiences', 'Read experiences (ISR)'], ['/notifications', 'Notifications (CSR, live)']],
  },
  credits: {
    owner: 'Ahmed Alaa', eyebrow: 'Guide · Exchanges', title: 'Credits and skill exchanges',
    intro: 'SkillBridge runs on time, not money. One credit equals one hour of teaching.',
    steps: [
      ['Start with 3 credits', 'Every new member receives starter credits so they can learn before they teach.'],
      ['Request an exchange', 'Pay with credits or offer a direct skill swap. Credits are held safely until the session happens.'],
      ['Watch the status', 'The exchange page checks its status every few seconds (short polling) and updates when the other member responds.'],
      ['Confirm and earn', 'When both members confirm, the teacher receives the credits and can spend them on learning.'],
    ],
    links: [['/explore/communities', 'Browse communities (ISR)'], ['/wallet', 'Your wallet (CSR, live)']],
  },
} as const;

type Slug = keyof typeof GUIDES;

export function generateStaticParams() {
  return Object.keys(GUIDES).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const g = GUIDES[(await params).slug as Slug];
  return { title: g?.title ?? 'Guide' };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = GUIDES[(await params).slug as Slug];
  if (!g) notFound();
  return (
    <ExploreLayout method="SSG" owner={g.owner} at={new Date()} eyebrow={g.eyebrow} title={g.title} description={g.intro}>
      <ol className="grid gap-4 md:grid-cols-2">
        {g.steps.map(([t, d], i) => (
          <li key={t} className="card p-6"><p className="font-display text-3xl text-brand-600">{i + 1}</p><p className="mt-2 font-medium">{t}</p><p className="mt-1 text-ink-soft">{d}</p></li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-4">{g.links.map(([href, label]) => <Link key={href} href={href} className="font-medium text-brand-600 hover:underline">{label} →</Link>)}</div>
    </ExploreLayout>
  );
}
