'use client';
import clsx from 'clsx';
import Link from 'next/link';
import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Loader2, X, Star } from 'lucide-react';
import { initials } from '@/lib/format';

export { clsx };

// ---------------------------------------------------------------- Buttons
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'legacy' | 'dark';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]',
  dark: 'bg-ink text-white hover:bg-ink-soft',
  legacy: 'bg-legacy-300 text-ink hover:bg-legacy-400',
  secondary: 'bg-surface text-ink border border-line-strong hover:border-faint hover:bg-paper',
  ghost: 'text-ink-soft hover:bg-ink/5 hover:text-ink',
  danger: 'bg-danger-500 text-white hover:bg-danger-600',
};
const SIZE = { sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg', md: 'h-10 px-4 text-sm gap-2 rounded-xl', lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl' };

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: Variant; size?: keyof typeof SIZE; loading?: boolean; icon?: ReactNode }
export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }, ref) {
  return (
    <button ref={ref} disabled={disabled || loading} className={clsx('inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-[background,border,color,transform] duration-150 active:translate-y-px disabled:opacity-55', VARIANT[variant], SIZE[size], className)} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function ButtonLink({ href, variant = 'primary', size = 'md', className, children, icon }: { href: string; variant?: Variant; size?: keyof typeof SIZE; className?: string; children: ReactNode; icon?: ReactNode }) {
  return <Link href={href} className={clsx('inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors duration-150', VARIANT[variant], SIZE[size], className)}>{icon}{children}</Link>;
}

// ---------------------------------------------------------------- Form fields
export function Field({ label, hint, error, children, htmlFor, optional }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string; optional?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="flex items-baseline justify-between text-[13px] font-medium text-ink">
        {label}{optional && <span className="text-xs font-normal text-faint">Optional</span>}
      </label>
      {children}
      {error ? <p className="text-xs text-danger-500" role="alert">{error}</p> : hint ? <p className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
const inputBase = 'w-full rounded-xl border border-line-strong bg-surface px-3.5 text-[15px] text-ink placeholder:text-faint transition-[border,box-shadow] duration-150 hover:border-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/12 disabled:bg-paper';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={clsx(inputBase, 'h-11', className)} {...p} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={clsx(inputBase, 'min-h-28 py-3 leading-relaxed', className)} {...p} />;
});
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={clsx(inputBase, 'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 stroke=%27%235b6764%27 stroke-width=%272%27%3E%3Cpath d=%27m4 6 4 4 4-4%27/%3E%3C/svg%3E")] bg-[position:right_12px_center] bg-no-repeat pr-10', className)} {...p}>{children}</select>;
}

/** Chips input for tags / languages / expertise. */
export function TagInput({ value, onChange, placeholder, max = 10, id }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number; id?: string }) {
  const add = (raw: string) => {
    const t = raw.trim().replace(/,$/, '');
    if (!t || value.includes(t) || value.length >= max) return;
    onChange([...value, t]);
  };
  return (
    <div className={clsx(inputBase, 'flex min-h-11 flex-wrap items-center gap-1.5 py-1.5')}>
      {value.map(v => (
        <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2 py-1 text-[13px] text-brand-800">
          {v}<button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter(x => x !== v))} className="text-brand-600 hover:text-brand-900"><X className="size-3" /></button>
        </span>
      ))}
      <input id={id} className="min-w-28 flex-1 bg-transparent py-1 text-[15px] outline-none placeholder:text-faint" placeholder={value.length >= max ? '' : placeholder}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(e.currentTarget.value); e.currentTarget.value = ''; } else if (e.key === 'Backspace' && !e.currentTarget.value && value.length) onChange(value.slice(0, -1)); }}
        onBlur={e => { add(e.currentTarget.value); e.currentTarget.value = ''; }} />
    </div>
  );
}

