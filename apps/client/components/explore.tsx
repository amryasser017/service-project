// Server components shared by the /explore pages (rendered on the server, no client JavaScript).
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MarketingShell } from './marketing';
import { RenderBadge } from './render-badge';

export function ExploreLayout({ method, owner, at, eyebrow, title, description, children }: {
  method: 'SSR' | 'ISR' | 'SSG'; owner: string; at?: Date; eyebrow: string; title: string; description?: string; children: ReactNode;
}) {
  return (
    <MarketingShell>
      <section className="mx-auto max-w-[1100px] px-5 py-12 sm:px-8">
        <nav className="mb-4 text-sm text-muted"><Link href="/explore" className="hover:text-ink">Explore</Link></nav>
        <RenderBadge method={method} owner={owner} at={at} />
        <p className="eyebrow mt-6">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl font-medium leading-tight">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-lg text-ink-soft">{description}</p>}
        <div className="mt-8">{children}</div>
      </section>
    </MarketingShell>
  );
}

export function Initials({ name, hue = 170, size = 44 }: { name: string; hue?: number; size?: number }) {
  const letters = name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-medium text-white"
      style={{ width: size, height: size, background: `hsl(${hue} 45% 42%)`, fontSize: size / 2.6 }}>{letters}</span>
  );
}

export function Unavailable({ what }: { what: string }) {
  return <p className="card p-6 text-muted">The {what} could not be loaded right now. This page will try again on the next request.</p>;
}

export function Chips({ items }: { items: string[] }) {
  return <div className="flex flex-wrap gap-1.5">{items.map(t => <span key={t} className="rounded-full bg-ink/5 px-2.5 py-0.5 text-xs text-ink-soft">{t}</span>)}</div>;
}
