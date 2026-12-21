// Server-side data fetching for the SSR / ISR pages (runs on the Next.js server, never in the browser).
const BASE = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

type Mode = { ssr: true } | { revalidate: number };

/**
 * GET a public API Gateway endpoint from the server.
 *  - { ssr: true }       -> cache: 'no-store'  (fresh data on every request: SSR)
 *  - { revalidate: 60 }  -> cached and rebuilt in the background at most every 60 s (ISR)
 * Returns null when the gateway cannot be reached, so the page still renders.
 */
export async function serverGet<T>(path: string, mode: Mode): Promise<T | null> {
  try {
    const res = await fetch(`${BASE}${path}`, 'ssr' in mode ? { cache: 'no-store' } : { next: { revalidate: mode.revalidate } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
