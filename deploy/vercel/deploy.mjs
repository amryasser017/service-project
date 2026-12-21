#!/usr/bin/env node
// Deploys all of SkillBridge to Vercel: 11 NestJS microservices, the API Gateway and the
// Next.js web app, each as its own Vercel project built from this monorepo.
//
//   node deploy/vercel/deploy.mjs            (asks for the Vercel token and the MongoDB URI)
//   node deploy/vercel/deploy.mjs --only gateway,web
//   node deploy/vercel/deploy.mjs --skip-seed
//   node deploy/vercel/deploy.mjs --check     (only checks the deployed /health endpoints)
//   node deploy/vercel/deploy.mjs --seed      (loads the demo data again)
//
// Secrets (Vercel token, MongoDB URI, JWT secret, internal token) are entered here, stay on this
// computer and are sent only to Vercel. The generated secrets and project ids are kept in
// deploy/vercel/.state.json (git-ignored) so a second run updates the same projects.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const STATE_FILE = join(ROOT, 'deploy/vercel/.state.json');
const API = process.env.VERCEL_API_URL ?? 'https://api.vercel.com'; // overridable for testing
const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const option = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };

// ------------------------------------------------------------------ what gets deployed
// key: used in project names (skillbridge-<key>) and below; env: the URL variable other apps read.
const SERVICES = [
  { key: 'auth', dir: 'apps/services/auth-service', env: 'AUTH_SERVICE_URL', owner: 'Shared' },
  { key: 'profile', dir: 'apps/services/profile-service', env: 'PROFILE_SERVICE_URL', owner: 'Amr Yasser', subscriber: true },
  { key: 'mentorship', dir: 'apps/services/mentorship-service', env: 'MENTORSHIP_SERVICE_URL', owner: 'Amr Yasser', needs: ['profile'] },
  { key: 'messaging', dir: 'apps/services/messaging-service', env: 'MESSAGING_SERVICE_URL', owner: 'Amr Yasser' },
  { key: 'ai', dir: 'apps/services/ai-service', env: 'AI_SERVICE_URL', owner: 'Amr Yasser' },
  { key: 'notification', dir: 'apps/services/notification-service', env: 'NOTIFICATION_SERVICE_URL', owner: 'Shady Hany', subscriber: true },
  { key: 'knowledge', dir: 'apps/services/knowledge-service', env: 'KNOWLEDGE_SERVICE_URL', owner: 'Shady Hany' },
  { key: 'media', dir: 'apps/services/media-service', env: 'MEDIA_SERVICE_URL', owner: 'Shady Hany' },
  { key: 'exchange', dir: 'apps/services/exchange-service', env: 'EXCHANGE_SERVICE_URL', owner: 'Ahmed Alaa', needs: ['profile', 'wallet'] },
  { key: 'wallet', dir: 'apps/services/wallet-service', env: 'WALLET_SERVICE_URL', owner: 'Ahmed Alaa', subscriber: true },
  { key: 'community', dir: 'apps/services/community-service', env: 'COMMUNITY_SERVICE_URL', owner: 'Ahmed Alaa' },
];
const GATEWAY = { key: 'gateway', dir: 'apps/api-gateway', owner: 'Shared' };
const WEB = { key: 'web', dir: 'apps/client', owner: 'Shared', framework: 'nextjs' };
const ALL = [...SERVICES, GATEWAY, WEB];

// ------------------------------------------------------------------ small helpers
const state = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, 'utf8')) : { projects: {} };
const saveState = () => writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
const secret = () => randomBytes(32).toString('base64url');
const log = (...a) => console.log(...a);

function ask(question, { hidden = false } = {}) {
  return new Promise(res => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = s => { if (s.includes(question)) rl.output.write(s); else rl.output.write('*'); };
    }
    rl.question(question, answer => { rl.close(); if (hidden) process.stdout.write('\n'); res(answer.trim()); });
  });
}

let TOKEN, TEAM;
async function vercel(method, path, body) {
  const url = new URL(API + path);
  if (TEAM) url.searchParams.set('teamId', TEAM);
  const res = await fetch(url, { method, headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) { const e = new Error(`${method} ${path} -> ${res.status} ${data?.error?.message ?? text}`); e.status = res.status; e.data = data; throw e; }
  return data;
}

function run(cmd, cmdArgs, env) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, cmdArgs, { cwd: ROOT, env: { ...process.env, ...env }, shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { out += d; });
    p.on('close', code => (code === 0 ? res(out) : rej(Object.assign(new Error(`${cmd} exited with ${code}`), { output: out }))));
  });
}

