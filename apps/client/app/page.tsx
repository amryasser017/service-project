'use client';
import Link from 'next/link';
import { ArrowRight, ArrowLeftRight, BookOpenText, Coins, GraduationCap, LifeBuoy, Repeat2, Sparkles, Users, PlayCircle, HeartHandshake, Quote, Check } from 'lucide-react';
import { MarketingShell } from '@/components/marketing';
import { Avatar, Badge, ButtonLink } from '@/components/ui';
import { useApi } from '@/lib/hooks';

type Stats = { members: number; mentors: number; skills: number; experiences: number; problemsSolved: number; exchangesCompleted: number; communities: number };

const PILLARS = [
  { icon: ArrowLeftRight, title: 'Exchange skills', text: 'Teach what you know, learn what you need. Swap directly or earn Skill Credits and spend them with anyone.', href: '/skills', tone: 'brand' },
  { icon: BookOpenText, title: 'Preserve experience', text: 'Turn decades of practice into structured stories, case studies and recordings that outlive a career.', href: '/experiences', tone: 'legacy' },
  { icon: GraduationCap, title: 'Find mentors', text: 'Structured mentorship with sessions, goals and feedback, in both directions across generations.', href: '/mentors', tone: 'brand' },
  { icon: LifeBuoy, title: 'Solve problems together', text: 'Publish a real problem. Get practical answers and the experiences of people who solved it before.', href: '/problems', tone: 'legacy' },
  { icon: Users, title: 'Learn from every generation', text: 'Retired engineers teach craft. Students teach AI tools. Everybody is a teacher and a learner.', href: '/communities', tone: 'brand' },
] as const;

function HeroVisual() {
  return (
    <div className="relative mx-auto h-[500px] w-full max-w-[520px] select-none" aria-hidden>
      <div className="absolute inset-0 rounded-[2rem] bg-brand-800 bg-grid [background-size:36px_36px]" style={{ backgroundImage: 'linear-gradient(to right, rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.05) 1px, transparent 1px)' }} />
      <svg viewBox="0 0 520 500" className="absolute inset-0 size-full">
        <path d="M70 400a190 190 0 0 1 380 0" fill="none" stroke="#7DD3C0" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 8" />
        <path d="M170 400a90 90 0 0 1 180 0" fill="none" stroke="#F0B354" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="4 8" />
      </svg>
      {/* Experience card */}
      <div className="absolute left-5 top-7 w-[270px] animate-fade-up rounded-2xl bg-surface p-4 shadow-pop [animation-delay:120ms]">
        <div className="flex items-center gap-2.5"><Avatar name="Mahmoud Fahmy" hue={35} size={34} /><div><p className="text-[13px] font-semibold">Eng. Mahmoud Fahmy</p><p className="text-[11px] text-muted">35 years · Manufacturing</p></div></div>
        <p className="mt-3 font-display text-[17px] leading-snug">How we cut scrap by 40% without buying a single machine</p>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted"><PlayCircle className="size-3.5 text-legacy-500" />4 min video · 128 people found it valuable</div>
      </div>
      {/* Swap card */}
      <div className="absolute right-4 top-[150px] w-[250px] animate-fade-up rounded-2xl bg-surface p-4 shadow-pop [animation-delay:260ms]">
        <p className="eyebrow">Direct swap</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-center"><Avatar name="Sara Adel" hue={200} size={36} className="mx-auto" /><p className="mt-1 text-[11px] font-medium">Graphic design</p></div>
          <Repeat2 className="size-5 text-brand-500" />
          <div className="text-center"><Avatar name="Ahmed Nabil" hue={150} size={36} className="mx-auto" /><p className="mt-1 text-[11px] font-medium">Python</p></div>
        </div>
        <p className="mt-3 rounded-lg bg-brand-50 px-2.5 py-1.5 text-center text-[11px] font-medium text-brand-700">Match 92 · a mutual swap</p>
      </div>
      {/* Credits */}
      <div className="absolute left-6 top-[228px] flex animate-fade-up items-center gap-3 rounded-2xl bg-surface px-4 py-3 shadow-pop [animation-delay:400ms]">
        <span className="flex size-9 items-center justify-center rounded-xl bg-legacy-100 text-legacy-600"><Coins className="size-5" /></span>
        <div><p className="text-[13px] font-semibold">+2 Skill Credits</p><p className="text-[11px] text-muted">Taught "Excel for small shops"</p></div>
      </div>
      {/* Reverse mentorship */}
      <div className="absolute bottom-6 right-6 w-[230px] animate-fade-up rounded-2xl border border-white/10 bg-brand-900/90 p-4 text-white shadow-pop backdrop-blur [animation-delay:540ms]">
        <Badge tone="legacy" className="!bg-legacy-300 !text-ink !ring-0">Reverse mentorship</Badge>
        <p className="mt-2 text-[13px] leading-snug text-white/85">Laila (22) is teaching AI tools to Mahmoud (64). He is teaching her plant operations.</p>
      </div>
    </div>
  );
}

