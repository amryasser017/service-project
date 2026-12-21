#!/usr/bin/env node
// End-to-end smoke test. Runs complete user workflows THROUGH THE API GATEWAY only,
// exactly like the browser does. Creates throw-away accounts (smoke-*@example.test).
// Usage: npm run test:smoke   (gateway on API_URL, default http://localhost:4000)

const API = (process.env.API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const run = Date.now().toString(36);
let passed = 0, failed = 0;

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}
async function check(name, fn) {
  try { await fn(); passed++; console.log(`  ✓ ${name}`); }
  catch (e) { failed++; console.log(`  ✗ ${name}\n      ${e.message}`); }
}
function expect(cond, msg) { if (!cond) throw new Error(msg); }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function eventually(fn, ms = 4000) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { return await fn(); } catch (e) { last = e; await wait(150); } }
  throw last;
}

console.log(`SkillBridge smoke test against ${API}\n`);
const ahmed = { name: 'Ahmed Smoke', email: `smoke-ahmed-${run}@example.test`, password: 'Python2026!' };
const sarah = { name: 'Sarah Smoke', email: `smoke-sarah-${run}@example.test`, password: 'Design2026!' };
let A, S, ahmedPython, sarahDesign, exchangeId, problemId, responseId, conversationId;

console.log('Gateway & services');
await check('every service is reachable through the gateway', async () => {
  const r = await call('GET', '/health');
  const down = r.data.services.filter(s => s.status !== 'up').map(s => s.service);
  expect(down.length === 0, `down: ${down.join(', ')}`);
});
await check('protected routes require a token (401)', async () => {
  expect((await call('GET', '/dashboard')).status === 401, 'expected 401');
});

console.log('Identity (auth-service, HTTP) + events');
await check('register two members', async () => {
  const a = await call('POST', '/auth/register', ahmed); expect(a.status === 201, JSON.stringify(a.data));
  const s = await call('POST', '/auth/register', sarah); expect(s.status === 201, JSON.stringify(s.data));
  A = a.data.token; S = s.data.token;
});
await check('weak passwords and duplicate emails are rejected', async () => {
  expect((await call('POST', '/auth/register', { ...ahmed, email: `x-${run}@example.test`, password: 'short' })).status === 400, 'weak password accepted');
  expect((await call('POST', '/auth/register', ahmed)).status === 409, 'duplicate accepted');
});
await check('login works and wrong password fails', async () => {
  expect((await call('POST', '/auth/login', { email: ahmed.email, password: ahmed.password })).status === 200, 'login failed');
  expect((await call('POST', '/auth/login', { email: ahmed.email, password: 'Wrong123!' })).status === 401, 'wrong password accepted');
});
await check('user.registered event -> profile created and 3 welcome credits (broker)', async () => {
  await eventually(async () => {
    const me = await call('GET', '/auth/me', null, A);
    expect(me.data.profile?.name === ahmed.name, 'profile missing');
    expect(me.data.wallet?.balance === 3, `balance ${me.data.wallet?.balance}`);
  });
});

console.log('Profiles & matching (profile-service, TCP)');
await check('add skills offered and wanted', async () => {
  let r = await call('POST', '/profiles/me/skills', { kind: 'offered', skill: { name: 'Python', category: 'Programming & Software', level: 'expert', description: 'Backend and automation' } }, A);
  expect(r.status === 201, JSON.stringify(r.data)); ahmedPython = r.data.id;
  r = await call('POST', '/profiles/me/skills', { kind: 'wanted', skill: { name: 'Graphic Design', category: 'Design & Creative' } }, A); expect(r.status === 201, JSON.stringify(r.data));
  r = await call('POST', '/profiles/me/skills', { kind: 'offered', skill: { name: 'Graphic Design', category: 'Design & Creative', level: 'advanced' } }, S);
  expect(r.status === 201, JSON.stringify(r.data)); sarahDesign = r.data.id;
  r = await call('POST', '/profiles/me/skills', { kind: 'wanted', skill: { name: 'Python', category: 'Programming & Software' } }, S); expect(r.status === 201, JSON.stringify(r.data));
});
await check('smart matching finds the reciprocal partner (direct swap)', async () => {
  const r = await call('GET', '/matches', null, A);
  const m = r.data.items.find(x => x.person.name === sarah.name);
  expect(m, 'Sarah not in matches'); expect(m.exchangeType === 'direct', `type ${m.exchangeType}`);
});

