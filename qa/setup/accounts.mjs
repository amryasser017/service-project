// Creates (or reuses) the QA accounts and data every test suite relies on.
// Idempotent: safe to run before every test run.  Usage: node setup/accounts.mjs
// Env: API_URL (default http://localhost:4000), SEED_PASSWORD for the admin seed account.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const API = process.env.API_URL ?? 'http://localhost:4000';
const WEB = process.env.BASE_URL ?? 'http://localhost:3000';
export const QA_PASSWORD = 'QaPass2026!';
const ADMIN = { email: 'admin@skillbridge.dev', password: process.env.SEED_PASSWORD ?? 'SkillBridge2026!' };

export const ACCOUNTS = {
  s1: { name: 'Malak QA Login', email: 'qa.s1@skillbridge.dev' },
  suspended: { name: 'Suspended QA', email: 'qa.suspended@skillbridge.dev' },
  s2: { name: 'Shady QA Profile', email: 'qa.s2@skillbridge.dev' },
  s2pw: { name: 'Shady QA Password', email: 'qa.s2pw@skillbridge.dev' },
  s3a: { name: 'Amr QA Sender', email: 'qa.s3a@skillbridge.dev' },
  s3b: { name: 'Nour QA Receiver', email: 'qa.s3b@skillbridge.dev' },
  s3c: { name: 'Outsider QA', email: 'qa.s3c@skillbridge.dev' },
};

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`${method} ${path} -> ${res.status} ${data.message ?? ''}`), { status: res.status });
  return data;
}

async function ensure(acc) {
  try { return await call('POST', '/auth/login', { email: acc.email, password: QA_PASSWORD }); }
  catch (e) {
    if (e.status === 403) return null; // already suspended
    return call('POST', '/auth/register', { ...acc, password: QA_PASSWORD });
  }
}

export async function setup() {
  const out = { api: API, password: QA_PASSWORD, users: {} };
  const admin = await call('POST', '/auth/login', ADMIN);
  for (const [key, acc] of Object.entries(ACCOUNTS)) {
    const r = await ensure(acc);
    // Keep the display name in step with this file (names can change between runs).
    if (r?.token && r.user?.name !== acc.name) await call('PATCH', '/auth/me', { name: acc.name }, r.token);
    out.users[key] = { email: acc.email, name: acc.name, id: r?.user?.id ?? null };
  }
  // Reset profile S2 to a known baseline so profile tests are repeatable.
  const s2 = await call('POST', '/auth/login', { email: ACCOUNTS.s2.email, password: QA_PASSWORD });
  await call('PATCH', '/profiles/me', { headline: 'QA baseline headline', bio: 'QA baseline bio.', location: 'Cairo', careerStage: 'graduate', yearsExperience: 2, fields: ['Testing'], languages: ['Arabic'], interests: [] }, s2.token);
  await call('PATCH', '/auth/me', { name: ACCOUNTS.s2.name }, s2.token);
  // Suspend the suspended account (admin action) once.
  const users = await call('GET', `/admin/users?search=${encodeURIComponent(ACCOUNTS.suspended.email)}&pageSize=5`, null, admin.token);
  const sus = users.items.find(u => u.email === ACCOUNTS.suspended.email);
  if (sus && sus.status !== 'suspended') await call('PATCH', `/admin/users/${sus.id}`, { status: 'suspended' }, admin.token);
  out.users.suspended.id = sus?.id ?? null;
  // A direct conversation between S3 sender and receiver.
  const a = await call('POST', '/auth/login', { email: ACCOUNTS.s3a.email, password: QA_PASSWORD });
  const conv = await call('POST', '/conversations', { userId: out.users.s3b.id }, a.token);
  out.conversationId = conv.conversation.id;
  await warmUp(out);
  return out;
}

// In development mode (npm run dev) Next.js compiles each page the first time it is opened, which can take
// several seconds. Opening every page used by the UI suites once here keeps the first test of each page fast.
async function warmUp(out) {
  const pages = ['/', '/login', '/register', '/onboarding', '/dashboard', '/profile', '/settings', '/skills', '/people',
    `/people/${out.users.s3b.id}`, '/messages', `/messages?c=${out.conversationId}`, '/experiences', '/experiences/new'];
  for (const p of pages) {
    try { await fetch(WEB + p, { signal: AbortSignal.timeout(120_000) }); } catch { /* web client not running yet: tests will still work, only slower */ }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = await setup();
  const file = join(dirname(fileURLToPath(import.meta.url)), 'qa-data.json');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(out, null, 2));
  console.log('QA data ready ->', file);
  console.log(JSON.stringify(out, null, 2));
}
