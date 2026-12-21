'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Gift, HandHeart, Lock, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/shell';
import { Card, PageHeader, Skeleton, Stat } from '@/components/ui';
import { Pager } from '@/components/filters';
import { useApi, usePolling } from '@/lib/hooks';
import { shortDate } from '@/lib/format';
import type { Paged, Transaction, Wallet } from '@/lib/types';

const TX: Record<string, { icon: typeof Coins; label: string }> = {
  welcome: { icon: Gift, label: 'Welcome' }, hold: { icon: Lock, label: 'Reserved' }, refund: { icon: ArrowDownLeft, label: 'Refund' },
  earn: { icon: ArrowDownLeft, label: 'Earned' }, settled: { icon: ArrowUpRight, label: 'Paid' }, contribution: { icon: HandHeart, label: 'Contribution' }, admin_adjustment: { icon: Scale, label: 'Adjustment' },
};

export default function WalletPage() {
  const [page, setPage] = useState(1);
  const { data: w, reload: reloadWallet } = useApi<Wallet>('/wallet');
  // Short polling (Ahmed): the balance refreshes every 5 s, e.g. when credits arrive from a finished exchange.
  usePolling(reloadWallet, 5000);
  const { data: tx, loading } = useApi<Paged<Transaction>>('/wallet/transactions', { page, pageSize: 15 });
  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Skill Credits" title="Credits wallet" description="Credits measure contribution to the community, not money. They cannot be bought or sold." />
      <div className="grid gap-4 md:grid-cols-4">
        <div className="card relative overflow-hidden bg-brand-800 p-5 text-white md:col-span-1">
          <div className="flex items-center justify-between text-[13px] text-white/70">Available<Coins className="size-4 text-legacy-300" /></div>
          <p className="mt-2 font-display text-5xl font-medium tabular-nums">{w ? w.balance : '–'}</p>
          <p className="mt-1 text-xs text-white/60">credits ready to spend</p>
        </div>
        <Stat label="Reserved" value={w?.held ?? '–'} hint="Held for upcoming sessions" icon={<Lock className="size-4" />} />
        <Stat label="Earned by teaching" value={w?.earned ?? '–'} hint="Paid after confirmed sessions" icon={<Sparkles className="size-4" />} />
        <Stat label="Spent on learning" value={w?.spent ?? '–'} hint="Across completed sessions" icon={<ArrowUpRight className="size-4" />} />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <div className="border-b border-line px-6 py-4"><h2 className="font-display text-xl font-medium">Transaction history</h2></div>
          {loading && !tx ? <div className="space-y-3 p-6">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-10" />)}</div> : (
            <ul className="divide-y divide-line">
              {tx?.items.map(t => { const meta = TX[t.type] ?? { icon: Coins, label: t.type }; return (
                <li key={t.id} className="flex items-center gap-4 px-6 py-4">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${t.amount > 0 ? 'bg-brand-50 text-brand-600' : 'bg-ink/5 text-ink-soft'}`}><meta.icon className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{t.description}</p>
                    <p className="text-xs text-faint">{meta.label} · {shortDate(t.createdAt)}{t.ref?.type === 'exchange' && <> · <Link href={`/exchanges/${t.ref.id}`} className="text-brand-700 hover:underline">session</Link></>}{t.ref?.type === 'problem' && <> · <Link href={`/problems/${t.ref.id}`} className="text-brand-700 hover:underline">problem</Link></>}</p>
                  </div>
                  <div className="text-right"><p className={`font-mono text-sm font-medium tabular-nums ${t.amount > 0 ? 'text-brand-600' : 'text-ink'}`}>{t.amount > 0 ? '+' : t.amount < 0 ? '−' : ''}{Math.abs(t.amount)}</p><p className="text-xs text-faint">bal. {t.balanceAfter}</p></div>
                </li>
              ); })}
            </ul>
          )}
          {tx && <div className="pb-6"><Pager page={tx.page} total={tx.total} pageSize={tx.pageSize} onPage={setPage} /></div>}
        </Card>
        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-medium"><ShieldCheck className="size-4 text-brand-500" />How credits stay fair</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-soft">
              <li>• Every change is recorded in an append-only ledger.</li>
              <li>• Booking a session <b>reserves</b> credits; they move only when both people confirm.</li>
              <li>• Declined or cancelled sessions refund automatically.</li>
              <li>• Disputes keep credits reserved until a person reviews them.</li>
              <li>• You start with 3 credits and earn more by teaching or by solving community problems.</li>
            </ul>
          </Card>
          {!!w?.activeHolds.length && (
            <Card className="p-5"><h2 className="font-medium">Currently reserved</h2>
              <ul className="mt-3 space-y-2 text-sm">{w.activeHolds.map(h => <li key={h.id} className="flex justify-between"><Link href={`/exchanges/${h.refId}`} className="text-brand-700 hover:underline">Session · {shortDate(h.createdAt)}</Link><span className="font-mono">{h.amount}</span></li>)}</ul>
            </Card>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
