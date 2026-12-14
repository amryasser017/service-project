import Link from 'next/link';
import { LogoMark } from '@/components/logo';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoMark size={56} />
      <h1 className="mt-6 font-display text-5xl font-medium">This bridge leads nowhere</h1>
      <p className="mt-3 max-w-md text-muted">The page you are looking for does not exist or was moved.</p>
      <Link href="/" className="mt-8 rounded-xl bg-brand-700 px-5 py-3 font-medium text-white hover:bg-brand-800">Back to SkillBridge</Link>
    </div>
  );
}