console.log('Skill exchange + credits (exchange-service -> wallet-service, TCP)');
const sarahId = (await call('GET', '/auth/me', null, S)).data?.account?.id;
await check('credit session request reserves credits (escrow)', async () => {
  const r = await call('POST', '/exchanges', { providerId: sarahId, skillId: sarahDesign, type: 'credit', durationMinutes: 120, message: 'Hi Sarah, I would love to learn the basics of logo design.' }, A);
  expect(r.status === 201, JSON.stringify(r.data)); exchangeId = r.data.id;
  const w = await call('GET', '/wallet', null, A);
  expect(w.data.balance === 1 && w.data.held === 2, `balance ${w.data.balance} held ${w.data.held}`);
});
await check('duplicate open request is refused (409)', async () => {
  const r = await call('POST', '/exchanges', { providerId: sarahId, skillId: sarahDesign, type: 'credit', durationMinutes: 60, message: 'Trying to double book this session.' }, A);
  expect(r.status === 409, `status ${r.status}`);
});
await check('cannot spend more credits than available', async () => {
  const r = await call('POST', '/exchanges', { providerId: sarahId, skillId: sarahDesign, type: 'credit', durationMinutes: 120, message: 'Another long session please.' }, A);
  expect(r.status === 409 || r.status === 400, `status ${r.status}`);
});
await check('only the teacher can accept; then both confirm -> credits move', async () => {
  expect((await call('POST', `/exchanges/${exchangeId}/respond`, { accept: true }, A)).status === 403, 'learner could accept');
  expect((await call('POST', `/exchanges/${exchangeId}/respond`, { accept: true }, S)).status === 200, 'accept failed');
  let r = await call('POST', `/exchanges/${exchangeId}/confirm`, null, S);
  expect(r.data.status === 'accepted', 'completed too early');
  r = await call('POST', `/exchanges/${exchangeId}/confirm`, null, A);
  expect(r.data.status === 'completed', JSON.stringify(r.data));
  const wa = await call('GET', '/wallet', null, A); const ws = await call('GET', '/wallet', null, S);
  expect(wa.data.balance === 1 && wa.data.held === 0 && wa.data.spent === 2, `ahmed ${JSON.stringify(wa.data)}`);
  expect(ws.data.balance === 5 && ws.data.earned === 2, `sarah ${JSON.stringify(ws.data)}`);
});
await check('ledger records every movement', async () => {
  const t = await call('GET', '/wallet/transactions', null, S);
  const types = t.data.items.map(i => i.type);
  expect(types.includes('welcome') && types.includes('earn'), types.join(','));
});
await check('gRPC balance endpoint agrees with the ledger', async () => {
  const r = await call('GET', '/wallet/balance', null, S);
  expect(r.data.balance === 5, JSON.stringify(r.data));
});
await check('direct swap: no credits involved', async () => {
  const r = await call('POST', '/exchanges', { providerId: sarahId, skillId: sarahDesign, type: 'direct', returnSkillId: ahmedPython, durationMinutes: 60, message: 'Shall we swap Python for design?' }, A);
  expect(r.status === 201 && r.data.credits === 0, JSON.stringify(r.data));
  const c = await call('POST', `/exchanges/${r.data.id}/respond`, { accept: false }, S);
  expect(c.data.status === 'declined', JSON.stringify(c.data));
});

