/** FRONTEND_ORIGIN may list several origins separated by commas (deployment lesson). */
export function corsOrigins(): string[] {
  return (process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000').split(',').map(o => o.trim().replace(/\/$/, '')).filter(Boolean);
}
