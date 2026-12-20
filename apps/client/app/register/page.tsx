'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Check, Coins } from 'lucide-react';
import { AuthLayout } from '@/components/auth-layout';
import { useAuth } from '@/components/providers';
import { Button, Field, Input } from '@/components/ui';

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pwOk = form.password.length >= 8 && /[A-Za-z]/.test(form.password) && /\d/.test(form.password);

  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (!pwOk) { setError('Use at least 8 characters with letters and numbers.'); return; }
    setBusy(true);
    try { await register(form.name, form.email, form.password); router.replace('/onboarding'); }
    catch (err) { setError((err as Error).message); setBusy(false); }
  }
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <AuthLayout title="Join SkillBridge" subtitle={<>Free, and it takes a minute. Already a member? <Link href="/login" className="font-medium text-brand-700 hover:underline">Sign in</Link></>}
      aside={<>
        <p className="eyebrow !text-legacy-300">What you get</p>
        <ul className="mt-6 max-w-md space-y-5">
          {[['3 starter credits', 'Learn before you teach. Credits are earned by helping, not bought.'], ['Smart matches', 'People who teach what you want and want what you teach.'], ['A lasting legacy', 'Your experiences stay useful long after you share them.']].map(([t, d]) => (
            <li key={t} className="flex gap-4"><span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-legacy-300">{t === '3 starter credits' ? <Coins className="size-4" /> : <Check className="size-4" />}</span><div><p className="font-display text-xl">{t}</p><p className="text-sm text-white/65">{d}</p></div></li>
          ))}
        </ul>
      </>}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && <p role="alert" data-testid="form-error" className="rounded-xl border border-danger-500/20 bg-danger-50 px-4 py-3 text-sm text-danger-600">{error}</p>}
        <Field label="Full name" htmlFor="name"><Input id="name" autoComplete="name" required value={form.name} onChange={set('name')} placeholder="Sara Adel" /></Field>
        <Field label="Email" htmlFor="email"><Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" /></Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters, with letters and numbers." error={form.password && !pwOk ? 'Add more characters, letters and numbers' : undefined}>
          <Input id="password" type="password" autoComplete="new-password" required value={form.password} onChange={set('password')} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy} data-testid="register-submit">Create account</Button>
        <p className="text-center text-xs leading-relaxed text-faint">By joining you agree to share knowledge respectfully and to keep exchanges honest.</p>
      </form>
    </AuthLayout>
  );
}