async function pool(items, size, fn) {
  const results = []; let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const item = items[i++]; results.push(await fn(item)); } }));
  return results;
}

// ------------------------------------------------------------------ steps
async function ensureProject(app, prefix) {
  const name = `${prefix}-${app.key}`;
  let project;
  try { project = await vercel('GET', `/v9/projects/${encodeURIComponent(name)}`); }
  catch (e) {
    if (e.status !== 404) throw e;
    project = await vercel('POST', '/v11/projects', { name, framework: app.framework ?? null, rootDirectory: app.dir });
    log(`  created project ${name}`);
  }
  // Root directory inside the monorepo, Node 22, public URLs (no Vercel login wall in front of the API).
  await vercel('PATCH', `/v9/projects/${project.id}`, { rootDirectory: app.dir, framework: app.framework ?? null, nodeVersion: '22.x', sourceFilesOutsideRootDirectory: true, ssoProtection: null });
  // A stable production address: <name>.vercel.app (or a variant if that name is taken).
  const { domains = [] } = await vercel('GET', `/v9/projects/${project.id}/domains`);
  let domain = domains.find(d => d.name.endsWith('.vercel.app'))?.name;
  for (let attempt = 0; !domain && attempt < 4; attempt++) {
    const candidate = attempt === 0 ? `${name}.vercel.app` : `${name}-${randomBytes(2).toString('hex')}.vercel.app`;
    try { await vercel('POST', `/v10/projects/${project.id}/domains`, { name: candidate }); domain = candidate; }
    catch (e) { if (attempt === 3) throw e; }
  }
  state.projects[app.key] = { id: project.id, name, url: `https://${domain}` };
  saveState();
  return state.projects[app.key];
}

function envFor(app, urls, s) {
  const subscribers = SERVICES.filter(x => x.subscriber).map(x => urls[x.key]).join(',');
  const common = { TRANSPORT: 'http', INTERNAL_TOKEN: s.internalToken, EVENT_SUBSCRIBER_URLS: subscribers };
  if (app === WEB) return { NEXT_PUBLIC_API_URL: urls.gateway, API_INTERNAL_URL: urls.gateway };
  if (app === GATEWAY) {
    return {
      ...common, JWT_SECRET: s.jwtSecret, FRONTEND_ORIGIN: `${urls.web},http://localhost:3000`,
      ...Object.fromEntries(SERVICES.map(x => [x.env, urls[x.key]])),
    };
  }
  const env = { ...common, MONGODB_URI: s.mongoUri };
  for (const dep of app.needs ?? []) env[SERVICES.find(x => x.key === dep).env] = urls[dep];
  if (app.key === 'auth') env.JWT_SECRET = s.jwtSecret;
  if (app.key === 'ai' && s.anthropicKey) env.ANTHROPIC_API_KEY = s.anthropicKey;
  return env;
}

async function setEnv(app, env) {
  const p = state.projects[app.key];
  const sensitive = new Set(['MONGODB_URI', 'INTERNAL_TOKEN', 'JWT_SECRET', 'ANTHROPIC_API_KEY']);
  const body = Object.entries(env).map(([key, value]) => ({ key, value, type: sensitive.has(key) ? 'encrypted' : 'plain', target: ['production', 'preview'] }));
  await vercel('POST', `/v10/projects/${p.id}/env?upsert=true`, body);
}

async function deploy(app, orgId) {
  const p = state.projects[app.key];
  const started = Date.now();
  log(`  deploying ${p.name} ...`);
  try {
    if (process.env.SB_DEPLOY_DRY) { log(`  (dry run) would deploy ${p.name}`); return { app, ok: true }; }
    await run('npx', ['--yes', 'vercel@latest', 'deploy', '--prod', '--yes', '--token', TOKEN, ...(TEAM ? ['--scope', TEAM] : [])], { VERCEL_ORG_ID: orgId, VERCEL_PROJECT_ID: p.id });
    log(`  ✓ ${p.name} deployed in ${Math.round((Date.now() - started) / 1000)} s`);
    return { app, ok: true };
  } catch (e) {
    log(`  ✗ ${p.name} failed:\n${String(e.output ?? e.message).split('\n').slice(-25).join('\n')}`);
    return { app, ok: false };
  }
}

