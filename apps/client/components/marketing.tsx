'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import { Logo } from './logo';
import { ButtonLink } from './ui';
import { useAuth } from './providers';

const LINKS = [
  { href: '/how-it-works', label: 'How it works' },
  { href: '/experiences', label: 'Experience Legacy' },
  { href: '/skills', label: 'Explore skills' },
  { href: '/mentors', label: 'Mentors' },
  { href: '/explore', label: 'Explore' },
  { href: '/about', label: 'About' },
];

export function MarketingShell({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
          <Logo />
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-7 text-[14px] font-medium text-ink-soft lg:flex">
            {LINKS.map(l => <Link key={l.href} href={l.href} className="transition-colors hover:text-ink">{l.label}</Link>)}
          </nav>
          <div className="ml-auto hidden items-center gap-2 sm:flex">
            {session ? <ButtonLink href="/dashboard" size="sm">Open dashboard</ButtonLink> : <>
              <ButtonLink href="/login" variant="ghost" size="sm">Sign in</ButtonLink>
              <ButtonLink href="/register" size="sm">Join free</ButtonLink>
            </>}
          </div>
          <button className="ml-auto rounded-lg p-2 hover:bg-ink/5 sm:ml-0 lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        </div>
        {open && (
          <nav className="animate-fade-in border-t border-line bg-paper px-5 py-4 lg:hidden">
            {LINKS.map(l => <Link key={l.href} href={l.href} className="block rounded-lg px-2 py-2.5 font-medium" onClick={() => setOpen(false)}>{l.label}</Link>)}
            <div className="mt-3 flex gap-2">{session ? <ButtonLink href="/dashboard" className="flex-1">Dashboard</ButtonLink> : <><ButtonLink href="/login" variant="secondary" className="flex-1">Sign in</ButtonLink><ButtonLink href="/register" className="flex-1">Join free</ButtonLink></>}</div>
          </nav>
        )}
      </header>
      <main>{children}</main>
      <Footer />
    </div>
  );
}

function Footer() {
  const cols = [
    { title: 'Platform', links: [['Explore skills', '/skills'], ['Experience Legacy', '/experiences'], ['Problems', '/problems'], ['Mentors', '/mentors'], ['Communities', '/communities']] },
    { title: 'SkillBridge', links: [['About', '/about'], ['How it works', '/how-it-works'], ['Explore', '/explore'], ['Guides', '/guides/credits'], ['Join', '/register'], ['Sign in', '/login']] },
  ];
  return (
    <footer className="border-t border-line bg-brand-900 text-white/80">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm font-display text-xl leading-snug text-white">No experience should become useless because someone retired.</p>
          <p className="mt-3 max-w-sm text-sm text-white/60">A community for exchanging skills, preserving experience and learning across generations.</p>
        </div>
        {cols.map(c => (
          <div key={c.title}>
            <p className="eyebrow !text-legacy-300">{c.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">{c.links.map(([l, h]) => <li key={h}><Link href={h!} className="hover:text-white">{l}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1200px] px-5 py-5 text-xs text-white/50 sm:px-8">© {new Date().getFullYear()} SkillBridge · Built as a service-oriented system · Knowledge grows when it moves.</p>
      </div>
    </footer>
  );
}
