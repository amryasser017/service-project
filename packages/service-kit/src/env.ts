/** Read an environment variable with an optional default. Throws when a required value is missing. */
export function env(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value !== undefined && value !== '') return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable ${name}`);
}

export function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

/** Load .env from the working directory if it exists (Node >= 20.12). */
export function loadEnv(): void {
  try { process.loadEnvFile(); } catch { /* no .env file: rely on real environment */ }
}