async function health(app) {
  const url = state.projects[app.key]?.url;
  if (!url) return { app, status: 'not deployed' };
  try {
    const res = await fetch(app === WEB ? url : `${url}/health`, { signal: AbortSignal.timeout(30000) });
    return { app, url, status: res.ok ? 'up' : `HTTP ${res.status}` };
  } catch (e) { return { app, url, status: `down (${e.message})` }; }
}

async function printHealth() {
  const rows = await Promise.all(ALL.map(health));
  log('\nService                         Owner        Status      URL');
  for (const r of rows) log(`${(state.projects[r.app.key]?.name ?? r.app.key).padEnd(32)}${r.app.owner.padEnd(13)}${String(r.status).padEnd(12)}${r.url ?? ''}`);
  writeFileSync(join(ROOT, 'deploy/vercel/urls.json'), JSON.stringify(Object.fromEntries(rows.map(r => [r.app.key, { url: r.url, owner: r.app.owner, status: r.status }])), null, 2) + '\n');
  log('\nSaved the URLs in deploy/vercel/urls.json');
  return rows;
}

// ------------------------------------------------------------------ main
log('SkillBridge -> Vercel\n');
TOKEN = process.env.VERCEL_TOKEN || await ask('Vercel token (create one at https://vercel.com/account/tokens): ', { hidden: true });
if (!TOKEN) { log('A Vercel token is required.'); process.exit(1); }
const { user } = await vercel('GET', '/v2/user');
TEAM = process.env.VERCEL_TEAM_ID || user.defaultTeamId || undefined;
const orgId = TEAM ?? user.id;
log(`Signed in to Vercel as ${user.username}${TEAM ? ` (team ${TEAM})` : ''}\n`);

if (flag('check')) { await printHealth(); process.exit(0); }

state.secrets ??= {};
const s = state.secrets;
s.mongoUri = process.env.MONGODB_URI || s.mongoUri || await ask('MongoDB Atlas connection string (mongodb+srv://...): ', { hidden: true });
if (!/^mongodb(\+srv)?:\/\//.test(s.mongoUri ?? '') || s.mongoUri.includes('<db_password>')) { log('That is not a complete MongoDB connection string (replace <db_password> with the real password).'); process.exit(1); }
s.anthropicKey ??= process.env.ANTHROPIC_API_KEY ?? (await ask('Anthropic API key for the AI service (optional, press Enter to skip): ', { hidden: true }) || '');
s.jwtSecret ??= secret();
s.internalToken ??= secret();
saveState();

// A short random suffix keeps the *.vercel.app names unique (plain "skillbridge-gateway" is already taken).
const prefix = option('prefix') ?? state.prefix ?? `skillbridge-${randomBytes(2).toString('hex')}`;
state.prefix = prefix; saveState();
const only = option('only')?.split(',').map(x => x.trim());
const selected = only ? ALL.filter(a => only.includes(a.key)) : ALL;

log('1/4 Projects and addresses');
for (const app of ALL) await ensureProject(app, prefix);
const urls = Object.fromEntries(ALL.map(a => [a.key, state.projects[a.key].url]));

log('2/4 Environment variables');
for (const app of ALL) { await setEnv(app, envFor(app, urls, s)); }
log('  done (names only are documented; values stay in Vercel)');

log('3/4 Deployments (built on Vercel from this folder; 3 at a time)');
const services = selected.filter(a => a !== WEB && a !== GATEWAY);
const results = [
  ...(await pool(services, 3, a => deploy(a, orgId))),
  ...(selected.includes(GATEWAY) ? [await deploy(GATEWAY, orgId)] : []),
  ...(selected.includes(WEB) ? [await deploy(WEB, orgId)] : []),
];
const failed = results.filter(r => !r.ok);

log('4/4 Health check');
const rows = await printHealth();

if (flag('seed') || (!flag('skip-seed') && !failed.length && rows.every(r => r.status === 'up') && !state.seeded)) {
  log('\nSeeding demo data through the deployed API Gateway (first deployment only) ...');
  try {
    const out = await run('node', ['scripts/seed.mjs'], { API_URL: urls.gateway });
    log(out.split('\n').slice(-6).join('\n'));
    state.seeded = true; saveState();
  } catch (e) { log(`Seeding failed; try again later with: node deploy/vercel/deploy.mjs --seed --only web\n${e.output ?? e.message}`); }
}

log(failed.length ? `\n${failed.length} deployment(s) failed: ${failed.map(f => f.app.key).join(', ')}. Run again with --only ${failed.map(f => f.app.key).join(',')}` : `\nDone. Open ${urls.web}`);