console.log('Experience Legacy & Problems (knowledge-service, HTTP)');
let expId;
await check('publish an experience', async () => {
  const r = await call('POST', '/experiences', { title: `Reducing scrap on an injection line ${run}`, field: 'Manufacturing', category: 'Engineering & Manufacturing', summary: 'How we cut scrap by 40% with simple checks.', challenge: 'Scrap rate on line 3 was above 12 percent every week.', approach: 'We added first-article checks and a daily five-minute review with operators.', lessons: 'Small daily habits beat big projects.', tags: ['quality', 'inventory', 'scrap'] }, S);
  expect(r.status === 201, JSON.stringify(r.data)); expId = r.data.id;
});
await check('publish a problem and see related experiences', async () => {
  const r = await call('POST', '/problems', { title: `Too much scrap and inventory waste ${run}`, field: 'Manufacturing', category: 'Engineering & Manufacturing', context: 'Small factory with three production lines and a tiny team.', challenge: 'Scrap and inventory waste keep growing every month.', helpNeeded: 'Practical, low-cost first steps', tags: ['scrap', 'quality'] }, A);
  expect(r.status === 201, JSON.stringify(r.data)); problemId = r.data.id;
  const d = await call('GET', `/problems/${problemId}`, null, A);
  expect(d.data.related.some(e => e.id === expId), 'related experience not found');
});
await check('community answers; author accepts -> helper earns a contribution credit', async () => {
  const r = await call('POST', `/problems/${problemId}/responses`, { kind: 'solution', body: 'Start with first-article inspection and a daily 5-minute review.', linkedExperienceId: expId }, S);
  expect(r.status === 201, JSON.stringify(r.data)); responseId = r.data.id;
  expect((await call('POST', `/problems/${problemId}/accept`, { responseId }, S)).status === 403, 'non-author accepted');
  const a = await call('POST', `/problems/${problemId}/accept`, { responseId }, A);
  expect(a.data.status === 'solved', JSON.stringify(a.data));
  await eventually(async () => {
    const w = await call('GET', '/wallet', null, S); expect(w.data.balance === 6, `balance ${w.data.balance}`);
  });
});

console.log('Messaging (messaging-service) + live delivery (long polling)');
await check('open conversation and deliver a message live to the other member', async () => {
  const o = await call('POST', '/conversations', { userId: sarahId }, A);
  expect(o.status === 201, JSON.stringify(o.data)); conversationId = o.data.conversation.id;
  // Sarah's long poll is waiting on the server before Alex sends the message.
  const after = new Date(Date.now() - 1000).toISOString();
  const poll = call('GET', `/conversations/${conversationId}/poll?after=${encodeURIComponent(after)}`, null, S);
  await new Promise(r => setTimeout(r, 1500));
  const sent = await call('POST', `/conversations/${conversationId}/messages`, { body: 'Hello Sarah! Ready for our session?', clientId: `c-${run}` }, A);
  expect(sent.status === 201, JSON.stringify(sent.data));
  const p = await poll;
  expect(p.status === 200 && p.data.items.some(m => m.body.startsWith('Hello Sarah')), `poll returned ${JSON.stringify(p.data)}`);
  const h = await call('GET', `/conversations/${conversationId}`, null, S);
  expect(h.data.messages.items.length === 1, 'message not persisted');
});
await check('the notification stream (SSE) sends the unread count', async () => {
  const ctrl = new AbortController();
  const res = await fetch(`${API}/notifications/stream?access_token=${encodeURIComponent(S)}`, { signal: ctrl.signal });
  expect(res.ok && res.headers.get('content-type')?.startsWith('text/event-stream'), `status ${res.status}`);
  const reader = res.body.getReader();
  let text = '';
  const until = Date.now() + 8000;
  while (!/\n\n/.test(text) && Date.now() < until) {
    const { value, done } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  ctrl.abort();
  expect(/event: notifications/.test(text) && /"unread":\d+/.test(text), text);
});
await check('outsiders cannot read the conversation', async () => {
  const outsider = await call('POST', '/auth/register', { name: 'Outsider Smoke', email: `smoke-out-${run}@example.test`, password: 'Outside2026!' });
  expect((await call('GET', `/conversations/${conversationId}`, null, outsider.data.token)).status === 403, 'outsider read it');
});

console.log('Notifications (event-driven)');
await check('Sarah was notified about the request, the completion and the solution', async () => {
  await eventually(async () => {
    const n = await call('GET', '/notifications', null, S);
    const titles = n.data.items.map(i => i.title).join(' | ');
    expect(/wants to learn/.test(titles) && /completed/.test(titles) && /accepted as the solution/.test(titles), titles);
  });
});

console.log('Administration');
await check('ordinary members cannot open admin routes (403)', async () => {
  expect((await call('GET', '/admin/overview', null, A)).status === 403, 'not forbidden');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
