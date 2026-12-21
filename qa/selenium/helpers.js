// Shared Selenium helpers (Lab 3 style): one fresh Chrome session per test case,
// explicit waits only (no fixed sleeps), screenshot evidence for every case.
const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const { Builder, Browser, By, until, Key, Select } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const API_URL = (process.env.API_URL || 'http://localhost:4000').replace(/\/$/, '');
const TIMEOUT = 20000; // generous: the dev server compiles pages on first use
const EVIDENCE = process.env.EVIDENCE_DIR || path.join(__dirname, '..', 'evidence', 'selenium');
const RESULTS = path.join(EVIDENCE, 'results.jsonl');
fs.mkdirSync(EVIDENCE, { recursive: true });

function qaData() {
  const file = path.join(__dirname, '..', 'setup', 'qa-data.json');
  if (!fs.existsSync(file)) throw new Error('Run "npm run setup" first: setup/qa-data.json is missing');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

async function createDriver() {
  const options = new chrome.Options().addArguments('--window-size=1366,900', '--lang=en-US');
  if (process.env.HEADLESS !== '0') options.addArguments('--headless=new', '--no-sandbox', '--disable-dev-shm-usage');
  if (process.env.CHROME_BIN) options.setChromeBinaryPath(process.env.CHROME_BIN);
  const builder = new Builder().forBrowser(Browser.CHROME).setChromeOptions(options);
  if (process.env.CHROMEDRIVER) builder.setChromeService(new chrome.ServiceBuilder(process.env.CHROMEDRIVER));
  return builder.build();
}

// ---------- element helpers (all with explicit waits) ----------
const css = s => By.css(s);
async function find(driver, locator) {
  const el = await driver.wait(until.elementLocated(locator), TIMEOUT, `Element not found: ${locator}`);
  await driver.wait(until.elementIsVisible(el), TIMEOUT);
  return el;
}
async function type(driver, selector, text, clear = true) {
  const el = await find(driver, css(selector));
  if (clear) { await el.sendKeys(Key.chord(Key.CONTROL, 'a'), Key.BACK_SPACE); }
  if (text) await el.sendKeys(text);
  return el;
}
// Large values are set through the React value setter (sendKeys of thousands of characters is slow).
async function fill(driver, selector, text) {
  const el = await find(driver, css(selector));
  await driver.executeScript(`
    const el = arguments[0], v = arguments[1];
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));`, el, text);
  return el;
}
async function click(driver, locator) {
  const el = await find(driver, typeof locator === 'string' ? css(locator) : locator);
  await driver.wait(until.elementIsEnabled(el), TIMEOUT);
  await driver.executeScript('arguments[0].scrollIntoView({block:"center"})', el);
  await el.click();
  return el;
}
const byText = (tag, text) => By.xpath(`//${tag}[normalize-space()=${JSON.stringify(text)}]`);
async function textOf(driver, selector) { return (await find(driver, css(selector))).getText(); }
async function waitText(driver, selector, expected) {
  const el = await find(driver, css(selector));
  await driver.wait(async () => (await el.getText()).includes(expected), TIMEOUT, `"${expected}" not shown in ${selector}`);
  return el.getText();
}
async function waitToast(driver, kind, expected) {
  return waitText(driver, `[data-testid="toast-${kind}"]`, expected);
}
async function waitUrl(driver, part) { await driver.wait(until.urlContains(part), TIMEOUT, `URL did not contain ${part}`); }
async function count(driver, selector) { return (await driver.findElements(css(selector))).length; }

// ---------- auth helpers ----------
async function apiLogin(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const data = await res.json();
  if (!res.ok) throw new Error(`API login failed for ${email}: ${data.message}`);
  return data.token;
}
async function api(method, p, body, token) {
  const res = await fetch(API_URL + p, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
// UI login through the real form.
async function login(driver, email, password) {
  await driver.get(`${BASE_URL}/login`);
  await type(driver, '#email', email);
  await type(driver, '#password', password);
  await click(driver, '[data-testid="login-submit"]');
}
// Fast login for non-auth modules: token injected the same way the app stores it.
async function loginAs(driver, email, password, landing = '/dashboard') {
  const token = await apiLogin(email, password);
  await driver.get(`${BASE_URL}/login`);
  await driver.executeScript('localStorage.setItem("sb.token", arguments[0])', token);
  await driver.get(BASE_URL + landing);
  return token;
}

// ---------- runner ----------
async function runTest(id, name, testFunction, knownDefect = false) {
  const driver = await createDriver();
  const started = Date.now();
  let status = 'Pass', message = '';
  try {
    await testFunction(driver);
    if (knownDefect) { console.log(`⚠ ${id} - ${name}: known defect was NOT reproduced`); }
    else console.log(`✓ ${id} - ${name}`);
  } catch (error) {
    message = error.message.split('\n')[0];
    if (knownDefect) { status = 'Fail'; console.log(`⚠ ${id} - KNOWN DEFECT REPRODUCED`); console.log(`  ${message}`); }
    else { status = 'Fail'; console.log(`✗ ${id} - ${name}`); console.log(`  ${message}`); process.exitCode = 1; }
  } finally {
    try { fs.writeFileSync(path.join(EVIDENCE, `${id}.png`), await driver.takeScreenshot(), 'base64'); } catch { /* browser gone */ }
    fs.appendFileSync(RESULTS, JSON.stringify({ id, name, status, message, knownDefect, ms: Date.now() - started, at: new Date().toISOString() }) + '\n');
    await driver.quit();
  }
}

const unique = prefix => `${prefix}.${Date.now()}${Math.floor(Math.random() * 1000)}@qa.skillbridge.dev`;

module.exports = {
  assert, By, until, Key, Select, BASE_URL, API_URL, TIMEOUT, qaData,
  css, find, type, fill, click, byText, textOf, waitText, waitToast, waitUrl, count,
  apiLogin, api, login, loginAs, runTest, unique, createDriver, EVIDENCE,
};
