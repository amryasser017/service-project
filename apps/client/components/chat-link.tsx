'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MessagesSquare } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from './providers';
import { Button } from './ui';

/** Opens (or creates) the private conversation tied to an exchange or a mentorship. */
export function ChatButton({ userId, context, label = 'Open chat', variant = 'secondary' }: { userId: string; context?: { type: 'exchange' | 'mentorship'; id: string; title: string }; label?: string; variant?: 'secondary' | 'primary' }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  return (
    <Button variant={variant} size="sm" loading={busy} icon={<MessagesSquare className="size-4" />} onClick={async () => {
      setBusy(true);
      try { const r = await api<{ conversation: { id: string } }>('/conversations', { body: { userId, context } }); router.push(`/messages?c=${r.conversation.id}`); }
      catch (e) { toast('error', (e as Error).message); setBusy(false); }
    }}>{label}</Button>
  );
}
