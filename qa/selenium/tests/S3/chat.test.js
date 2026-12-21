// S3 - Amr Yasser (242537) - Module 5: Chat (real-time messaging through the API Gateway's Socket.IO layer)
// EP: valid text / empty / whitespace-only / multi-line.  BVA: body length 1, 4000, 4001.
const { TIMEOUT, assert, BASE_URL, By, Key, css, find, fill, click, loginAs, qaData, createDriver, runTest } = require('../../helpers');

const QA = qaData();
const A = QA.users.s3a.email, B = QA.users.s3b.email, PW = QA.password, C = QA.conversationId;
const BOX = 'textarea[aria-label="Message"]';
const SEND = 'button[aria-label="Send"]';
const MINE = '[data-testid="message"][data-mine="true"]';

async function openChat(driver, email = A) { await loginAs(driver, email, PW, `/messages?c=${C}`); return find(driver, css(BOX)); }
// Waits until the last own bubble contains text and is confirmed by the server (not pending).
async function waitDelivered(driver, text) {
  await driver.wait(async () => {
    const mine = await driver.findElements(css(MINE));
    if (!mine.length) return false;
    const last = mine[mine.length - 1];
    return (await last.getText()).includes(text) && (await last.getAttribute('data-pending')) === 'false';
  }, TIMEOUT, `Message "${text.slice(0, 30)}" was not delivered`);
}
const stamp = () => `QA ${Date.now()}`;

(async function chatTests() {
  console.log('\n=== S3 / CHAT ===');

  await runTest('S3-SEL-01', 'Opening a conversation shows the thread and composer', async driver => {
    await openChat(driver);
    await find(driver, By.xpath("//a[contains(@href,'/people/')][contains(.,'Nour')]"));
    assert.ok(await (await find(driver, css(SEND))).isDisplayed());
  });

  await runTest('S3-SEL-02', 'Message sent with the Send button is delivered', async driver => {
    const text = `${stamp()} via button`;
    const box = await openChat(driver);
    await box.sendKeys(text);
    await click(driver, SEND);
    await waitDelivered(driver, text);
  });

  await runTest('S3-SEL-03', 'Enter key sends the message', async driver => {
    const text = `${stamp()} via enter`;
    const box = await openChat(driver);
    await box.sendKeys(text, Key.ENTER);
    await waitDelivered(driver, text);
    assert.equal(await box.getAttribute('value'), '');
  });

  await runTest('S3-SEL-04', 'Send is disabled while the message is empty', async driver => {
    await openChat(driver);
    assert.equal(await (await find(driver, css(SEND))).isEnabled(), false);
  });

  await runTest('S3-SEL-05', 'Whitespace-only message cannot be sent', async driver => {
    const box = await openChat(driver);
    const before = (await driver.findElements(css(MINE))).length;
    await box.sendKeys('     ');
    assert.equal(await (await find(driver, css(SEND))).isEnabled(), false);
    await box.sendKeys(Key.ENTER);
    assert.equal((await driver.findElements(css(MINE))).length, before);
  });

  await runTest('S3-SEL-06', 'Shift+Enter adds a new line instead of sending', async driver => {
    const box = await openChat(driver);
    await box.sendKeys('line one', Key.chord(Key.SHIFT, Key.ENTER), 'line two');
    assert.equal(await box.getAttribute('value'), 'line one\nline two');
    await click(driver, SEND);
    await waitDelivered(driver, 'line two');
  });

  await runTest('S3-SEL-07', 'One-character message (min) is delivered', async driver => {
    const box = await openChat(driver);
    await box.sendKeys('k', Key.ENTER);
    await waitDelivered(driver, 'k');
  });

  await runTest('S3-SEL-08', 'Message of 4000 characters (max) is delivered', async driver => {
    await openChat(driver);
    const body = 'M'.repeat(3990) + Date.now().toString().slice(-10);
    await fill(driver, BOX, body);
    await click(driver, SEND);
    await waitDelivered(driver, body.slice(-10));
  });

  // Known defect DEF-002: over-long message only shows "Not sent" with no reason, and the composer has no limit.
  await runTest('S3-SEL-09', 'Message of 4001 characters (max+1) is refused with a clear reason', async driver => {
    const box = await openChat(driver);
    await fill(driver, BOX, 'X'.repeat(4001));
    await click(driver, SEND);
    await driver.wait(async () => (await driver.findElements(By.xpath("//*[@data-testid='message']//p[normalize-space()='Not sent']"))).length > 0, TIMEOUT);
    const max = await box.getAttribute('maxlength');
    const page = await driver.findElement(css('body')).getAttribute('textContent');
    assert.ok(max === '4000' || /4000/.test(page), 'Expected the 4000-character limit to be enforced or explained; UI only shows "Not sent"');
  }, true);

  await runTest('S3-SEL-10', 'Receiver sees the message live without reloading', async driver => {
    const other = await createDriver();
    try {
      await openChat(other, B);
      const text = `${stamp()} live`;
      const box = await openChat(driver, A);
      await box.sendKeys(text, Key.ENTER);
      await other.wait(async () => {
        const theirs = await other.findElements(css('[data-testid="message"][data-mine="false"]'));
        for (const m of theirs.slice(-3)) if ((await m.getText()).includes(text)) return true;
        return false;
      }, TIMEOUT, 'Receiver did not get the message in real time');
    } finally { await other.quit(); }
  });
})();
