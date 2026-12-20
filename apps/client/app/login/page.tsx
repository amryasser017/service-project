'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';
import { AuthLayout } from '@/components/auth-layout';
import { useAuth } from '@/components/providers';
import { Button, Field, Input } from '@/components/ui';

function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next') || '/dashboard';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try { await login(email, password); router.replace(next.startsWith('/') ? next : '/dashboard'); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      {error && <p role="alert" data-testid="form-error" className="rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
      <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
      <Field label="Password" htmlFor="password"><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></Field>
      <Button type="submit" size="lg" className="w-full" loading={busy} data-testid="login-submit">Sign in</Button>
      <p className="text-center text-sm text-muted">New to SkillBridge? <Link href="/register" className="font-medium text-brand-700 hover:underline">Create an account</Link></p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue learning, teaching and sharing."
      aside={<><p className="eyebrow !text-legacy-300">Knowledge grows when it moves</p><p className="mt-4 max-w-md font-display text-4xl leading-tight">&ldquo;What you know today can change someone&apos;s tomorrow.&rdquo;</p></>}>
      <Suspense><LoginForm /></Suspense>
    </AuthLayout>
  );
}
