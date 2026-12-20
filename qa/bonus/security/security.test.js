// CS442 Bonus - security testing of the SkillBridge API Gateway.
// JWT_SECRET must be the gateway's secret (only needed for SEC-05, the expired-session test).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const API = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
const QA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'setup', 'qa-data.json'), 'utf8'));
const SECRET = process.env.JWT_SECRET || 'dev-jwt-secret-change-me';

const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function sign(payload, secret = SECRET, alg = 'HS256') {
  const head = b64({ alg, typ: 'JWT' }), body = b64(payload);
  if (alg === 'none') return `${head}.${body}.`;
  return `${head}.${body}.${crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')}`;
}
async function call(method, p, body, token, extra = {}) {
  const res = await fetch(API + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra }, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => ({})) };
}
const now = () => Math.floor(Date.now() / 1000);
const claims = { sub: QA.users.s1.id, role: 'user', name: 'Malak QA Login' };

describe('Bonus - Security', () => {
  test('SEC-01 - NoSQL operator injection in login is rejected (400, not 200)', async () => {
    const r = await call('POST', '/auth/login', { email: { $ne: null }, password: { $ne: null } });
    expect(r.status).toBe(400);
  });

  test("SEC-02 - SQL-style injection string in email is rejected", async () => {
    const r = await call('POST', '/auth/login', { email: "' OR '1'='1' --", password: "' OR '1'='1" });
    expect(r.status).toBe(400);
  });

  test('SEC-03 - Stored XSS payload is kept as inert text (never transformed into markup by the API)', async () => {
    const login = await call('POST', '/auth/login', { email: QA.users.s3a.email, password: QA.password });
    const payload = '<img src=x onerror=alert(document.cookie)>';
    const r = await call('POST', `/conversations/${QA.conversationId}/messages`, { body: payload }, login.data.token);
    expect(r.status).toBe(201);
    expect(r.data.body).toBe(payload);                          // stored as plain text; React escapes it on render (see S3-KAT-03)
    expect(r.headers.get('content-type')).toMatch(/application\/json/); // never served as HTML
  });

  test('SEC-04 - Token with alg "none" is refused', async () => {
    const r = await call('GET', '/auth/me', undefined, sign({ ...claims, iat: now(), exp: now() + 3600 }, '', 'none'));
    expect(r.status).toBe(401);
  });

  test('SEC-05 - Session timeout: an expired token is refused', async () => {
    const r = await call('GET', '/auth/me', undefined, sign({ ...claims, iat: now() - 7200, exp: now() - 60 }));
    expect(r.status).toBe(401);
  });

  test('SEC-06 - Token signed with a different secret is refused', async () => {
    const r = await call('GET', '/auth/me', undefined, sign({ ...claims, iat: now(), exp: now() + 3600 }, 'attacker-secret'));
    expect(r.status).toBe(401);
  });

  test('SEC-07 - Normal user cannot call admin endpoints (403)', async () => {
    const login = await call('POST', '/auth/login', { email: QA.users.s1.email, password: QA.password });
    const r = await call('GET', '/admin/users', undefined, login.data.token);
    expect(r.status).toBe(403);
  });

  test('SEC-08 - Oversized JSON body is refused (413)', async () => {
    const r = await call('POST', '/auth/login', JSON.stringify({ email: 'a@b.co', password: 'x'.repeat(3 * 1024 * 1024) }));
    expect(r.status).toBe(413);
  });

  test('SEC-09 - API responses carry basic security headers (nosniff, frame protection)', async () => {
    const r = await call('GET', '/skills');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('x-frame-options') || r.headers.get('content-security-policy')).toBeTruthy();
  });

  test('SEC-10 - Brute force: repeated failed logins are throttled (429)', async () => {
    const limit = Number(process.env.RATE_LIMIT_AUTH_PER_MIN || 20);
    let throttled = 0;
    for (let i = 0; i < limit + 5; i++) {
      const r = await call('POST', '/auth/login', { email: 'brute.force@qa.skillbridge.dev', password: `guess${i}` });
      if (r.status === 429) throttled++;
    }
    expect(throttled).toBeGreaterThan(0);
  });
});
