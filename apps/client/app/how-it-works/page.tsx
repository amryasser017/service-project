import { ArrowLeftRight, BookOpenText, Coins, GraduationCap, LifeBuoy, MessagesSquare, UserPlus, Sparkles } from 'lucide-react';
import { MarketingShell } from '@/components/marketing';
import { ButtonLink } from '@/components/ui';

export const metadata = { title: 'How it works' };

const STEPS = [
  { icon: UserPlus, t: 'Create your profile', d: 'Tell people your career stage and fields. Add skills you can teach and skills you want to learn. You receive 3 starter credits.' },
  { icon: Sparkles, t: 'Get matched', d: 'SkillBridge suggests people who teach what you want and want what you teach. Reciprocal matches can swap directly.' },
  { icon: ArrowLeftRight, t: 'Request an exchange', d: 'Choose a direct swap or a credit session (1 credit per hour). Credits are reserved, not spent, until the session happens.' },
  { icon: MessagesSquare, t: 'Meet and talk', d: 'Every exchange and mentorship has a private live chat. Agree on time, place and goals.' },
  { icon: Coins, t: 'Confirm and earn', d: 'When both people confirm the session took place, credits move to the teacher. Then you review each other.' },
];
const MORE = [
  { icon: BookOpenText, t: 'Experience Legacy', d: 'Write experiences and case studies with a simple structure: situation, challenge, approach, lessons and advice. Attach a video, audio note, images or a document.' },
  { icon: LifeBuoy, t: 'Problems', d: 'Publish a real problem with context and what you tried. People answer, share related experiences, and you mark the solution. The helper earns a contribution credit.' },
  { icon: GraduationCap, t: 'Mentorship', d: 'Request a mentor for a topic and goals. Mentors accept, schedule sessions and receive feedback. Reverse mentorship is a first-class option.' },
];

export default function HowItWorks() {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-[1100px] px-5 py-20 sm:px-8">
        <p className="eyebrow">How it works</p>
        <h1 className="mt-3 max-w-3xl font-display text-5xl font-medium leading-[1.08]">From &ldquo;I know this&rdquo; to &ldquo;someone learned it&rdquo; in five steps</h1>
        <ol className="relative mt-14 space-y-4">
          {STEPS.map((s, i) => (
            <li key={s.t} className="card flex gap-5 p-6">
              <div className="flex flex-col items-center"><span className="flex size-11 items-center justify-center rounded-xl bg-brand-800 text-brand-100"><s.icon className="size-5" /></span></div>
              <div><p className="font-mono text-xs text-faint">Step {i + 1}</p><h2 className="mt-0.5 font-display text-2xl font-medium">{s.t}</h2><p className="mt-1.5 text-muted">{s.d}</p></div>
            </li>
          ))}
        </ol>
        <h2 className="mt-20 font-display text-3xl font-medium">Beyond one-to-one exchanges</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {MORE.map(m => (<div key={m.t} className="card p-6"><m.icon className="size-6 text-legacy-500" /><h3 className="mt-4 font-display text-xl font-medium">{m.t}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{m.d}</p></div>))}
        </div>
        <div className="mt-12 rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
          <p className="font-medium text-ink">About the AI assistant</p>
          <p className="mt-1">AI is optional and only runs when you press an &ldquo;Assist&rdquo; button: it can suggest a clearer structure, tags and categories for your writing, or a learning path. You always review and edit before anything is published. Everything works without it.</p>
        </div>
        <div className="mt-12 flex gap-3"><ButtonLink href="/register" size="lg">Get started</ButtonLink><ButtonLink href="/skills" size="lg" variant="secondary">Browse skills</ButtonLink></div>
      </section>
    </MarketingShell>
  );
}
