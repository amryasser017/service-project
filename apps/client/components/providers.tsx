'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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

// ---------------------------------------------------------------- Realtime: notifications over SSE
// Server-Sent Events (Shady's real-time feature): one EventSource to the API Gateway, which pipes
// the stream from notification-service. The browser reconnects automatically when the stream ends
// (serverless functions end it about every 50 s) and resumes from the last event id.
interface RealtimeState {
  connected: boolean; unreadNotifications: number; unreadMessages: number;
  setUnreadNotifications: (n: number) => void; refreshUnread: () => void;
}
const RtCtx = createContext<RealtimeState>({ connected: false, unreadNotifications: 0, unreadMessages: 0, setUnreadNotifications: () => {}, refreshUnread: () => {} });
export const useRealtime = () => useContext(RtCtx);
/** Fired on window whenever the SSE stream delivers new notifications (the notifications page listens). */
export const NOTIFICATIONS_EVENT = 'skillbridge:notifications';

function RealtimeProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const toast = useToast();
  const [connected, setConnected] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const toastRef = useRef(toast); toastRef.current = toast;

  const refreshUnread = useCallback(() => {
    if (!tokenStore.get()) return;
    api<{ total: number }>('/conversations/unread').then(r => setUnreadMessages(r.total)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) { setConnected(false); setUnreadNotifications(0); return; }
    refreshUnread();
    const es = new EventSource(`${API_URL}/notifications/stream?access_token=${encodeURIComponent(token)}`);
    let first = true;
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false); // EventSource retries by itself
    es.addEventListener('notifications', ev => {
      const data = JSON.parse((ev as MessageEvent<string>).data) as { items: Notification[]; unread: number };
      setUnreadNotifications(data.unread);
      if (data.items.length) {
        if (!first) for (const n of data.items) toastRef.current('info', n.title);
        window.dispatchEvent(new CustomEvent(NOTIFICATIONS_EVENT, { detail: data.items }));
      }
      first = false;
    });
    window.addEventListener('focus', refreshUnread);
    return () => { es.close(); window.removeEventListener('focus', refreshUnread); };
  }, [token, refreshUnread]);

  return <RtCtx.Provider value={{ connected, unreadNotifications, unreadMessages, setUnreadNotifications, refreshUnread }}>{children}</RtCtx.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  return <ToastProvider><AuthProvider><RealtimeProvider>{children}</RealtimeProvider></AuthProvider></ToastProvider>;
}
