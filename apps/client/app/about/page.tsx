import { MarketingShell } from '@/components/marketing';
import { ButtonLink } from '@/components/ui';

export const metadata = { title: 'About' };

const PRINCIPLES = [
  ['Knowledge should never be lost', 'Every person carries experience that could help someone else. We give it a lasting, structured home.'],
  ['Skills can be exchanged, not just purchased', 'Credits reward contribution. You can learn without paying money, and teach without becoming a business.'],
  ['Learn from every generation', 'Wisdom flows forward through mentorship and backwards through reverse mentorship. Both are valued equally.'],
  ['Experience is more valuable when shared', 'Mistakes, lessons and practical solutions are often worth more than theory. We make them easy to find.'],
  ['Collaboration creates better knowledge', 'Real problems, discussed openly by people with relevant experience, produce answers no one person had.'],
];

export default function About() {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-[900px] px-5 py-20 sm:px-8">
        <p className="eyebrow">About SkillBridge</p>
        <h1 className="mt-3 font-display text-5xl font-medium leading-[1.08]">Knowledge grows when it moves.</h1>
        <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink-soft">
          <p>People spend years developing skills, solving real-world problems and learning from mistakes. Much of that knowledge is never written down. It disappears when someone changes jobs, retires, or simply stops sharing it.</p>
          <p>At the same time, millions of people want to learn but cannot afford courses or professional training. SkillBridge addresses both problems in one community: people teach, learn, exchange, preserve and share what they know.</p>
          <p className="font-display text-2xl italic text-brand-700">No experience should become useless because a person has retired. No valuable skill should stay out of reach because someone cannot afford it. And no one should feel they have nothing to contribute.</p>
        </div>
      </section>
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8">
          <h2 className="font-display text-3xl font-medium">Our five principles</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-2">
            {PRINCIPLES.map(([t, d], i) => (
              <li key={t} className="flex gap-5">
                <span className="font-display text-4xl font-medium text-legacy-400">0{i + 1}</span>
                <div><h3 className="text-lg font-semibold">{t}</h3><p className="mt-1 text-muted">{d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="mx-auto max-w-[900px] px-5 py-20 text-center sm:px-8">
        <h2 className="font-display text-3xl font-medium">Everyone has something to teach and something to learn.</h2>
        <div className="mt-8 flex justify-center gap-3"><ButtonLink href="/register" size="lg">Join SkillBridge</ButtonLink><ButtonLink href="/how-it-works" size="lg" variant="secondary">How it works</ButtonLink></div>
      </section>
    </MarketingShell>
  );
}
