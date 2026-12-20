// S1 - Malak Fathallah (240307) - Module 1: Login
// Techniques: Equivalence Partitioning (valid / invalid credential classes) and
// Boundary Value Analysis (password length 0, 1, 128, 129).
const { assert, BASE_URL, TIMEOUT, until, css, find, type, click, waitText, waitUrl, login, qaData, runTest } = require('../../helpers');

const QA = qaData();
const S1 = QA.users.s1.email;
const PW = QA.password;
const ERROR = '[data-testid="form-error"]';

(async function loginTests() {
  console.log('\n=== S1 / LOGIN ===');

  // S1-SEL-01 (EP valid class): registered email + correct password
  await runTest('S1-SEL-01', 'Valid credentials sign the user in and open the dashboard', async driver => {
    await login(driver, S1, PW);
    await waitUrl(driver, '/dashboard');
    await waitText(driver, 'h1', 'Malak');
  });

  // S1-SEL-02 (EP invalid class): registered email + wrong password
  await runTest('S1-SEL-02', 'Wrong password shows a generic error', async driver => {
    await login(driver, S1, 'WrongPass2026!');
    assert.equal(await waitText(driver, ERROR, 'Incorrect email or password'), 'Incorrect email or password');
    assert.ok((await driver.getCurrentUrl()).includes('/login'));
  });

  // S1-SEL-03 (EP invalid class): email that is not registered - same message (no account enumeration)
  await runTest('S1-SEL-03', 'Unregistered email shows the same generic error', async driver => {
    await login(driver, 'nobody.here@skillbridge.dev', PW);
    await waitText(driver, ERROR, 'Incorrect email or password');
  });

  // S1-SEL-04 (EP invalid class): email without @
  await runTest('S1-SEL-04', 'Malformed email is rejected by validation', async driver => {
    await login(driver, 'qa.s1.skillbridge.dev', PW);
    await waitText(driver, ERROR, 'Invalid email address');
  });

  // S1-SEL-05 (BVA length 0): both fields empty
  await runTest('S1-SEL-05', 'Empty email and password are rejected', async driver => {
    await driver.get(`${BASE_URL}/login`);
    await click(driver, '[data-testid="login-submit"]');
    const msg = await waitText(driver, ERROR, 'Invalid email address');
    assert.match(msg, /password/i);
  });

  // S1-SEL-06 (BVA min = 1 character password): accepted by validation, refused by authentication
  await runTest('S1-SEL-06', 'One-character password reaches authentication and is refused', async driver => {
    await login(driver, S1, 'x');
    await waitText(driver, ERROR, 'Incorrect email or password');
  });

  // S1-SEL-07 (BVA max+1 = 129 characters)
  await runTest('S1-SEL-07', 'Password of 129 characters is rejected as too long', async driver => {
    await login(driver, S1, 'a'.repeat(129));
    await waitText(driver, ERROR, '<=128 characters');
  });

  // S1-SEL-08 (EP valid class variant): email in upper case is treated as the same account
  await runTest('S1-SEL-08', 'Email is case-insensitive at sign in', async driver => {
    await login(driver, S1.toUpperCase(), PW);
    await waitUrl(driver, '/dashboard');
  });

  // S1-SEL-09 (EP invalid class): password differs only in letter case
  await runTest('S1-SEL-09', 'Password is case-sensitive', async driver => {
    await login(driver, S1, PW.toLowerCase());
    await waitText(driver, ERROR, 'Incorrect email or password');
  });

  // S1-SEL-10 (EP: protected page while signed out) - redirect to login, then back after sign in
  await runTest('S1-SEL-10', 'Protected page redirects to login and returns after sign in', async driver => {
    await driver.get(`${BASE_URL}/profile`);
    await waitUrl(driver, '/login?next=%2Fprofile');
    await type(driver, '#email', S1);
    await type(driver, '#password', PW);
    await click(driver, '[data-testid="login-submit"]');
    await driver.wait(until.urlMatches(/\/profile$/), TIMEOUT);
    await find(driver, css('#h'));
  });
})();
