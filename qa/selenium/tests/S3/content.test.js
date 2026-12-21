// S3 - Amr Yasser (242537) - Module 6: Content management (publish an experience + media attachments)
// EP: valid/invalid field classes, allowed/blocked file types.  BVA: title 7/8, summary 19, lessons 9, tags max 10.
const path = require('path');
const { TIMEOUT, assert, BASE_URL, By, Select, css, find, fill, click, waitText, waitToast, waitUrl, loginAs, qaData, runTest } = require('../../helpers');

const QA = qaData();
const A = QA.users.s3a.email, PW = QA.password;
const ERROR = '[data-testid="form-error"]';
const PUBLISH = By.xpath("//button[@type='submit'][contains(.,'Publish experience')]");
const fixture = f => path.join(__dirname, '..', '..', 'fixtures', f);

const VALID = {
  '#t': 'Reducing scrap on line 3 with daily huddles',
  '#s': 'Ten-minute shift huddles cut scrap by a third in two months.',
  '#f': 'Manufacturing',
  '#challenge': 'Scrap on line 3 was double the plant average and nobody knew why.',
  '#approach': 'We started a ten-minute huddle at every shift change and tracked defects on a whiteboard.',
  '#lessons': 'Operators already knew the causes; they needed a place to say it.',
};
async function openForm(driver) {
  await loginAs(driver, A, PW, '/experiences/new');
  const cat = await find(driver, css('#c'));
  await driver.wait(async () => (await cat.findElements(css('option'))).length > 1, TIMEOUT, 'Categories did not load');
  return cat;
}
async function fillForm(driver, overrides = {}) {
  const cat = await openForm(driver);
  const data = { ...VALID, ...overrides };
  for (const [sel, value] of Object.entries(data)) await fill(driver, sel, value);
  await new Select(cat).selectByIndex(1);
}

(async function contentTests() {
  console.log('\n=== S3 / CONTENT MANAGEMENT ===');

  await runTest('S3-SEL-11', 'Valid experience is published and opened', async driver => {
    await fillForm(driver);
    await click(driver, PUBLISH);
    await waitToast(driver, 'success', 'Your experience is published');
    await driver.wait(async () => /\/experiences\/exp_/.test(await driver.getCurrentUrl()), TIMEOUT);
    await waitText(driver, 'h1', 'Reducing scrap on line 3');
  });

  await runTest('S3-SEL-12', 'Title of 7 characters (min-1) is rejected', async driver => {
    await fillForm(driver, { '#t': 'Scrap 7' });
    await click(driver, PUBLISH);
    await waitText(driver, ERROR, 'descriptive title (8+ characters)');
  });

  await runTest('S3-SEL-13', 'Title of exactly 8 characters (min) is accepted', async driver => {
    await fillForm(driver, { '#t': 'Scrap 88' });
    await click(driver, PUBLISH);
    await waitToast(driver, 'success', 'Your experience is published');
  });

  await runTest('S3-SEL-14', 'Summary of 19 characters (min-1) is rejected', async driver => {
    await fillForm(driver, { '#s': 'S'.repeat(19) });
    await click(driver, PUBLISH);
    await waitText(driver, ERROR, 'short summary (20+ characters)');
  });

  await runTest('S3-SEL-15', 'Lessons learned of 9 characters (min-1) is rejected', async driver => {
    await fillForm(driver, { '#lessons': 'L'.repeat(9) });
    await click(driver, PUBLISH);
    await waitText(driver, ERROR, 'at least one lesson learned');
  });

  await runTest('S3-SEL-16', 'Empty required title is blocked before submit', async driver => {
    await fillForm(driver, { '#t': '' });
    await click(driver, PUBLISH);
    const t = await find(driver, css('#t'));
    assert.equal(await driver.executeScript('return arguments[0].validity.valueMissing', t), true);
    assert.ok((await driver.getCurrentUrl()).endsWith('/experiences/new'));
  });

  await runTest('S3-SEL-17', 'PNG image attachment is uploaded', async driver => {
    await openForm(driver);
    await driver.findElement(css('input[type="file"]')).sendKeys(fixture('diagram.png'));
    await find(driver, By.xpath("//span[normalize-space()='diagram.png']/following-sibling::span[normalize-space()='image']"));
  });

  await runTest('S3-SEL-18', 'Text file attachment is refused with a reason', async driver => {
    await openForm(driver);
    await driver.findElement(css('input[type="file"]')).sendKeys(fixture('notes.txt'));
    await waitToast(driver, 'error', 'notes.txt: Unsupported file type');
  });

  await runTest('S3-SEL-19', 'Tags accept at most 10 entries', async driver => {
    await openForm(driver);
    const input = await find(driver, css('#tags'));
    for (let i = 1; i <= 11; i++) await input.sendKeys(`tag${i}`, '\n');
    const chips = By.xpath("//input[@id='tags']/parent::div/span");
    await driver.wait(async () => (await driver.findElements(chips)).length === 10, TIMEOUT);
    assert.equal((await driver.findElements(chips)).length, 10);
  });

  await runTest('S3-SEL-20', 'Signed-out visitor is sent to login', async driver => {
    await driver.get(`${BASE_URL}/experiences/new`);
    await waitUrl(driver, '/login?next=%2Fexperiences%2Fnew');
  });
})();
