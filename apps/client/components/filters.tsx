'use client';
import { Search, X } from 'lucide-react';
import clsx from 'clsx';

export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={clsx('relative', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" aria-hidden />
      <input type="search" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="h-11 w-full rounded-xl border border-line-strong bg-surface pl-10 pr-9 text-[15px] placeholder:text-faint hover:border-faint focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/12" />
      {value && <button aria-label="Clear search" onClick={() => onChange('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-faint hover:text-ink"><X className="size-4" /></button>}
    </div>
  );
}

export function Chips<T extends string>({ value, onChange, options, allLabel = 'All' }: { value: T | ''; onChange: (v: T | '') => void; options: { value: T; label: string; count?: number }[]; allLabel?: string }) {
  const all = [{ value: '' as T | '', label: allLabel }, ...options];
  return (
    <div className="flex flex-wrap gap-2">
      {all.map(o => (
        <button key={o.value || 'all'} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={clsx('rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors', value === o.value ? 'border-brand-700 bg-brand-700 text-white' : 'border-line-strong bg-surface text-ink-soft hover:border-faint')}>
          {o.label}{'count' in o && o.count !== undefined && <span className="ml-1.5 opacity-60">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3 text-sm">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-lg border border-line-strong px-3 py-1.5 disabled:opacity-40">Previous</button>
      <span className="text-muted">Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-lg border border-line-strong px-3 py-1.5 disabled:opacity-40">Next</button>
    </nav>
  );
}
