// S2 - Shady Hany (245331) - Module 4: Search (skills and people, with filters)
// EP: matching / non-matching / special-character queries, filter classes.  BVA: 1-character query, page boundary.
const { TIMEOUT, assert, BASE_URL, By, Select, css, find, type, click, waitText, count, api, runTest } = require('../../helpers');

const SEARCH = 'input[type="search"]';
const CARD = '[data-testid="skill-card"]';
const PERSON = 'main a.card[href^="/people/"]';
const total = async q => (await api('GET', `/skills?${q}`)).body.total;
async function waitResults(driver, n) {
  if (n === 0) return find(driver, css('[data-testid="empty-state"]'));
  return waitText(driver, 'main', `${n} ${n === 1 ? 'result' : 'results'}`);
}

(async function searchTests() {
  console.log('\n=== S2 / SEARCH ===');

  await runTest('S2-SEL-11', 'Searching "python" lists only matching skills', async driver => {
    const expected = await total('q=python');
    await driver.get(`${BASE_URL}/skills`);
    await type(driver, SEARCH, 'python');
    await waitResults(driver, expected);
    const texts = await Promise.all((await driver.findElements(css(CARD))).map(c => c.getText()));
    assert.ok(texts.length > 0 && texts.every(t => /python/i.test(t)));
  });

  await runTest('S2-SEL-12', 'Search is case-insensitive (PYTHON = python)', async driver => {
    const expected = await total('q=python');
    await driver.get(`${BASE_URL}/skills`);
    await type(driver, SEARCH, 'PYTHON');
    await waitResults(driver, expected);
    assert.equal(await count(driver, CARD), expected);
  });

  await runTest('S2-SEL-13', 'Query with no match shows the empty state', async driver => {
    await driver.get(`${BASE_URL}/skills`);
    await type(driver, SEARCH, 'zzqxw');
    await waitText(driver, '[data-testid="empty-state"]', 'No skills match yet');
  });

  await runTest('S2-SEL-14', 'Special characters are treated as text, not a pattern', async driver => {
    await driver.get(`${BASE_URL}/skills`);
    await type(driver, SEARCH, '(.*');
    await waitText(driver, '[data-testid="empty-state"]', 'No skills match yet');
  });

  await runTest('S2-SEL-15', 'One-character query (min) returns results', async driver => {
    const expected = await total('q=a');
    await driver.get(`${BASE_URL}/skills`);
    await type(driver, SEARCH, 'a');
    await waitResults(driver, expected);
    assert.ok(expected > 0);
  });

  await runTest('S2-SEL-16', 'Level filter "Expert" shows only expert skills', async driver => {
    const expected = await total('level=expert');
    await driver.get(`${BASE_URL}/skills`);
    await new Select(await find(driver, css('select[aria-label="Level"]'))).selectByValue('expert');
    await waitResults(driver, expected);
    const texts = await Promise.all((await driver.findElements(css(CARD))).map(c => c.getText()));
    assert.ok(texts.every(t => t.includes('Expert')));
  });

  await runTest('S2-SEL-17', '"People learning" tab searches wanted skills', async driver => {
    const expected = await total('kind=wanted');
    await driver.get(`${BASE_URL}/skills`);
    await click(driver, By.xpath("//button[@role='tab'][starts-with(normalize-space(),'People learning')]"));
    await waitResults(driver, expected);
  });

  await runTest('S2-SEL-18', 'People search by name finds the person', async driver => {
    await driver.get(`${BASE_URL}/people`);
    await type(driver, SEARCH, 'laila');
    await driver.wait(async () => { const c = await driver.findElements(css(PERSON)); return c.length === 1 && /Laila/.test(await c[0].getText()); }, TIMEOUT);
  });

  await runTest('S2-SEL-19', 'People filter "Retired professional" lists only retired people', async driver => {
    const expected = (await api('GET', '/people?careerStage=retired')).body.total;
    await driver.get(`${BASE_URL}/people`);
    await click(driver, By.xpath("//button[normalize-space()='Retired professional']"));
    await driver.wait(async () => (await driver.findElements(css(PERSON))).length === expected, TIMEOUT);
    const texts = await Promise.all((await driver.findElements(css(PERSON))).map(c => c.getText()));
    assert.ok(texts.every(t => t.includes('Retired professional')));
  });

  await runTest('S2-SEL-20', 'Pagination moves to the last page', async driver => {
    const all = await total('kind=offered');
    const pages = Math.ceil(all / 12);
    await driver.get(`${BASE_URL}/skills`);
    await waitResults(driver, all);
    await click(driver, By.xpath("//nav[@aria-label='Pagination']//button[normalize-space()='Next']"));
    await waitText(driver, 'nav[aria-label="Pagination"]', `Page 2 of ${pages}`);
    assert.equal(await count(driver, CARD), Math.min(12, all - 12));
  });
})();
