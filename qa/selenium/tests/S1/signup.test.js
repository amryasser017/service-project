// S1 - Malak Fathallah (240307) - Module 2: Signup (registration)
// EP: valid/invalid name, email, password classes.  BVA: name 1/2/61, password 7/8 characters.
const { assert, BASE_URL, css, find, type, click, waitText, waitUrl, unique, runTest } = require('../../helpers');

const ERROR = '[data-testid="form-error"]';
async function register(driver, name, email, password) {
  await driver.get(`${BASE_URL}/register`);
  await type(driver, '#name', name);
  await type(driver, '#email', email);
  await type(driver, '#password', password);
  await click(driver, '[data-testid="register-submit"]');
}

(async function signupTests() {
  console.log('\n=== S1 / SIGNUP ===');

  await runTest('S1-SEL-11', 'Valid registration opens onboarding', async driver => {
    await register(driver, 'Malak Tester', unique('s1.reg'), 'Welcome2026');
    await waitUrl(driver, '/onboarding');
    assert.ok(await driver.executeScript('return !!localStorage.getItem("sb.token")'));
  });

  await runTest('S1-SEL-12', 'Name with 1 character (min-1) is rejected', async driver => {
    await register(driver, 'A', unique('s1.n1'), 'Welcome2026');
    await waitText(driver, ERROR, 'Name must have at least 2 characters');
  });

  await runTest('S1-SEL-13', 'Name with exactly 2 characters (min) is accepted', async driver => {
    await register(driver, 'Al', unique('s1.n2'), 'Welcome2026');
    await waitUrl(driver, '/onboarding');
  });

  await runTest('S1-SEL-14', 'Password with 7 characters (min-1) is blocked on the client', async driver => {
    await register(driver, 'Malak Tester', unique('s1.p7'), 'abc1234');
    await waitText(driver, ERROR, 'Use at least 8 characters with letters and numbers.');
    assert.ok((await driver.getCurrentUrl()).includes('/register'));
  });

  await runTest('S1-SEL-15', 'Password with exactly 8 characters (min) is accepted', async driver => {
    await register(driver, 'Malak Tester', unique('s1.p8'), 'abcd1234');
    await waitUrl(driver, '/onboarding');
  });

  await runTest('S1-SEL-16', 'Password with letters only is rejected', async driver => {
    await register(driver, 'Malak Tester', unique('s1.pl'), 'abcdefghij');
    await waitText(driver, ERROR, 'letters and numbers');
  });

  await runTest('S1-SEL-17', 'Password with digits only is rejected', async driver => {
    await register(driver, 'Malak Tester', unique('s1.pd'), '1234567890');
    await waitText(driver, ERROR, 'letters and numbers');
  });

  await runTest('S1-SEL-18', 'Email already registered is refused', async driver => {
    await register(driver, 'Malak Duplicate', 'qa.s1@skillbridge.dev', 'Welcome2026');
    await waitText(driver, ERROR, 'An account with this email already exists');
  });

  await runTest('S1-SEL-19', 'Email without domain is rejected', async driver => {
    await register(driver, 'Malak Tester', 'malak.tester@', 'Welcome2026');
    await waitText(driver, ERROR, 'valid email address');
  });

  await runTest('S1-SEL-20', 'Name with 61 characters (max+1) is rejected', async driver => {
    await register(driver, 'A'.repeat(61), unique('s1.n61'), 'Welcome2026');
    await waitText(driver, ERROR, '<=60 characters');
  });
})();