export default function Landing() {
  const { data: stats } = useApi<Stats & { updatedAt: string }>('/stats/public');
  const counters = stats ? [
    { n: stats.members, l: 'members' }, { n: stats.experiences, l: 'experiences preserved' }, { n: stats.exchangesCompleted, l: 'exchanges completed' }, { n: stats.communities, l: 'communities' },
  ].filter(c => c.n > 0) : [];

  return (
    <MarketingShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
          <div className="animate-fade-up">
            <Badge tone="legacy" icon={<Sparkles className="size-3.5" />}>Skills exchanged, not sold</Badge>
            <h1 className="mt-6 font-display text-[2.9rem] font-medium leading-[1.04] tracking-[-0.025em] text-ink sm:text-6xl lg:text-[4.1rem]">
              Your experience is someone else&apos;s <em className="text-brand-700">future.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Exchange skills, preserve experience, and learn from people across generations. Because knowledge becomes more valuable when it is shared.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/register" size="lg" icon={<ArrowRight className="size-4" />} className="flex-row-reverse">Start learning</ButtonLink>
              <ButtonLink href="/register?intent=teach" size="lg" variant="secondary">Share your skills</ButtonLink>
            </div>
            {counters.length > 0 && (
              <dl className="mt-12 grid max-w-lg grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-4">
                {counters.map(c => (<div key={c.l}><dt className="sr-only">{c.l}</dt><dd className="font-display text-3xl font-medium tabular-nums">{c.n}</dd><p className="text-xs leading-tight text-muted">{c.l}</p></div>))}
              </dl>
            )}
          </div>
          <HeroVisual />
        </div>
      </section>

      {/* Pillars */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8">
          <div className="max-w-2xl">
            <p className="eyebrow">One ecosystem</p>
            <h2 className="mt-3 font-display text-4xl font-medium leading-tight">Five ways knowledge moves between people</h2>
            <p className="mt-3 text-muted">Not a course marketplace, not a freelancing site, not another social feed. SkillBridge combines what each does best around one idea: everyone has something to teach and something to learn.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PILLARS.map((p, i) => (
              <Link key={p.title} href={p.href} className="card card-hover group flex flex-col p-6" style={{ animationDelay: `${i * 60}ms` }}>
                <span className={`flex size-11 items-center justify-center rounded-xl ${p.tone === 'brand' ? 'bg-brand-50 text-brand-600' : 'bg-legacy-50 text-legacy-600'}`}><p.icon className="size-5" /></span>
                <h3 className="mt-5 font-display text-xl font-medium leading-tight">{p.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{p.text}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-brand-700">Explore <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Credits */}
      <section className="mx-auto max-w-[1200px] px-5 py-24 sm:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Skill Credits</p>
            <h2 className="mt-3 font-display text-4xl font-medium leading-tight">Learning should not depend on what you can afford</h2>
            <p className="mt-4 text-muted">Credits measure contribution, not money. Ahmed teaches Python to Sarah and earns credits. Later he spends them learning UI design from someone else. Nobody needs to be a perfect one-to-one match.</p>
            <ul className="mt-6 space-y-3 text-[15px]">
              {['Every new member starts with 3 credits, so you can learn before you teach.', 'Credits are reserved when you book and released only when both people confirm the session took place.', 'Cancelled or declined sessions refund automatically. Disputes are reviewed by a person.', 'Accepted answers to community problems earn a contribution credit.'].map(t => (
                <li key={t} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand-500" /><span className="text-ink-soft">{t}</span></li>
              ))}
            </ul>
          </div>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-6 py-4"><p className="font-medium">Ahmed&apos;s wallet</p><Badge tone="legacy" icon={<Coins className="size-3.5" />}>5 credits</Badge></div>
            {[
              { t: 'Welcome to SkillBridge: 3 starter credits', a: '+3', c: 'text-brand-600' },
              { t: 'Reserved for "Logo design basics" with Sara', a: '−2', c: 'text-ink' },
              { t: 'Earned for teaching "Python for automation"', a: '+2', c: 'text-brand-600' },
              { t: 'Your answer was accepted as the solution', a: '+1', c: 'text-brand-600' },
              { t: 'Refund: session cancelled by the teacher', a: '+1', c: 'text-brand-600' },
            ].map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-4 border-b border-line px-6 py-3.5 text-sm last:border-0">
                <span className="text-ink-soft">{r.t}</span><span className={`font-mono font-medium tabular-nums ${r.c}`}>{r.a}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Legacy story */}
      <section className="bg-brand-900 text-white">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="eyebrow !text-legacy-300">Experience Legacy</p>
            <h2 className="mt-3 font-display text-4xl font-medium leading-tight">Your knowledge should never be lost</h2>
            <p className="mt-4 text-white/70">An engineer who spent 35 years in manufacturing has solved hundreds of problems no textbook covers. SkillBridge gives that knowledge a permanent, searchable home: structured stories, case studies, and short recordings people can watch directly.</p>
            <p className="mt-4 text-white/70">When someone publishes a problem, similar experiences surface automatically, so a solution found years ago helps someone today.</p>
            <ButtonLink href="/register?intent=legacy" variant="legacy" size="lg" className="mt-8">Preserve your experience</ButtonLink>
          </div>
          <figure className="relative rounded-3xl border border-white/10 bg-white/[0.04] p-8">
            <Quote className="size-8 text-legacy-300" aria-hidden />
            <blockquote className="mt-4 font-display text-2xl leading-snug text-white">&ldquo;I kept a notebook of every breakdown on line 3 for twenty years. Now a young engineer in another city used it to fix the same fault in an afternoon.&rdquo;</blockquote>
            <figcaption className="mt-6 flex items-center gap-3"><Avatar name="Mahmoud Fahmy" hue={35} size={40} /><div><p className="text-sm font-semibold">Eng. Mahmoud Fahmy</p><p className="text-xs text-white/60">Retired production manager · 35 years</p></div></figcaption>
            <div className="mt-8 grid grid-cols-3 gap-3 text-center text-xs text-white/70">
              {['Situation', 'Challenge', 'Lessons'].map(s => <div key={s} className="rounded-xl border border-white/10 px-2 py-3">{s}</div>)}
            </div>
          </figure>
        </div>
      </section>

      {/* Generations */}
      <section className="mx-auto max-w-[1200px] px-5 py-24 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <HeartHandshake className="mx-auto size-9 text-legacy-500" aria-hidden />
          <h2 className="mt-4 font-display text-4xl font-medium leading-tight sm:text-5xl">Every expert was once a beginner. Every beginner has something to teach.</h2>
          <p className="mx-auto mt-5 max-w-2xl text-muted">Traditional mentorship passes practical wisdom forward. Reverse mentorship lets younger members help experienced professionals with modern tools. SkillBridge treats both as equally valuable.</p>
        </div>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[
            { who: 'Students & graduates', give: 'Digital tools, AI, social media, fresh perspectives', get: 'Career guidance, real-world practice, professional networks', hue: 200 },
            { who: 'Working professionals', give: 'Current industry skills and project experience', get: 'Leadership, new technologies, cross-field skills', hue: 150 },
            { who: 'Experienced & retired', give: 'Decades of judgement, craft and lessons learned', get: 'Modern technology, a lasting audience for their knowledge', hue: 35 },
          ].map(g => (
            <div key={g.who} className="card p-6">
              <div className="flex items-center gap-3"><Avatar name={g.who} hue={g.hue} size={38} /><p className="font-display text-lg font-medium">{g.who}</p></div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-brand-600">Teaches</p><p className="mt-1 text-sm text-ink-soft">{g.give}</p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-legacy-600">Learns</p><p className="mt-1 text-sm text-ink-soft">{g.get}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-24 sm:px-8">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[2rem] bg-legacy-50 px-8 py-16 ring-1 ring-legacy-100 sm:px-16">
          <div className="relative max-w-2xl">
            <h2 className="font-display text-4xl font-medium leading-tight">What you know today can change someone&apos;s tomorrow.</h2>
            <p className="mt-4 text-ink-soft">Join in a minute. Add one skill you can teach and one you want to learn, and we will show you who to meet.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register" size="lg">Join SkillBridge</ButtonLink>
              <ButtonLink href="/communities" size="lg" variant="secondary">Explore the community</ButtonLink>
            </div>
          </div>
          <svg viewBox="0 0 200 120" className="absolute -bottom-6 -right-6 hidden w-[380px] opacity-90 md:block" aria-hidden>
            <path d="M10 115a90 90 0 0 1 180 0" fill="none" stroke="#1d8674" strokeWidth="14" strokeLinecap="round" opacity="0.18" />
            <path d="M55 115a45 45 0 0 1 90 0" fill="none" stroke="#e09a35" strokeWidth="14" strokeLinecap="round" opacity="0.35" />
          </svg>
        </div>
      </section>
    </MarketingShell>
  );
}
