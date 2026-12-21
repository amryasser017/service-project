// Server component: shows which Next.js rendering method produced the page and when.
const STYLE: Record<string, string> = {
  SSR: 'bg-sky-50 text-sky-800 border-sky-200',
  ISR: 'bg-amber-50 text-amber-800 border-amber-200',
  SSG: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CSR: 'bg-violet-50 text-violet-800 border-violet-200',
};
const LABEL: Record<string, string> = {
  SSR: 'Server-side rendering: built on the server for every request',
  ISR: 'Incremental static regeneration: static HTML, rebuilt in the background every 60 s',
  SSG: 'Static site generation: built once at build time',
  CSR: 'Client-side rendering: data loaded in the browser',
};

export function RenderBadge({ method, owner, at }: { method: 'SSR' | 'ISR' | 'SSG' | 'CSR'; owner: string; at?: Date }) {
  return (
    <p data-testid="render-badge" data-method={method} className={`inline-flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 text-xs ${STYLE[method]}`}>
      <strong>{method}</strong>
      <span>{LABEL[method]}</span>
      {at && <span className="opacity-75">· generated {at.toISOString().replace('T', ' ').slice(0, 19)} UTC</span>}
      <span className="opacity-75">· {owner}</span>
    </p>
  );
}
