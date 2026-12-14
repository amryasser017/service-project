'use client';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  LayoutDashboard, Sparkles, BookOpenText, LifeBuoy, GraduationCap, UsersRound, MessagesSquare, Repeat2,
  Wallet, UserRound, Shield, Bell, Menu, X, LogOut, Settings, Contact, Compass, Coins, ChevronDown,
} from 'lucide-react';
import { useAuth, useRealtime } from './providers';
import { Avatar, ButtonLink } from './ui';
import { Logo } from './logo';

const DISCOVER = [
  { href: '/skills', label: 'Explore skills', icon: Sparkles },
  { href: '/experiences', label: 'Experience Legacy', icon: BookOpenText },
  { href: '/problems', label: 'Problems', icon: LifeBuoy },
  { href: '/mentors', label: 'Mentors', icon: GraduationCap },
  { href: '/communities', label: 'Communities', icon: UsersRound },
  { href: '/people', label: 'People', icon: Contact },
];
const MINE = [
  { href: '/messages', label: 'Messages', icon: MessagesSquare, badge: 'messages' as const },
  { href: '/exchanges', label: 'My exchanges', icon: Repeat2 },
  { href: '/mentorship', label: 'Mentorship', icon: GraduationCap },
  { href: '/wallet', label: 'Credits wallet', icon: Wallet },
  { href: '/profile', label: 'My profile & skills', icon: UserRound },
];

function NavLink({ href, label, icon: Icon, badge, onClick }: { href: string; label: string; icon: typeof Sparkles; badge?: number; onClick?: () => void }) {
  const path = usePathname();
  const active = path === href || (href !== '/' && path.startsWith(`${href}/`)) || (href === '/dashboard' && path === '/dashboard');
  return (
    <Link href={href} onClick={onClick} aria-current={active ? 'page' : undefined}
      className={clsx('group flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium transition-colors',
        active ? 'bg-brand-800 text-white' : 'text-ink-soft hover:bg-ink/[0.045] hover:text-ink')}>
      <Icon className={clsx('size-[18px] shrink-0', active ? 'text-brand-200' : 'text-faint group-hover:text-brand-600')} aria-hidden />
      <span className="flex-1">{label}</span>
      {!!badge && <span className={clsx('min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5', active ? 'bg-legacy-300 text-ink' : 'bg-brand-700 text-white')}>{badge > 99 ? '99+' : badge}</span>}
    </Link>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { session } = useAuth();
  const { unreadMessages } = useRealtime();
  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-6 overflow-y-auto px-3 pb-6 pt-2 scrollbar-thin">
      {session && <div className="space-y-0.5"><NavLink href="/dashboard" label="Dashboard" icon={LayoutDashboard} onClick={onNavigate} /></div>}
      <div className="space-y-0.5">
        <p className="eyebrow px-3 pb-1.5 !text-faint">Discover</p>
        {DISCOVER.map(i => <NavLink key={i.href} {...i} onClick={onNavigate} />)}
      </div>
      {session ? (
        <div className="space-y-0.5">
          <p className="eyebrow px-3 pb-1.5 !text-faint">Your space</p>
          {MINE.map(i => <NavLink key={i.href} {...i} badge={i.badge ? unreadMessages : undefined} onClick={onNavigate} />)}
          {session.account.role === 'admin' && <NavLink href="/admin" label="Administration" icon={Shield} onClick={onNavigate} />}
        </div>
      ) : (
        <div className="mx-1 rounded-2xl border border-line bg-surface p-4">
          <p className="font-display text-lg leading-snug">Everyone has something to teach.</p>
          <p className="mt-1 text-[13px] text-muted">Join to exchange skills, find mentors and share your experience.</p>
          <ButtonLink href="/register" size="sm" className="mt-3 w-full">Join SkillBridge</ButtonLink>
          <Link href="/login" className="mt-2 block text-center text-[13px] font-medium text-brand-700 hover:underline">Sign in</Link>
        </div>
      )}
      <div className="mt-auto px-3 text-[12px] leading-relaxed text-faint">
        <Link href="/about" className="hover:text-ink">About</Link> · <Link href="/how-it-works" className="hover:text-ink">How it works</Link>
        <p className="mt-1 font-display italic">Knowledge grows when it moves.</p>
      </div>
    </nav>
  );
}

