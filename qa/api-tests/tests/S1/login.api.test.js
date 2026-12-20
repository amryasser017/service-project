// S1 - Malak Fathallah (240307) - Module 1: Login  (POST /auth/login, GET /auth/me)
const { QA, PASSWORD, getJson, sendJson, auth } = require('../../helpers');
const S1 = QA.users.s1.email;

describe('S1 Login API', () => {
  test('S1-API-01 - Valid credentials return 200 with a JWT and the account', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', { email: S1, password: PASSWORD });
    expect(response.status).toBe(200);
    expect(data.token.split('.')).toHaveLength(3);
    expect(data.user.email).toBe(S1);
    expect(data.user.passwordHash).toBeUndefined();
  });

  test('S1-API-02 - Wrong password returns 401 (negative)', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', { email: S1, password: 'WrongPass2026!' });
    expect(response.status).toBe(401);
    expect(data.message).toBe('Incorrect email or password');
  });

  test('S1-API-03 - Unknown email returns the same 401 message (negative)', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', { email: 'nobody.here@skillbridge.dev', password: PASSWORD });
    expect(response.status).toBe(401);
    expect(data.message).toBe('Incorrect email or password');
  });

  test('S1-API-04 - Malformed email returns 400 (negative)', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', { email: 'qa.s1.skillbridge.dev', password: PASSWORD });
    expect(response.status).toBe(400);
    expect(data.message).toContain('Invalid email address');
  });

  test('S1-API-05 - Empty body returns 400 listing both fields (negative)', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', {});
    expect(response.status).toBe(400);
    expect(data.message).toMatch(/email/);
    expect(data.message).toMatch(/password/);
  });

  test('S1-API-06 - Password of 128 characters (max) passes validation and gets 401', async () => {
    const { response } = await sendJson('/auth/login', 'POST', { email: S1, password: 'a'.repeat(128) });
    expect(response.status).toBe(401);
  });

  test('S1-API-07 - Password of 129 characters (max+1) returns 400 (negative)', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', { email: S1, password: 'a'.repeat(129) });
    expect(response.status).toBe(400);
    expect(data.message).toContain('<=128');
  });

  test('S1-API-08 - GET /auth/me with the token returns the signed-in account', async () => {
    const { data: login } = await sendJson('/auth/login', 'POST', { email: S1, password: PASSWORD });
    const { response, data } = await getJson('/auth/me', auth(login.token));
    expect(response.status).toBe(200);
    expect(data.account.email).toBe(S1);
  });

  test('S1-API-09 - GET /auth/me with a tampered token returns 401 (negative)', async () => {
    const { data: login } = await sendJson('/auth/login', 'POST', { email: S1, password: PASSWORD });
    const tampered = login.token.slice(0, -2) + (login.token.endsWith('A') ? 'BB' : 'AA');
    const { response } = await getJson('/auth/me', auth(tampered));
    expect(response.status).toBe(401);
  });

  test('S1-API-10 - Suspended account gets 403 (negative)', async () => {
    const { response, data } = await sendJson('/auth/login', 'POST', { email: QA.users.suspended.email, password: PASSWORD });
    expect(response.status).toBe(403);
    expect(data.message).toContain('suspended');
  });
});
