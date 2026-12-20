// S1 - Malak Fathallah (240307) - Module 2: Signup  (POST /auth/register)
const { sendJson, uniqueEmail } = require('../../helpers');
const register = body => sendJson('/auth/register', 'POST', body);

describe('S1 Signup API', () => {
  test('S1-API-11 - Valid registration returns 201 with a token', async () => {
    const email = uniqueEmail('api.reg');
    const { response, data } = await register({ name: 'Malak Api', email, password: 'Welcome2026' });
    expect(response.status).toBe(201);
    expect(data.token).toBeDefined();
    expect(data.user.email).toBe(email);
  });

  test('S1-API-12 - Duplicate email returns 409 (negative)', async () => {
    const { response, data } = await register({ name: 'Malak Dup', email: 'qa.s1@skillbridge.dev', password: 'Welcome2026' });
    expect(response.status).toBe(409);
    expect(data.message).toBe('An account with this email already exists');
  });

  test('S1-API-13 - Name of 1 character (min-1) returns 400 (negative)', async () => {
    const { response, data } = await register({ name: 'A', email: uniqueEmail('api.n1'), password: 'Welcome2026' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('Name must have at least 2 characters');
  });

  test('S1-API-14 - Name of 60 characters (max) returns 201', async () => {
    const { response } = await register({ name: 'N'.repeat(60), email: uniqueEmail('api.n60'), password: 'Welcome2026' });
    expect(response.status).toBe(201);
  });

  test('S1-API-15 - Name of 61 characters (max+1) returns 400 (negative)', async () => {
    const { response, data } = await register({ name: 'N'.repeat(61), email: uniqueEmail('api.n61'), password: 'Welcome2026' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('<=60');
  });

  test('S1-API-16 - Password of 7 characters (min-1) returns 400 (negative)', async () => {
    const { response, data } = await register({ name: 'Malak Api', email: uniqueEmail('api.p7'), password: 'abc1234' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('at least 8 characters');
  });

  test('S1-API-17 - Password without digits returns 400 (negative)', async () => {
    const { response, data } = await register({ name: 'Malak Api', email: uniqueEmail('api.pl'), password: 'abcdefghij' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('letters and numbers');
  });

  test('S1-API-18 - Email of 120 characters (max) returns 201', async () => {
    const local = `m${Date.now()}`.padEnd(113, 'x');
    const { response } = await register({ name: 'Malak Api', email: `${local}@qa.dev`, password: 'Welcome2026' });
    expect(`${local}@qa.dev`).toHaveLength(120);
    expect(response.status).toBe(201);
  });

  test('S1-API-19 - Email of 121 characters (max+1) returns 400 (negative)', async () => {
    const local = `m${Date.now()}`.padEnd(114, 'x');
    const { response, data } = await register({ name: 'Malak Api', email: `${local}@qa.dev`, password: 'Welcome2026' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('<=120');
  });

  test('S1-API-20 - Missing fields return 400 (negative)', async () => {
    const { response, data } = await register({});
    expect(response.status).toBe(400);
    expect(data.message).toMatch(/name/);
  });
});
