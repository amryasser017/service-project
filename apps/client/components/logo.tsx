import Link from 'next/link';
import clsx from 'clsx';

/** The SkillBridge mark: two arches, one large and one small, meeting at a shared horizon:
 * two generations, one bridge. The dot is the knowledge that travels over it. */
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
      <rect width="48" height="48" rx="12" fill="#0F463F" />
      <path d="M9 35a15 15 0 0 1 30 0" fill="none" stroke="#7DD3C0" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M17 35a7 7 0 0 1 14 0" fill="none" stroke="#F0B354" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="24" cy="12.6" r="2.4" fill="#F7F6F2" />
    </svg>
  );
}

export function Logo({ href = '/', className, light }: { href?: string; className?: string; light?: boolean }) {
  return (
    <Link href={href} className={clsx('inline-flex items-center gap-2.5', className)} aria-label="SkillBridge home">
      <LogoMark size={30} />
      <span className={clsx('font-display text-[1.35rem] font-semibold tracking-tight', light ? 'text-white' : 'text-ink')}>
        Skill<span className={light ? 'text-legacy-300' : 'text-brand-600'}>Bridge</span>
      </span>
    </Link>
  );
}
