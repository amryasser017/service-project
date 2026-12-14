'use client';
import { useState } from 'react';
import { Flag } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth, useToast } from './providers';
import { Button, Field, Modal, Select, Textarea } from './ui';

export function ReportButton({ targetType, targetId, compact }: { targetType: 'experience' | 'problem' | 'response' | 'community_post' | 'user'; targetId: string; compact?: boolean }) {
  const { session } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('inappropriate');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  if (!session) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-xs text-faint hover:text-danger-500" aria-label="Report"><Flag className="size-3.5" />{!compact && 'Report'}</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Report content" description="Reports go to the SkillBridge moderation team. They are confidential.">
        <div className="space-y-4">
          <Field label="Reason" htmlFor="rr"><Select id="rr" value={reason} onChange={e => setReason(e.target.value)}>
            <option value="spam">Spam or advertising</option><option value="harassment">Harassment or disrespect</option><option value="misinformation">Dangerous or false information</option><option value="inappropriate">Inappropriate content</option><option value="other">Something else</option>
          </Select></Field>
          <Field label="Details" htmlFor="rd" optional><Textarea id="rd" value={details} onChange={e => setDetails(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" loading={busy} onClick={async () => { setBusy(true); try { await api('/reports', { body: { targetType, targetId, reason, details } }); toast('success', 'Thank you. The team will review it.'); setOpen(false); } catch (e) { toast('error', (e as Error).message); } finally { setBusy(false); } }}>Send report</Button></div>
        </div>
      </Modal>
    </>
  );
}
