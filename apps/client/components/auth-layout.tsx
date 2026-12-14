import type { ReactNode } from 'react';
import { Logo } from './logo';

export function AuthLayout({ title, subtitle, children, aside }: { title: string; subtitle: ReactNode; children: ReactNode; aside: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-4xl font-medium">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-brand-900 lg:block">
        <div className="absolute inset-0 opacity-60" style={{ backgroundImage: 'linear-gradient(to right, rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.05) 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
        <svg viewBox="0 0 400 220" className="absolute -bottom-10 left-1/2 w-[130%] -translate-x-1/2" aria-hidden>
          <path d="M20 215a180 180 0 0 1 360 0" fill="none" stroke="#7DD3C0" strokeWidth="18" strokeLinecap="round" opacity="0.16" />
          <path d="M110 215a90 90 0 0 1 180 0" fill="none" stroke="#F0B354" strokeWidth="18" strokeLinecap="round" opacity="0.3" />
        </svg>
        <div className="relative flex h-full flex-col justify-center px-16 text-white">{aside}</div>
      </div>
    </div>
  );
}