// ---------------------------------------------------------------- Display
export function Avatar({ name, hue = 170, size = 40, className, online }: { name: string; hue?: number; size?: number; className?: string; online?: boolean }) {
  return (
    <span className={clsx('relative inline-flex shrink-0', className)} style={{ width: size, height: size }}>
      <span aria-hidden className="flex size-full items-center justify-center rounded-full font-semibold tracking-tight"
        style={{ background: `oklch(0.93 0.045 ${hue})`, color: `oklch(0.36 0.09 ${hue})`, fontSize: Math.max(11, size * 0.36) }}>
        {initials(name)}
      </span>
      {online !== undefined && <span className={clsx('absolute bottom-0 right-0 rounded-full border-2 border-surface', online ? 'bg-brand-400' : 'bg-line-strong')} style={{ width: size * 0.3, height: size * 0.3 }} aria-label={online ? 'Online' : 'Offline'} />}
    </span>
  );
}

const BADGE = {
  neutral: 'bg-ink/5 text-ink-soft', brand: 'bg-brand-50 text-brand-700 ring-1 ring-brand-100', legacy: 'bg-legacy-50 text-legacy-700 ring-1 ring-legacy-100',
  success: 'bg-success-50 text-success-600', danger: 'bg-danger-50 text-danger-600', outline: 'ring-1 ring-line-strong text-muted',
};
export function Badge({ tone = 'neutral', children, className, icon }: { tone?: keyof typeof BADGE; children: ReactNode; className?: string; icon?: ReactNode }) {
  return <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium', BADGE[tone], className)}>{icon}{children}</span>;
}

export function Card({ className, children, hover, as: As = 'div', id }: { className?: string; children: ReactNode; hover?: boolean; as?: 'div' | 'section' | 'article'; id?: string }) {
  return <As id={id} className={clsx('card', hover && 'card-hover', className)}>{children}</As>;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-medium text-ink sm:text-[2.15rem] sm:leading-tight">{title}</h1>
        {description && <p className="mt-2 text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div data-testid="empty-state" className="flex flex-col items-center rounded-2xl border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">{icon}</div>
      <h3 className="font-display text-xl font-medium text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-danger-500/20 bg-danger-50 px-6 py-10 text-center">
      <p className="font-medium text-danger-600">We could not load this</p>
      <p className="mt-1 text-sm text-ink-soft">{message}</p>
      {onRetry && <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx('animate-pulse rounded-lg bg-ink/[0.06]', className)} />;
}
export function CardSkeletons({ n = 6, className }: { n?: number; className?: string }) {
  return (
    <div className={clsx('grid gap-4 sm:grid-cols-2 xl:grid-cols-3', className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="card space-y-3 p-5"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-2/3" /></div>
      ))}
    </div>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map(i => <Star key={i} style={{ width: size, height: size }} className={i <= Math.round(value) ? 'fill-legacy-300 text-legacy-300' : 'text-line-strong'} aria-hidden />)}
    </span>
  );
}
export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => onChange(i)} className="rounded p-0.5 transition-transform hover:scale-110">
          <Star className={clsx('size-7', i <= value ? 'fill-legacy-300 text-legacy-300' : 'text-line-strong')} />
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { value: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="inline-flex gap-1 rounded-xl border border-line bg-surface p-1">
      {items.map(i => (
        <button key={i.value} role="tab" aria-selected={value === i.value} onClick={() => onChange(i.value)}
          className={clsx('rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors', value === i.value ? 'bg-ink text-white' : 'text-muted hover:text-ink')}>
          {i.label}{i.count !== undefined && <span className={clsx('ml-1.5 text-xs', value === i.value ? 'text-white/70' : 'text-faint')}>{i.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, description, children, wide }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={clsx('relative max-h-[92vh] w-full animate-pop overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-pop sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 id={titleId} className="font-display text-2xl font-medium">{title}</h2>{description && <p className="mt-1 text-sm text-muted">{description}</p>}</div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-faint hover:bg-ink/5 hover:text-ink"><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between text-[13px] text-muted">{label}{icon && <span className="text-brand-500">{icon}</span>}</div>
      <div className="mt-2 font-display text-3xl font-medium tabular-nums text-ink">{value}</div>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  );
}

export function Divider({ label }: { label?: string }) {
  return <div className="flex items-center gap-3 text-xs text-faint"><span className="h-px flex-1 bg-line" />{label}{label && <span className="h-px flex-1 bg-line" />}</div>;
}
