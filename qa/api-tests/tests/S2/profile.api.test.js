// S2 - Shady Hany (245331) - Module 3: User Profile  (GET/PATCH /profiles/me, POST /auth/me/password)
const { QA, getJson, sendJson, login, auth } = require('../../helpers');
let token;
beforeAll(async () => { token = await login(QA.users.s2.email); });
const patch = body => sendJson('/profiles/me', 'PATCH', body, auth(token));

describe('S2 Profile API', () => {
  test('S2-API-01 - GET /profiles/me returns the profile', async () => {
    const { response, data } = await getJson('/profiles/me', auth(token));
    expect(response.status).toBe(200);
    expect(data.userId).toBe(QA.users.s2.id);
  });

  test('S2-API-02 - PATCH a valid headline returns 200 and stores it', async () => {
    const { response, data } = await patch({ headline: 'API tested headline' });
    expect(response.status).toBe(200);
    expect(data.headline).toBe('API tested headline');
  });

  test('S2-API-03 - Headline of 121 characters (max+1) returns 400 (negative)', async () => {
    const { response, data } = await patch({ headline: 'H'.repeat(121) });
    expect(response.status).toBe(400);
    expect(data.message).toContain('<=120');
  });

  test('S2-API-04 - yearsExperience 70 (max) returns 200', async () => {
    const { response, data } = await patch({ yearsExperience: 70 });
    expect(response.status).toBe(200);
    expect(data.yearsExperience).toBe(70);
  });

  test('S2-API-05 - yearsExperience 71 (max+1) returns 400 (negative)', async () => {
    const { response } = await patch({ yearsExperience: 71 });
    expect(response.status).toBe(400);
  });

  test('S2-API-06 - yearsExperience -1 (min-1) returns 400 (negative)', async () => {
    const { response, data } = await patch({ yearsExperience: -1 });
    expect(response.status).toBe(400);
    expect(data.message).toContain('>=0');
  });

  test('S2-API-07 - Unknown careerStage value returns 400 (negative)', async () => {
    const { response, data } = await patch({ careerStage: 'wizard' });
    expect(response.status).toBe(400);
    expect(data.message).toContain('careerStage');
  });

  test('S2-API-08 - 9 languages (max+1) returns 400 (negative)', async () => {
    const { response, data } = await patch({ languages: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] });
    expect(response.status).toBe(400);
    expect(data.message).toContain('<=8 items');
  });

  test('S2-API-09 - PATCH without a token returns 401 (negative)', async () => {
    const { response, data } = await sendJson('/profiles/me', 'PATCH', { headline: 'no token' });
    expect(response.status).toBe(401);
    expect(data.message).toBe('Please sign in to continue');
  });

  test('S2-API-10 - Change password with a wrong current password returns 400 (negative)', async () => {
    const t = await login(QA.users.s2pw.email);
    const { response, data } = await sendJson('/auth/me/password', 'POST', { currentPassword: 'NotMine2026', newPassword: 'NewPass2026' }, auth(t));
    expect(response.status).toBe(400);
    expect(data.message).toBe('Current password is incorrect');
  });
});
