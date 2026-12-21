// S2 - Shady Hany (245331) - Module 3: User Profile (edit profile, display name, password)
// EP: valid/invalid field classes, enum career stage.  BVA: headline 120/121, years 0..70, languages max 8 items, name min 2.
const { TIMEOUT, assert, BASE_URL, By, Select, css, find, type, fill, click, waitToast, loginAs, qaData, api, apiLogin, runTest } = require('../../helpers');

const QA = qaData();
const S2 = QA.users.s2.email;
const S2PW = QA.users.s2pw.email;
const PW = QA.password;
const SAVE = By.xpath("//button[normalize-space()='Save profile']");

async function openProfile(driver) { await loginAs(driver, S2, PW, '/profile'); await find(driver, css('#h')); }
async function savedProfile() { const t = await apiLogin(S2, PW); return (await api('GET', '/profiles/me', null, t)).body; }
const chips = id => By.xpath(`//input[@id='${id}']/parent::div/span`);

(async function profileTests() {
  console.log('\n=== S2 / USER PROFILE ===');

  await runTest('S2-SEL-01', 'Valid headline is saved and persists after reload', async driver => {
    await openProfile(driver);
    await type(driver, '#h', 'QA engineer who loves clean APIs');
    await click(driver, SAVE);
    await waitToast(driver, 'success', 'Profile saved');
    await driver.navigate().refresh();
    const h = await find(driver, css('#h'));
    await driver.wait(async () => (await h.getAttribute('value')) === 'QA engineer who loves clean APIs', TIMEOUT);
  });

  await runTest('S2-SEL-02', 'Headline of exactly 120 characters (max) is saved', async driver => {
    await openProfile(driver);
    await fill(driver, '#h', 'H'.repeat(120));
    await click(driver, SAVE);
    await waitToast(driver, 'success', 'Profile saved');
    assert.equal((await savedProfile()).headline.length, 120);
  });

  await runTest('S2-SEL-03', 'Headline of 121 characters (max+1) is rejected', async driver => {
    await openProfile(driver);
    await fill(driver, '#h', 'H'.repeat(121));
    await click(driver, SAVE);
    await waitToast(driver, 'error', '<=120 characters');
  });

  await runTest('S2-SEL-04', 'Years of experience 70 (max) is saved', async driver => {
    await openProfile(driver);
    await type(driver, '#ye', '70');
    await click(driver, SAVE);
    await waitToast(driver, 'success', 'Profile saved');
    assert.equal((await savedProfile()).yearsExperience, 70);
  });

  await runTest('S2-SEL-05', 'Years of experience above 70 is clamped to 70', async driver => {
    await openProfile(driver);
    const el = await type(driver, '#ye', '75');
    assert.equal(await el.getAttribute('value'), '70');
  });

  await runTest('S2-SEL-06', 'Negative years of experience is clamped to 0', async driver => {
    await openProfile(driver);
    await fill(driver, '#ye', '-5');
    assert.equal(await (await find(driver, css('#ye'))).getAttribute('value'), '0');
  });

  await runTest('S2-SEL-07', 'Career stage change to Retired professional persists', async driver => {
    await openProfile(driver);
    await new Select(await find(driver, css('#cs'))).selectByValue('retired');
    await click(driver, SAVE);
    await waitToast(driver, 'success', 'Profile saved');
    assert.equal((await savedProfile()).careerStage, 'retired');
  });

  await runTest('S2-SEL-08', 'Languages accept at most 8 tags', async driver => {
    await openProfile(driver);
    const input = await find(driver, css('#la'));
    for (let i = 1; i <= 9; i++) await input.sendKeys(`Lang${i}`, '\n');
    await driver.wait(async () => (await driver.findElements(chips('la'))).length === 8, TIMEOUT);
    assert.equal((await driver.findElements(chips('la'))).length, 8);
  });

  await runTest('S2-SEL-09', 'Display name of 1 character (min-1) is blocked', async driver => {
    await loginAs(driver, S2, PW, '/settings');
    const n = await type(driver, '#n', 'A');
    await click(driver, By.xpath("//form[.//input[@id='n']]//button[@type='submit']"));
    assert.equal(await driver.executeScript('return arguments[0].validity.tooShort', n), true);
    assert.equal((await driver.findElements(css('[data-testid="toast-success"]'))).length, 0);
  });

  await runTest('S2-SEL-10', 'Change password with a wrong current password is refused', async driver => {
    await loginAs(driver, S2PW, PW, '/settings');
    await type(driver, '#cp', 'NotMyPassword1');
    await type(driver, '#np', 'NewPass2026');
    await click(driver, By.xpath("//button[normalize-space()='Change password']"));
    await waitToast(driver, 'error', 'Current password is incorrect');
  });
})();
