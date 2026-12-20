// S2 - Shady Hany (245331) - Module 4: Search  (GET /skills, GET /people)
const { getJson } = require('../../helpers');

describe('S2 Search API', () => {
  test('S2-API-11 - q=python returns only matching skills', async () => {
    const { response, data } = await getJson('/skills?q=python');
    expect(response.status).toBe(200);
    expect(data.total).toBeGreaterThan(0);
    for (const { skill } of data.items) expect(`${skill.name} ${skill.description} ${(skill.tags || []).join(' ')}`.toLowerCase()).toContain('python');
  });

  test('S2-API-12 - Search is case-insensitive', async () => {
    const lower = await getJson('/skills?q=python');
    const upper = await getJson('/skills?q=PYTHON');
    expect(upper.data.total).toBe(lower.data.total);
  });

  test('S2-API-13 - pageSize=1000 is clamped to 30 (BVA, negative input)', async () => {
    const { response, data } = await getJson('/skills?pageSize=1000');
    expect(response.status).toBe(200);
    expect(data.pageSize).toBe(30);
  });

  test('S2-API-14 - page=0 is corrected to page 1 (BVA, negative input)', async () => {
    const { response, data } = await getJson('/skills?page=0');
    expect(response.status).toBe(200);
    expect(data.page).toBe(1);
  });

  test('S2-API-15 - Regex characters are escaped, not executed (negative)', async () => {
    const { response, data } = await getJson(`/skills?q=${encodeURIComponent('(.*')}`);
    expect(response.status).toBe(200);
    expect(data.total).toBe(0);
  });

  test('S2-API-16 - level=expert returns only expert skills', async () => {
    const { data } = await getJson('/skills?level=expert&pageSize=30');
    expect(data.total).toBeGreaterThan(0);
    for (const { skill } of data.items) expect(skill.level).toBe('expert');
  });

  test('S2-API-17 - kind=wanted returns learning goals', async () => {
    const { response, data } = await getJson('/skills?kind=wanted');
    expect(response.status).toBe(200);
    expect(data.items[0].skill.currentLevel).toBeDefined();
  });

  test('S2-API-18 - GET /people?q=laila finds exactly one person', async () => {
    const { data } = await getJson('/people?q=laila');
    expect(data.total).toBe(1);
    expect(data.items[0].name).toContain('Laila');
  });

  test('S2-API-19 - /people pageSize=1000 is clamped to 48', async () => {
    const { data } = await getJson('/people?pageSize=1000');
    expect(data.pageSize).toBe(48);
  });

  test('S2-API-20 - Unknown level value returns an empty result, not an error (negative)', async () => {
    const { response, data } = await getJson('/skills?level=guru');
    expect(response.status).toBe(200);
    expect(data.total).toBe(0);
  });
});