function UserMenu() {
  const { session, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  if (!session) return null;
  const p = session.profile;
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 hover:bg-ink/5">
        <Avatar name={session.account.name} hue={p?.avatarHue} size={32} />
        <span className="hidden text-sm font-medium md:inline">{session.account.name.split(' ')[0]}</span>
        <ChevronDown className="size-4 text-faint" aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-40 w-60 animate-pop rounded-2xl border border-line bg-surface p-1.5 shadow-pop">
          <div className="px-3 py-2.5">
            <p className="text-sm font-semibold">{session.account.name}</p>
            <p className="truncate text-xs text-muted">{session.account.email}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          {[{ href: `/people/${session.account.id}`, label: 'View public profile', icon: UserRound }, { href: '/profile', label: 'Edit profile & skills', icon: Compass }, { href: '/settings', label: 'Settings', icon: Settings }].map(i => (
            <Link key={i.href} href={i.href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-ink/5 hover:text-ink"><i.icon className="size-4 text-faint" />{i.label}</Link>
          ))}
          <button role="menuitem" onClick={logout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-600 hover:bg-danger-50"><LogOut className="size-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children, requireAuth, requireAdmin }: { children: ReactNode; requireAuth?: boolean; requireAdmin?: boolean }) {
  const { session, ready } = useAuth();
  const { unreadNotifications, connected } = useRealtime();
  const [drawer, setDrawer] = useState(false);
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (!ready) return;
    if ((requireAuth || requireAdmin) && !session) router.replace(`/login?next=${encodeURIComponent(path)}`);
    else if (requireAdmin && session?.account.role !== 'admin') router.replace('/dashboard');
  }, [ready, session, requireAuth, requireAdmin, router, path]);
  useEffect(() => setDrawer(false), [path]);

  const blocked = (requireAuth || requireAdmin) && (!ready || !session || (requireAdmin && session.account.role !== 'admin'));

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-paper lg:flex">
        <div className="flex h-16 items-center px-6"><Logo href={session ? '/dashboard' : '/'} /></div>
        <Sidebar />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={() => setDrawer(false)} aria-hidden />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-fade-in flex-col bg-paper shadow-pop">
            <div className="flex h-16 items-center justify-between px-5"><Logo /><button aria-label="Close menu" onClick={() => setDrawer(false)} className="rounded-lg p-2 hover:bg-ink/5"><X className="size-5" /></button></div>
            <Sidebar onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <button className="rounded-lg p-2 hover:bg-ink/5 lg:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu className="size-5" /></button>
          <div className="lg:hidden"><Logo href={session ? '/dashboard' : '/'} /></div>
          <div className="flex-1" />
          {session ? (
            <div className="flex items-center gap-1.5 sm:gap-3">
              <span className={clsx('hidden items-center gap-1.5 text-xs sm:flex', connected ? 'text-brand-600' : 'text-faint')} title={connected ? 'Live updates connected' : 'Reconnecting…'}>
                <span className={clsx('size-1.5 rounded-full', connected ? 'bg-brand-400' : 'bg-line-strong')} />{connected ? 'Live' : 'Offline'}
              </span>
              <Link href="/wallet" className="flex items-center gap-1.5 rounded-full border border-legacy-200 bg-legacy-50 px-3 py-1.5 text-sm font-semibold text-legacy-700 hover:bg-legacy-100" aria-label={`${session.wallet?.balance ?? 0} credits available`}>
                <Coins className="size-4" aria-hidden /><span className="tabular-nums">{session.wallet?.balance ?? 0}</span><span className="hidden font-normal sm:inline">credits</span>
              </Link>
              <Link href="/notifications" className="relative rounded-xl p-2 text-ink-soft hover:bg-ink/5 hover:text-ink" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}>
                <Bell className="size-5" />
                {unreadNotifications > 0 && <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-legacy-400 px-1 text-[10px] font-bold leading-4 text-ink">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
              </Link>
              <UserMenu />
            </div>
          ) : ready ? (
            <div className="flex items-center gap-2"><ButtonLink href="/login" variant="ghost" size="sm">Sign in</ButtonLink><ButtonLink href="/register" size="sm">Join free</ButtonLink></div>
          ) : null}
        </header>
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {blocked ? <div className="flex justify-center py-24" aria-busy="true"><span className="size-6 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" /></div> : <div className="animate-fade-up">{children}</div>}
        </main>
      </div>
    </div>
  );
}
