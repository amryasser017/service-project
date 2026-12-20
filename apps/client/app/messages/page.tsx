'use client';
import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCheck, Check, MessagesSquare, Send, Repeat2, GraduationCap, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { useAuth, useRealtime } from '@/components/providers';
import { Avatar, EmptyState, Skeleton, clsx } from '@/components/ui';
import { api } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import type { Conversation, Message, People } from '@/lib/types';

type ListData = { items: Conversation[]; people: People; online: string[] };
type ThreadData = { conversation: Conversation; messages: { items: Message[]; hasMore: boolean }; people: People; online: string[] };

const dayLabel = (iso: string) => {
  const d = new Date(iso); const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
};
const clock = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

function Inbox() {
  const { session } = useAuth();
  const { socket, online, refreshUnread } = useRealtime();
  const params = useSearchParams();
  const router = useRouter();
  const active = params.get('c');
  const me = session!.account.id;
  const [list, setList] = useState<ListData | null>(null);
  const [thread, setThread] = useState<ThreadData | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState<string | null>(null);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(0);

  const loadList = useCallback(() => api<ListData>('/conversations').then(setList).catch(() => setList({ items: [], people: {}, online: [] })), []);
  useEffect(() => { void loadList(); }, [loadList]);

  // Open a conversation: load history, join its live room, mark as read.
  useEffect(() => {
    if (!active) { setThread(null); return; }
    setLoadingThread(true); setTyping(null); setSeenAt(null);
    api<ThreadData>(`/conversations/${active}`).then(t => { setThread(t); setLoadingThread(false); }).catch(() => { setLoadingThread(false); router.replace('/messages'); });
    if (!socket) return;
    socket.emit('conversation:join', active);
    socket.emit('conversation:read', active, () => refreshUnread());
    setList(l => l && ({ ...l, items: l.items.map(c => c.id === active ? { ...c, unreadCount: 0 } : c) }));
    return () => { socket.emit('conversation:leave', active); };
  }, [active, socket, router, refreshUnread]);

  // Live events from the API Gateway's Socket.IO layer.
  useEffect(() => {
    if (!socket) return;
    const onMessage = ({ message, conversation }: { message: Message; conversation: Conversation }) => {
      if (message.conversationId === active) {
        setThread(t => t && !t.messages.items.some(m => m.id === message.id || (message.clientId && m.clientId === message.clientId))
          ? { ...t, messages: { ...t.messages, items: [...t.messages.items, message] } }
          : t && { ...t, messages: { ...t.messages, items: t.messages.items.map(m => message.clientId && m.clientId === message.clientId ? message : m) } });
        if (message.senderId !== me) { socket.emit('conversation:read', active); setTyping(null); }
      }
      setList(l => {
        if (!l) return l;
        const exists = l.items.some(c => c.id === conversation.id);
        if (!exists) { void loadList(); return l; }
        const items = l.items.map(c => c.id === conversation.id ? { ...c, ...conversation, unreadCount: conversation.id === active || message.senderId === me ? 0 : (c.unreadCount ?? 0) + 1 } : c);
        return { ...l, items: items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
      });
    };
    const onTyping = (e: { conversationId: string; name: string }) => {
      if (e.conversationId !== active) return;
      setTyping(e.name?.split(' ')[0] ?? 'Someone');
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(null), 2500);
    };
    const onRead = (e: { conversationId: string; userId: string; at: string }) => { if (e.conversationId === active && e.userId !== me) setSeenAt(e.at); };
    socket.on('message:new', onMessage); socket.on('typing', onTyping); socket.on('conversation:read', onRead);
    return () => { socket.off('message:new', onMessage); socket.off('typing', onTyping); socket.off('conversation:read', onRead); };
  }, [socket, active, me, loadList]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [thread?.messages.items.length, typing]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || !active) return;
    const clientId = crypto.randomUUID();
    const optimistic: Message = { id: clientId, clientId, conversationId: active, senderId: me, body, createdAt: new Date().toISOString(), pending: true };
    setThread(t => t && { ...t, messages: { ...t.messages, items: [...t.messages.items, optimistic] } });
    setText(''); setSeenAt(null);
    const done = (m?: Message, failed?: boolean) => setThread(t => t && { ...t, messages: { ...t.messages, items: t.messages.items.map(x => x.clientId === clientId ? (m ?? { ...x, pending: false, body: failed ? `${x.body}` : x.body, id: failed ? `failed-${clientId}` : x.id }) : x) } });
    if (socket?.connected) {
      const ack = await socket.timeout(8000).emitWithAck('message:send', { conversationId: active, body, clientId }).catch(() => null) as { ok: boolean; message?: Message } | null;
      if (ack?.ok) return done(ack.message);
    }
    // Fallback: REST through the gateway (still delivered live to the other person).
    try { done(await api<Message>(`/conversations/${active}/messages`, { body: { body, clientId } })); } catch { done(undefined, true); }
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); return; }
    if (socket && active && Date.now() - lastTypingSent.current > 1500) { socket.emit('typing', active); lastTypingSent.current = Date.now(); }
  }

  async function loadMore() {
    if (!thread || !active) return;
    setLoadingMore(true);
    const older = await api<{ items: Message[]; hasMore: boolean }>(`/conversations/${active}`, { query: { before: thread.messages.items[0]?.createdAt } }).then(r => (r as unknown as ThreadData).messages);
    setThread(t => t && { ...t, messages: { items: [...older.items, ...t.messages.items], hasMore: older.hasMore } });
    setLoadingMore(false);
  }

  const other = thread?.conversation.participantIds.find(p => p !== me);
  const person = other ? thread?.people[other] ?? list?.people[other] : undefined;
  const isOnline = (id?: string) => !!id && (online.has(id) || !!list?.online.includes(id));
  const lastMine = useMemo(() => [...(thread?.messages.items ?? [])].reverse().find(m => m.senderId === me && !m.pending), [thread, me]);

  return (
    <div className="card -mx-4 -my-4 grid h-[calc(100dvh-8rem)] overflow-hidden sm:mx-0 sm:my-0 md:grid-cols-[320px_minmax(0,1fr)]">
      {/* Conversation list */}
      <div className={clsx('flex min-h-0 flex-col border-r border-line', active && 'hidden md:flex')}>
        <div className="border-b border-line px-5 py-4"><h1 className="font-display text-2xl font-medium">Messages</h1></div>
        <ul className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {!list && [0, 1, 2].map(i => <li key={i} className="p-4"><Skeleton className="h-12" /></li>)}
          {list && !list.items.length && <li className="p-6 text-center text-sm text-muted">No conversations yet. Message someone from their profile or an exchange.</li>}
          {list?.items.map(c => {
            const o = c.participantIds.find(p => p !== me)!;
            const pp = list.people[o];
            const unread = c.unreadCount ?? 0;
            return (
              <li key={c.id}>
                <Link href={`/messages?c=${c.id}`} className={clsx('flex gap-3 border-b border-line/60 px-4 py-3.5 transition-colors', c.id === active ? 'bg-brand-50' : 'hover:bg-paper')}>
                  <Avatar name={pp?.name ?? '?'} hue={pp?.avatarHue} size={42} online={isOnline(o)} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2"><p className={clsx('truncate text-sm', unread ? 'font-semibold' : 'font-medium')}>{pp?.name ?? 'Member'}</p>{c.lastMessage && <span className="shrink-0 text-[11px] text-faint">{timeAgo(c.lastMessage.createdAt)}</span>}</div>
                    {c.context && <p className="flex items-center gap-1 truncate text-[11px] text-brand-700">{c.context.type === 'exchange' ? <Repeat2 className="size-3" /> : <GraduationCap className="size-3" />}{c.context.title}</p>}
                    <div className="flex items-center gap-2"><p className={clsx('flex-1 truncate text-[13px]', unread ? 'text-ink' : 'text-muted')}>{c.lastMessage ? `${c.lastMessage.senderId === me ? 'You: ' : ''}${c.lastMessage.body}` : 'No messages yet'}</p>{unread > 0 && <span className="rounded-full bg-brand-700 px-1.5 text-[11px] font-semibold leading-5 text-white">{unread}</span>}</div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Thread */}
      <div className={clsx('flex min-h-0 flex-col', !active && 'hidden md:flex')}>
        {!active ? (
          <div className="m-auto max-w-sm p-6"><EmptyState icon={<MessagesSquare className="size-5" />} title="Your conversations" description="Choose a conversation. Messages are delivered instantly and saved, so nothing is lost when you close the tab." /></div>
        ) : loadingThread || !thread ? <div className="m-auto"><Loader2 className="size-6 animate-spin text-brand-500" /></div> : (
          <>
            <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-6">
              <button className="rounded-lg p-1.5 hover:bg-ink/5 md:hidden" aria-label="Back to conversations" onClick={() => router.push('/messages')}><ArrowLeft className="size-5" /></button>
              <Avatar name={person?.name ?? '?'} hue={person?.avatarHue} size={40} online={isOnline(other)} />
              <div className="min-w-0 flex-1">
                <Link href={`/people/${other}`} className="font-medium hover:text-brand-700">{person?.name}</Link>
                <p className="truncate text-xs text-muted">{typing ? <span className="text-brand-600">{typing} is typing…</span> : isOnline(other) ? 'Online now' : person?.headline}</p>
              </div>
              {thread.conversation.context && <Link href={`/${thread.conversation.context.type === 'exchange' ? 'exchanges' : 'mentorship'}/${thread.conversation.context.id}`} className="hidden items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-800 sm:inline-flex">{thread.conversation.context.type === 'exchange' ? <Repeat2 className="size-3.5" /> : <GraduationCap className="size-3.5" />}{thread.conversation.context.title}</Link>}
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto bg-paper/60 px-4 py-5 scrollbar-thin sm:px-6" aria-live="polite">
              {thread.messages.hasMore && <div className="mb-4 text-center"><button onClick={loadMore} disabled={loadingMore} className="text-xs font-medium text-brand-700 hover:underline">{loadingMore ? 'Loading…' : 'Load earlier messages'}</button></div>}
              {!thread.messages.items.length && <p className="mt-10 text-center text-sm text-muted">Say hello to {person?.name.split(' ')[0]}. Agree on a time, a place and what you want to achieve.</p>}
              {thread.messages.items.map((m, i, arr) => {
                const mine = m.senderId === me;
                const newDay = i === 0 || dayLabel(arr[i - 1]!.createdAt) !== dayLabel(m.createdAt);
                const grouped = !newDay && arr[i - 1]?.senderId === m.senderId && new Date(m.createdAt).getTime() - new Date(arr[i - 1]!.createdAt).getTime() < 5 * 60_000;
                const failed = m.id.startsWith('failed-');
                return (
                  <div key={m.clientId ?? m.id}>
                    {newDay && <div className="my-4 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wide text-faint"><span className="h-px flex-1 bg-line" />{dayLabel(m.createdAt)}<span className="h-px flex-1 bg-line" /></div>}
                    <div className={clsx('flex', mine ? 'justify-end' : 'justify-start', grouped ? 'mt-1' : 'mt-3')}>
                      <div data-testid="message" data-mine={mine ? 'true' : 'false'} data-pending={m.pending ? 'true' : 'false'} className={clsx('max-w-[78%] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-card', mine ? 'rounded-br-md bg-brand-700 text-white' : 'rounded-bl-md bg-surface text-ink', m.pending && 'opacity-70', failed && 'bg-danger-500')}>
                        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>
                        <p className={clsx('mt-1 flex items-center justify-end gap-1 text-[10px]', mine ? 'text-white/65' : 'text-faint')}>
                          {failed ? 'Not sent' : clock(m.createdAt)}
                          {mine && !failed && (m.pending ? <Loader2 className="size-3 animate-spin" /> : seenAt && lastMine?.id === m.id ? <CheckCheck className="size-3.5 text-legacy-200" /> : <Check className="size-3" />)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {typing && <div className="mt-3 flex" data-testid="typing-indicator"><div className="flex gap-1 rounded-2xl rounded-bl-md bg-surface px-4 py-3 shadow-card" aria-label={`${typing} is typing`}>{[0, 1, 2].map(i => <span key={i} className="size-1.5 animate-bounce rounded-full bg-faint" style={{ animationDelay: `${i * 0.15}s` }} />)}</div></div>}
              <div ref={bottom} />
            </div>
            <form onSubmit={send} className="flex items-end gap-2 border-t border-line bg-surface p-3 sm:p-4">
              <textarea rows={1} value={text} onChange={e => setText(e.target.value)} onKeyDown={onKey} placeholder={`Message ${person?.name.split(' ')[0] ?? ''}`} aria-label="Message"
                className="max-h-36 min-h-11 flex-1 resize-none rounded-xl border border-line-strong bg-paper px-4 py-2.5 text-[15px] focus:border-brand-500 focus:bg-surface focus:outline-none focus:ring-4 focus:ring-brand-500/12" />
              <button type="submit" disabled={!text.trim()} aria-label="Send" className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white transition-colors hover:bg-brand-800 disabled:opacity-40"><Send className="size-4" /></button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() { return <AppShell requireAuth><Suspense><Inbox /></Suspense></AppShell>; }
