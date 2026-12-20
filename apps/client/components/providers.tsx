'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { io, type Socket } from 'socket.io-client';
import { api, API_URL, tokenStore } from '@/lib/api';
import type { Account, Notification, Profile } from '@/lib/types';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

// ---------------------------------------------------------------- Toasts
type Toast = { id: number; kind: 'success' | 'error' | 'info'; text: string };
const ToastCtx = createContext<(kind: Toast['kind'], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t.slice(-3), { id, kind, text }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), kind === 'error' ? 6000 : 4000);
  }, []);
  const Icon = { success: CheckCircle2, error: AlertTriangle, info: Info };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2">
        {toasts.map(t => {
          const I = Icon[t.kind];
          return (
            <div key={t.id} role="status" data-testid={`toast-${t.kind}`} className="pointer-events-auto flex animate-pop items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm shadow-pop">
              <I className={`mt-0.5 size-4 shrink-0 ${t.kind === 'error' ? 'text-danger-500' : t.kind === 'success' ? 'text-brand-500' : 'text-legacy-500'}`} aria-hidden />
              <p className="flex-1 text-ink-soft">{t.text}</p>
              <button aria-label="Dismiss" onClick={() => setToasts(x => x.filter(y => y.id !== t.id))} className="text-faint hover:text-ink"><X className="size-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------------------------------------------------------------- Auth
interface Session { account: Account; profile: Profile | null; wallet: { balance: number; held: number } | null }
interface AuthState {
  session: Session | null; ready: boolean; token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void; refresh: () => Promise<void>;
  setBalance: (b: number) => void;
}
const AuthCtx = createContext<AuthState | null>(null);
export function useAuth() { const c = useContext(AuthCtx); if (!c) throw new Error('AuthProvider missing'); return c; }

function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) { setSession(null); return; }
    try { setSession(await api<Session>('/auth/me')); } catch { /* handled by unauthorized event */ }
  }, []);

  useEffect(() => {
    const t = tokenStore.get();
    setToken(t);
    (t ? refresh() : Promise.resolve()).finally(() => setReady(true));
    const onUnauthorized = () => { tokenStore.clear(); setToken(null); setSession(null); };
    window.addEventListener('sb:unauthorized', onUnauthorized);
    return () => window.removeEventListener('sb:unauthorized', onUnauthorized);
  }, [refresh]);

  const accept = useCallback(async (r: { token: string }) => {
    tokenStore.set(r.token); setToken(r.token);
    // Give the broker a moment: profile and starter credits are created by events.
    for (let i = 0; i < 6; i++) {
      const s = await api<Session>('/auth/me');
      setSession(s);
      if (s.profile && s.wallet) break;
      await new Promise(res => setTimeout(res, 250));
    }
  }, []);

  const value = useMemo<AuthState>(() => ({
    session, ready, token,
    login: async (email, password) => accept(await api('/auth/login', { body: { email, password } })),
    register: async (name, email, password) => accept(await api('/auth/register', { body: { name, email, password } })),
    logout: () => { tokenStore.clear(); setToken(null); setSession(null); window.location.href = '/'; },
    refresh,
    setBalance: b => setSession(s => (s ? { ...s, wallet: { held: s.wallet?.held ?? 0, balance: b } } : s)),
  }), [session, ready, token, accept, refresh]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

// ---------------------------------------------------------------- Realtime (Socket.IO to the API Gateway)
interface RealtimeState {
  socket: Socket | null; connected: boolean; unreadNotifications: number; unreadMessages: number;
  online: Set<string>; setUnreadNotifications: (n: number) => void; refreshUnread: () => void;
}
const RtCtx = createContext<RealtimeState>({ socket: null, connected: false, unreadNotifications: 0, unreadMessages: 0, online: new Set(), setUnreadNotifications: () => {}, refreshUnread: () => {} });
export const useRealtime = () => useContext(RtCtx);

function RealtimeProvider({ children }: { children: ReactNode }) {
  const { token, setBalance } = useAuth();
  const toast = useToast();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const toastRef = useRef(toast); toastRef.current = toast;

  const refreshUnread = useCallback(() => {
    if (!tokenStore.get()) return;
    api<{ unread: number }>('/notifications', { query: { limit: 1 } }).then(r => setUnreadNotifications(r.unread)).catch(() => {});
    api<{ total: number }>('/conversations/unread').then(r => setUnreadMessages(r.total)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) { setSocket(null); setConnected(false); return; }
    const s = io(API_URL, { auth: { token }, transports: ['websocket', 'polling'] });
    s.on('connect', () => { setConnected(true); refreshUnread(); });
    s.on('disconnect', () => setConnected(false));
    s.on('notification', (n: Notification) => {
      setUnreadNotifications(c => c + 1);
      toastRef.current('info', n.title);
    });
    s.on('message:new', (e: { message: { senderId: string } }) => {
      if (!window.location.pathname.startsWith('/messages')) setUnreadMessages(c => c + 1);
    });
    s.on('wallet:update', (w: { balance: number }) => setBalance(w.balance));
    s.on('presence', (p: { userId: string; online: boolean }) => setOnline(prev => { const n = new Set(prev); if (p.online) n.add(p.userId); else n.delete(p.userId); return n; }));
    setSocket(s);
    return () => { s.disconnect(); };
  }, [token, refreshUnread, setBalance]);

  return <RtCtx.Provider value={{ socket, connected, unreadNotifications, unreadMessages, online, setUnreadNotifications, refreshUnread }}>{children}</RtCtx.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  return <ToastProvider><AuthProvider><RealtimeProvider>{children}</RealtimeProvider></AuthProvider></ToastProvider>;
}
