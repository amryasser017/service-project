'use client';
import { useState, type FormEvent } from 'react';
import { AppShell } from '@/components/shell';
import { useAuth, useToast } from '@/components/providers';
import { Button, Card, Field, Input, PageHeader } from '@/components/ui';
import { api, tokenStore } from '@/lib/api';

export default function Settings() {
  const { session, refresh, logout } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(session?.account.name ?? '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [busy, setBusy] = useState('');
  async function saveName(e: FormEvent) {
    e.preventDefault(); setBusy('name');
    try { const r = await api<{ token: string }>('/auth/me', { method: 'PATCH', body: { name } }); tokenStore.set(r.token); await refresh(); toast('success', 'Name updated everywhere'); }
    catch (err) { toast('error', (err as Error).message); } finally { setBusy(''); }
  }
  async function savePw(e: FormEvent) {
    e.preventDefault(); setBusy('pw');
    try { await api('/auth/me/password', { body: pw }); setPw({ currentPassword: '', newPassword: '' }); toast('success', 'Password changed'); }
    catch (err) { toast('error', (err as Error).message); } finally { setBusy(''); }
  }
  return (
    <AppShell requireAuth>
      <PageHeader title="Settings" description={session?.account.email} />
      <div className="max-w-2xl space-y-6">
        <Card className="p-6"><form onSubmit={saveName} className="space-y-4"><h2 className="font-display text-xl font-medium">Display name</h2><Field label="Name" htmlFor="n"><Input id="n" required minLength={2} value={name} onChange={e => setName(e.target.value)} /></Field><div className="flex justify-end"><Button type="submit" loading={busy === 'name'}>Save</Button></div></form></Card>
        <Card className="p-6"><form onSubmit={savePw} className="space-y-4"><h2 className="font-display text-xl font-medium">Password</h2>
          <Field label="Current password" htmlFor="cp"><Input id="cp" type="password" autoComplete="current-password" required value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></Field>
          <Field label="New password" htmlFor="np" hint="At least 8 characters with letters and numbers."><Input id="np" type="password" autoComplete="new-password" required value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></Field>
          <div className="flex justify-end"><Button type="submit" loading={busy === 'pw'}>Change password</Button></div></form></Card>
        <Card className="flex items-center justify-between p-6"><div><h2 className="font-medium">Sign out</h2><p className="text-sm text-muted">On this device.</p></div><Button variant="secondary" onClick={logout}>Sign out</Button></Card>
      </div>
    </AppShell>
  );
}
