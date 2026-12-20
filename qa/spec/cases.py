"""Single source of truth for every CS442 test case (180 = 3 students x 2 modules x 3 tools x 10).

The Excel workbook, the test scenarios and the Katalon project are generated from this file.
Selenium (qa/selenium) and Jest/Postman (qa/api-tests) are hand-written with the SAME IDs;
qa/tools/check_ids.py verifies that every ID here exists in the code and vice versa.
"""

STUDENTS = {
    "S1": {"name": "Malak Fathallah", "id": "240307", "modules": ["Login", "Signup"]},
    "S2": {"name": "Shady Hany", "id": "245331", "modules": ["User Profile", "Search"]},
    "S3": {"name": "Amr Yasser", "id": "242537", "modules": ["Chat", "Content Management"]},
}
TOOLS = {"KAT": "Katalon Studio", "SEL": "Selenium WebDriver (JavaScript)", "API": "Postman + Jest"}

APP = "SkillBridge running (web :3000, API Gateway :4000); `node setup/accounts.mjs` executed"
SIGNED_OUT = APP + "; browser signed out"
S1U = "qa.s1@skillbridge.dev / QaPass2026!"
S2U = "qa.s2@skillbridge.dev / QaPass2026!"
S3U = "qa.s3a@skillbridge.dev / QaPass2026!"
S2_IN = APP + "; signed in as qa.s2@skillbridge.dev"
S3_IN = APP + "; signed in as qa.s3a@skillbridge.dev"
CHAT = S3_IN + "; QA conversation with Nour QA Receiver exists (conversationId in qa-data.json)"
EXPF = S3_IN + "; on /experiences/new with categories loaded"
TOK = lambda who: APP + f"; Bearer token obtained by POST /auth/login for {who}"
NOCHANGE = "No data changed; user stays on the same page"
STAYOUT = "User remains signed out; no token stored"


def C(id, suite, tech, desc, pre, data, expected, post, groovy=None):
    return dict(id=id, owner=id[:2], tool=id[3:6], suite=suite, tech=tech, desc=desc, pre=pre,
                data=data, expected=expected, post=post, groovy=groovy)


CASES = [
# ============================ S1  AMR  — LOGIN ============================
C("S1-SEL-01", "Login", "EP valid", "Sign in with a registered email and the correct password", SIGNED_OUT, S1U, "Redirect to /dashboard; heading greets 'Malak'", "User signed in; token stored in localStorage (sb.token)"),
C("S1-SEL-02", "Login", "EP invalid", "Sign in with a wrong password", SIGNED_OUT, "qa.s1@skillbridge.dev / WrongPass2026!", "Alert 'Incorrect email or password'; stays on /login", STAYOUT),
C("S1-SEL-03", "Login", "EP invalid", "Sign in with an email that is not registered", SIGNED_OUT, "nobody.here@skillbridge.dev / QaPass2026!", "Same generic alert 'Incorrect email or password' (no account enumeration)", STAYOUT),
C("S1-SEL-04", "Login", "EP invalid", "Sign in with a malformed email (no @)", SIGNED_OUT, "qa.s1.skillbridge.dev / QaPass2026!", "Alert 'email: Invalid email address'", STAYOUT),
C("S1-SEL-05", "Login", "BVA 0", "Submit the form with both fields empty", SIGNED_OUT, "email='' password=''", "Alert lists invalid email and empty password", STAYOUT),
C("S1-SEL-06", "Login", "BVA min (1)", "Password of 1 character passes validation and is refused by authentication", SIGNED_OUT, "qa.s1@skillbridge.dev / 'x'", "Alert 'Incorrect email or password'", STAYOUT),
C("S1-SEL-07", "Login", "BVA max+1 (129)", "Password of 129 characters", SIGNED_OUT, "qa.s1@skillbridge.dev / 'a' x 129", "Alert 'password: Too big: expected string to have <=128 characters'", STAYOUT),
C("S1-SEL-08", "Login", "EP valid", "Email typed in upper case", SIGNED_OUT, "QA.S1@SKILLBRIDGE.DEV / QaPass2026!", "Signed in; redirect to /dashboard (email is case-insensitive)", "User signed in"),
C("S1-SEL-09", "Login", "EP invalid", "Password differing only in letter case", SIGNED_OUT, "qa.s1@skillbridge.dev / qapass2026!", "Alert 'Incorrect email or password' (password is case-sensitive)", STAYOUT),
C("S1-SEL-10", "Login", "EP (protected route)", "Open /profile while signed out, then sign in", SIGNED_OUT, "/profile then " + S1U, "Redirect to /login?next=%2Fprofile; after sign in user lands on /profile", "User signed in on /profile"),

C("S1-KAT-01", "Login", "EP valid", "Sign in with a seeded account", SIGNED_OUT, "laila@skillbridge.dev / SkillBridge2026!", "Redirect to /dashboard; heading greets 'Laila'", "User signed in",
  "SB.loginUI('laila@skillbridge.dev', 'SkillBridge2026!')\nSB.expectUrl('/dashboard')\nSB.expectText('h1', 'Laila')"),
C("S1-KAT-02", "Login", "EP invalid", "Wrong password for an existing account", SIGNED_OUT, "ahmed@skillbridge.dev / Wrong12345", "Alert 'Incorrect email or password'", STAYOUT,
  "SB.loginUI('ahmed@skillbridge.dev', 'Wrong12345')\nSB.expectText(SB.ERROR, 'Incorrect email or password')"),
C("S1-KAT-03", "Login", "EP valid", "Email with leading/trailing spaces is trimmed", SIGNED_OUT, "'  sara@skillbridge.dev  ' / SkillBridge2026!", "Signed in; redirect to /dashboard", "User signed in",
  "SB.loginUI('  sara@skillbridge.dev  ', 'SkillBridge2026!')\nSB.expectUrl('/dashboard')"),
C("S1-KAT-04", "Login", "EP invalid", "Email without domain", SIGNED_OUT, "sara@ / SkillBridge2026!", "Alert containing 'valid email address'", STAYOUT,
  "SB.loginUI('sara@', 'SkillBridge2026!')\nSB.expectText(SB.ERROR, 'valid email address')"),
C("S1-KAT-05", "Login", "BVA 0", "Password empty, email valid", SIGNED_OUT, "qa.s1@skillbridge.dev / ''", "Alert mentions 'password' (>=1 characters)", STAYOUT,
  "SB.loginUI(GlobalVariable.S1_EMAIL, '')\nSB.expectText(SB.ERROR, 'password')"),
C("S1-KAT-06", "Login", "BVA 0", "Email empty, password valid", SIGNED_OUT, "'' / QaPass2026!", "Alert 'email: Invalid email address'", STAYOUT,
  "SB.loginUI('', GlobalVariable.QA_PASSWORD)\nSB.expectText(SB.ERROR, 'Invalid email address')"),
C("S1-KAT-07", "Login", "BVA max+1 (129)", "Password of 129 characters", SIGNED_OUT, "qa.s1@skillbridge.dev / 'p' x 129", "Alert '<=128 characters'", STAYOUT,
  "SB.loginUI(GlobalVariable.S1_EMAIL, 'p' * 129)\nSB.expectText(SB.ERROR, '<=128 characters')"),
C("S1-KAT-08", "Login", "BVA max (128)", "Password of exactly 128 characters", SIGNED_OUT, "qa.s1@skillbridge.dev / 'p' x 128", "Accepted by validation, refused: 'Incorrect email or password'", STAYOUT,
  "SB.loginUI(GlobalVariable.S1_EMAIL, 'p' * 128)\nSB.expectText(SB.ERROR, 'Incorrect email or password')"),
C("S1-KAT-09", "Login", "EP (session end)", "Sign out from the account menu", APP + "; signed in as qa.s1", S1U, "After 'Sign out' the token is removed and /profile redirects to /login", "User signed out",
  "SB.loginUI(GlobalVariable.S1_EMAIL, GlobalVariable.QA_PASSWORD)\nSB.expectUrl('/dashboard')\nSB.click('button[aria-haspopup=\"menu\"]')\nSB.clickText('button', 'Sign out')\nSB.go('/profile')\nSB.expectUrl('/login')"),
C("S1-KAT-10", "Login", "EP invalid (suspended)", "Sign in with a suspended account", SIGNED_OUT + "; qa.suspended account suspended by admin", "qa.suspended@skillbridge.dev / QaPass2026!", "Alert 'This account is suspended. Contact the SkillBridge team.'", STAYOUT,
  "SB.loginUI('qa.suspended@skillbridge.dev', GlobalVariable.QA_PASSWORD)\nSB.expectText(SB.ERROR, 'suspended')"),

C("S1-API-01", "Login", "EP valid", "POST /auth/login with valid credentials", APP, S1U, "200; body has a 3-part JWT token and user.email; no passwordHash", "Token issued"),
C("S1-API-02", "Login", "EP invalid (negative)", "POST /auth/login with a wrong password", APP, "qa.s1@skillbridge.dev / WrongPass2026!", "401 'Incorrect email or password'", "No token issued"),
C("S1-API-03", "Login", "EP invalid (negative)", "POST /auth/login with an unknown email", APP, "nobody.here@skillbridge.dev", "401 with the same message", "No token issued"),
C("S1-API-04", "Login", "EP invalid (negative)", "POST /auth/login with a malformed email", APP, "qa.s1.skillbridge.dev", "400 'email: Invalid email address'", "No token issued"),
C("S1-API-05", "Login", "BVA 0 (negative)", "POST /auth/login with an empty body", APP, "{}", "400 message names email and password", "No token issued"),
C("S1-API-06", "Login", "BVA max (128)", "Password of 128 characters", APP, "'a' x 128", "401 (passes validation, wrong password)", "No token issued"),
C("S1-API-07", "Login", "BVA max+1 (negative)", "Password of 129 characters", APP, "'a' x 129", "400 '<=128 characters'", "No token issued"),
C("S1-API-08", "Login", "EP valid", "GET /auth/me with a valid token", TOK("qa.s1"), "Authorization: Bearer <token>", "200; account.email = qa.s1@skillbridge.dev", "None"),
C("S1-API-09", "Login", "EP invalid (negative)", "GET /auth/me with a tampered token", TOK("qa.s1"), "token with last 2 characters changed", "401 (signature verified at the API Gateway)", "None"),
C("S1-API-10", "Login", "EP invalid (negative)", "POST /auth/login for a suspended account", APP, "qa.suspended@skillbridge.dev", "403 'This account is suspended...'", "No token issued"),

# ============================ S1  AMR  — SIGNUP ============================
C("S1-SEL-11", "Signup", "EP valid", "Register with valid name, unique email and strong password", SIGNED_OUT, "Malak Tester / unique email / Welcome2026", "Redirect to /onboarding; token stored", "New account + empty profile + wallet with 3 credits created"),
C("S1-SEL-12", "Signup", "BVA min-1 (1)", "Name of 1 character", SIGNED_OUT, "name='A'", "Alert 'Name must have at least 2 characters'", "No account created"),
C("S1-SEL-13", "Signup", "BVA min (2)", "Name of exactly 2 characters", SIGNED_OUT, "name='Al'", "Account created; /onboarding", "New account created"),
C("S1-SEL-14", "Signup", "BVA min-1 (7)", "Password of 7 characters", SIGNED_OUT, "abc1234", "Client-side alert 'Use at least 8 characters with letters and numbers.'; request not sent", "No account created"),
C("S1-SEL-15", "Signup", "BVA min (8)", "Password of exactly 8 characters", SIGNED_OUT, "abcd1234", "Account created; /onboarding", "New account created"),
C("S1-SEL-16", "Signup", "EP invalid", "Password with letters only", SIGNED_OUT, "abcdefghij", "Alert mentions 'letters and numbers'", "No account created"),
C("S1-SEL-17", "Signup", "EP invalid", "Password with digits only", SIGNED_OUT, "1234567890", "Alert mentions 'letters and numbers'", "No account created"),
C("S1-SEL-18", "Signup", "EP invalid", "Email that is already registered", SIGNED_OUT, "qa.s1@skillbridge.dev", "Alert 'An account with this email already exists'", "No account created"),
C("S1-SEL-19", "Signup", "EP invalid", "Email without domain", SIGNED_OUT, "malak.tester@", "Alert 'email: Enter a valid email address'", "No account created"),
C("S1-SEL-20", "Signup", "BVA max+1 (61)", "Name of 61 characters", SIGNED_OUT, "'A' x 61", "Alert 'name: Too big: expected string to have <=60 characters'", "No account created"),

C("S1-KAT-11", "Signup", "EP valid", "Register a new account", SIGNED_OUT, "Katalon Tester / unique email / Welcome2026", "Redirect to /onboarding", "New account created",
  "SB.register('Katalon Tester', SB.uniqueEmail('kat11'), 'Welcome2026')\nSB.expectUrl('/onboarding')"),
C("S1-KAT-12", "Signup", "BVA max (60)", "Name of exactly 60 characters", SIGNED_OUT, "'K' x 60", "Account created; /onboarding", "New account created",
  "SB.register('K' * 60, SB.uniqueEmail('kat12'), 'Welcome2026')\nSB.expectUrl('/onboarding')"),
C("S1-KAT-13", "Signup", "BVA 0", "Empty name", SIGNED_OUT, "name=''", "Alert 'Name must have at least 2 characters'", "No account created",
  "SB.register('', SB.uniqueEmail('kat13'), 'Welcome2026')\nSB.expectText(SB.ERROR, 'at least 2 characters')"),
C("S1-KAT-14", "Signup", "BVA max (128)", "Password of exactly 128 characters (letters + digits)", SIGNED_OUT, "'a1' x 64", "Account created; /onboarding", "New account created",
  "SB.register('Katalon Tester', SB.uniqueEmail('kat14'), 'a1' * 64)\nSB.expectUrl('/onboarding')"),
C("S1-KAT-15", "Signup", "BVA max+1 (129)", "Password of 129 characters", SIGNED_OUT, "'a1' x 64 + 'a'", "Alert '<=128 characters'", "No account created",
  "SB.register('Katalon Tester', SB.uniqueEmail('kat15'), ('a1' * 64) + 'a')\nSB.expectText(SB.ERROR, '<=128 characters')"),
C("S1-KAT-16", "Signup", "BVA max (120)", "Email of exactly 120 characters", SIGNED_OUT, "113-char local part + '@qa.dev'", "Account created; /onboarding", "New account created",
  "SB.register('Katalon Tester', SB.emailOfLength(120), 'Welcome2026')\nSB.expectUrl('/onboarding')"),
C("S1-KAT-17", "Signup", "BVA max+1 (121)", "Email of 121 characters", SIGNED_OUT, "114-char local part + '@qa.dev'", "Alert '<=120 characters'", "No account created",
  "SB.register('Katalon Tester', SB.emailOfLength(121), 'Welcome2026')\nSB.expectText(SB.ERROR, '<=120 characters')"),
C("S1-KAT-18", "Signup", "EP invalid (inline)", "Weak password shows the inline hint while typing", SIGNED_OUT, "abc", "Field hint 'Add more characters, letters and numbers' is displayed", "Nothing submitted",
  "SB.open('/register')\nSB.type('#password', 'abc')\nSB.expectText('form', 'Add more characters, letters and numbers')"),
C("S1-KAT-19", "Signup", "EP invalid", "Existing email typed in another letter case", SIGNED_OUT, "QA.S1@SKILLBRIDGE.DEV", "Alert 'An account with this email already exists'", "No account created",
  "SB.register('Katalon Dup', 'QA.S1@SKILLBRIDGE.DEV', 'Welcome2026')\nSB.expectText(SB.ERROR, 'already exists')"),
C("S1-KAT-20", "Signup", "EP navigation", "'Sign in' link on the register page", SIGNED_OUT, "click 'Sign in'", "Navigates to /login", "None",
  "SB.open('/register')\nSB.clickText('a', 'Sign in')\nSB.expectUrl('/login')"),

C("S1-API-11", "Signup", "EP valid", "POST /auth/register valid", APP, "Malak Api / unique email / Welcome2026", "201 with token and user.email", "Account created"),
C("S1-API-12", "Signup", "EP invalid (negative)", "Duplicate email", APP, "qa.s1@skillbridge.dev", "409 'An account with this email already exists'", "No account created"),
C("S1-API-13", "Signup", "BVA min-1 (negative)", "Name of 1 character", APP, "name='A'", "400 'Name must have at least 2 characters'", "No account created"),
C("S1-API-14", "Signup", "BVA max (60)", "Name of 60 characters", APP, "'N' x 60", "201", "Account created"),
C("S1-API-15", "Signup", "BVA max+1 (negative)", "Name of 61 characters", APP, "'N' x 61", "400 '<=60'", "No account created"),
C("S1-API-16", "Signup", "BVA min-1 (negative)", "Password of 7 characters", APP, "abc1234", "400 'Password must have at least 8 characters'", "No account created"),
C("S1-API-17", "Signup", "EP invalid (negative)", "Password without digits", APP, "abcdefghij", "400 'Password must contain letters and numbers'", "No account created"),
C("S1-API-18", "Signup", "BVA max (120)", "Email of 120 characters", APP, "113-char local part + '@qa.dev'", "201", "Account created"),
C("S1-API-19", "Signup", "BVA max+1 (negative)", "Email of 121 characters", APP, "114-char local part + '@qa.dev'", "400 '<=120'", "No account created"),
C("S1-API-20", "Signup", "BVA 0 (negative)", "Empty body", APP, "{}", "400 message names the missing fields", "No account created"),

# ============================ S2  SHADY — USER PROFILE ============================
C("S2-SEL-01", "User Profile", "EP valid", "Save a valid headline and reload", S2_IN, "headline='QA engineer who loves clean APIs'", "Toast 'Profile saved'; value still shown after reload", "Profile headline updated"),
C("S2-SEL-02", "User Profile", "BVA max (120)", "Headline of exactly 120 characters", S2_IN, "'H' x 120", "Toast 'Profile saved'; stored headline length 120", "Profile updated"),
C("S2-SEL-03", "User Profile", "BVA max+1 (121)", "Headline of 121 characters", S2_IN, "'H' x 121", "Error toast 'headline: Too big ... <=120 characters'", "Profile unchanged"),
C("S2-SEL-04", "User Profile", "BVA max (70)", "Years of experience = 70", S2_IN, "70", "Toast 'Profile saved'; stored yearsExperience 70", "Profile updated"),
C("S2-SEL-05", "User Profile", "BVA max+1 (UI clamp)", "Type 75 into years of experience", S2_IN, "75", "Field value is clamped to 70", "Nothing saved"),
C("S2-SEL-06", "User Profile", "BVA min-1 (UI clamp)", "Type -5 into years of experience", S2_IN, "-5", "Field value is clamped to 0", "Nothing saved"),
C("S2-SEL-07", "User Profile", "EP valid (enum)", "Change career stage to Retired professional", S2_IN, "careerStage=retired", "Toast 'Profile saved'; stored careerStage 'retired'", "Profile updated"),
C("S2-SEL-08", "User Profile", "BVA max+1 (8 tags)", "Add 9 languages", S2_IN, "Lang1..Lang9 (Enter after each)", "Only 8 language chips are kept", "Nothing saved"),
C("S2-SEL-09", "User Profile", "BVA min-1 (1)", "Display name of 1 character on Settings", S2_IN + "; on /settings", "name='A'", "Browser blocks submit (validity.tooShort); no success toast", "Name unchanged"),
C("S2-SEL-10", "User Profile", "EP invalid", "Change password with a wrong current password", APP + "; signed in as qa.s2pw on /settings", "current=NotMyPassword1 new=NewPass2026", "Error toast 'Current password is incorrect'", "Password unchanged"),

C("S2-KAT-01", "User Profile", "EP valid", "Save a valid bio", S2_IN, "bio='Katalon bio text.'", "Toast 'Profile saved'", "Profile updated",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')\nSB.fill('#b', 'Katalon bio text.')\nSB.clickText('button', 'Save profile')\nSB.expectToast('success', 'Profile saved')"),
C("S2-KAT-02", "User Profile", "BVA max (1500)", "Bio of exactly 1500 characters", S2_IN, "'b' x 1500", "Toast 'Profile saved'", "Profile updated",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')\nSB.fill('#b', 'b' * 1500)\nSB.clickText('button', 'Save profile')\nSB.expectToast('success', 'Profile saved')"),
C("S2-KAT-03", "User Profile", "BVA max+1 (1501)", "Bio of 1501 characters", S2_IN, "'b' x 1501", "Error toast 'bio: Too big ... <=1500 characters'", "Profile unchanged",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')\nSB.fill('#b', 'b' * 1501)\nSB.clickText('button', 'Save profile')\nSB.expectToast('error', '<=1500 characters')"),
C("S2-KAT-04", "User Profile", "BVA max (80)", "Location of exactly 80 characters", S2_IN, "'L' x 80", "Toast 'Profile saved'", "Profile updated",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')\nSB.fill('#lo', 'L' * 80)\nSB.clickText('button', 'Save profile')\nSB.expectToast('success', 'Profile saved')"),
C("S2-KAT-05", "User Profile", "BVA max+1 (81)", "Location of 81 characters", S2_IN, "'L' x 81", "Error toast 'location: Too big ... <=80 characters'", "Profile unchanged",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')\nSB.fill('#lo', 'L' * 81)\nSB.clickText('button', 'Save profile')\nSB.expectToast('error', '<=80 characters')"),
C("S2-KAT-06", "User Profile", "EP valid", "Change display name on Settings", S2_IN + "; on /settings", "name='Shady QA Profile'", "Toast 'Name updated everywhere'", "Name updated, new token issued",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/settings')\nSB.fill('#n', 'Shady QA Profile')\nSB.click(\"form:has(#n) button[type='submit']\")\nSB.expectToast('success', 'Name updated everywhere')"),
C("S2-KAT-07", "User Profile", "BVA min-1 (new password 5)", "New password too short", APP + "; signed in as qa.s2pw on /settings", "current=QaPass2026! new=abc12", "Error toast 'newPassword: Password must have at least 8 characters'", "Password unchanged",
  "SB.loginAs(GlobalVariable.S2PW_EMAIL, '/settings')\nSB.type('#cp', GlobalVariable.QA_PASSWORD)\nSB.type('#np', 'abc12')\nSB.clickText('button', 'Change password')\nSB.expectToast('error', 'at least 8 characters')"),
C("S2-KAT-08", "User Profile", "EP valid", "Change password then change it back", APP + "; signed in as qa.s2pw on /settings", "QaPass2026! -> TempPass2026 -> QaPass2026!", "Toast 'Password changed' twice", "Password restored to QaPass2026!",
  "SB.loginAs(GlobalVariable.S2PW_EMAIL, '/settings')\nSB.type('#cp', GlobalVariable.QA_PASSWORD)\nSB.type('#np', 'TempPass2026')\nSB.clickText('button', 'Change password')\nSB.expectToast('success', 'Password changed')\nSB.type('#cp', 'TempPass2026')\nSB.type('#np', GlobalVariable.QA_PASSWORD)\nSB.clickText('button', 'Change password')\nSB.expectToast('success', 'Password changed')"),
C("S2-KAT-09", "User Profile", "EP (protected route)", "Open /profile while signed out", SIGNED_OUT, "/profile", "Redirect to /login?next=%2Fprofile", "None",
  "SB.open('/profile')\nSB.expectUrl('/login?next=%2Fprofile')"),
C("S2-KAT-10", "User Profile", "EP valid", "Remove a professional field chip and save", S2_IN + "; profile has field 'Testing'", "click 'Remove Testing'", "Chip disappears; toast 'Profile saved'", "Field list updated",
  "SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')\nSB.click('button[aria-label=\"Remove Testing\"]')\nSB.clickText('button', 'Save profile')\nSB.expectToast('success', 'Profile saved')"),

C("S2-API-01", "User Profile", "EP valid", "GET /profiles/me", TOK("qa.s2"), "-", "200; userId matches qa.s2", "None"),
C("S2-API-02", "User Profile", "EP valid", "PATCH /profiles/me valid headline", TOK("qa.s2"), "{headline:'API tested headline'}", "200; headline stored", "Profile updated"),
C("S2-API-03", "User Profile", "BVA max+1 (negative)", "Headline of 121 characters", TOK("qa.s2"), "'H' x 121", "400 '<=120'", "Profile unchanged"),
C("S2-API-04", "User Profile", "BVA max (70)", "yearsExperience 70", TOK("qa.s2"), "70", "200; yearsExperience 70", "Profile updated"),
C("S2-API-05", "User Profile", "BVA max+1 (negative)", "yearsExperience 71", TOK("qa.s2"), "71", "400 '<=70'", "Profile unchanged"),
C("S2-API-06", "User Profile", "BVA min-1 (negative)", "yearsExperience -1", TOK("qa.s2"), "-1", "400 '>=0'", "Profile unchanged"),
C("S2-API-07", "User Profile", "EP invalid (negative)", "careerStage outside the enum", TOK("qa.s2"), "'wizard'", "400 'careerStage: Invalid option...'", "Profile unchanged"),
C("S2-API-08", "User Profile", "BVA max+1 (negative)", "9 languages", TOK("qa.s2"), "['a'..'i']", "400 '<=8 items'", "Profile unchanged"),
C("S2-API-09", "User Profile", "EP invalid (negative)", "PATCH /profiles/me without a token", APP, "no Authorization header", "401 'Please sign in to continue' (blocked at the gateway)", "Profile unchanged"),
C("S2-API-10", "User Profile", "EP invalid (negative)", "POST /auth/me/password wrong current password", TOK("qa.s2pw"), "current=NotMine2026", "400 'Current password is incorrect'", "Password unchanged"),

# ============================ S2  SHADY — SEARCH ============================
C("S2-SEL-11", "Search", "EP valid (match)", "Search skills for 'python'", APP, "q=python", "Result count equals API total; every card mentions Python", "None"),
C("S2-SEL-12", "Search", "EP valid (case)", "Search 'PYTHON' in upper case", APP, "q=PYTHON", "Same number of results as 'python'", "None"),
C("S2-SEL-13", "Search", "EP invalid (no match)", "Search a word that matches nothing", APP, "q=zzqxw", "Empty state 'No skills match yet'", "None"),
C("S2-SEL-14", "Search", "EP invalid (special chars)", "Search regex characters", APP, "q='(.*'", "Empty state; no error (input escaped)", "None"),
C("S2-SEL-15", "Search", "BVA min (1 char)", "One-character query", APP, "q=a", "Results shown; count equals API total", "None"),
C("S2-SEL-16", "Search", "EP filter", "Level filter 'Expert'", APP, "level=expert", "Only cards with level badge 'Expert'", "None"),
C("S2-SEL-17", "Search", "EP filter (tab)", "Switch to 'People learning' tab", APP, "kind=wanted", "Result count equals API total for wanted skills", "None"),
C("S2-SEL-18", "Search", "EP valid", "Search people by name", APP, "/people q=laila", "Exactly one card: Laila Mostafa", "None"),
C("S2-SEL-19", "Search", "EP filter", "People filter 'Retired professional'", APP, "careerStage=retired", "Only retired people listed; count equals API total", "None"),
C("S2-SEL-20", "Search", "BVA (last page)", "Go to the next (last) page of skills", APP, "page 2 of 2, pageSize 12", "'Page 2 of 2'; remaining cards (total-12) shown", "None"),

C("S2-KAT-11", "Search", "EP valid (match)", "Search skills for 'lean'", APP, "q=lean", "At least one card mentioning 'Lean'", "None",
  "SB.open('/skills')\nSB.type(SB.SEARCH, 'lean')\nSB.expectText(SB.SKILL_CARD, 'Lean')"),
C("S2-KAT-12", "Search", "EP valid (spaces)", "Query with surrounding spaces", APP, "q='  python  '", "Same results as 'python' (3 results)", "None",
  "SB.open('/skills')\nSB.type(SB.SEARCH, '  python  ')\nSB.expectText('main', SB.apiTotal('/skills?q=python') + ' results')"),
C("S2-KAT-13", "Search", "BVA max+1 (61 chars)", "Very long query (61 characters)", APP, "'q' x 61", "Empty state; no error", "None",
  "SB.open('/skills')\nSB.type(SB.SEARCH, 'q' * 61)\nSB.expectVisible(SB.EMPTY)"),
C("S2-KAT-14", "Search", "EP filter", "Format filter 'Online'", APP, "format=online", "Every card shows 'Online'", "None",
  "SB.open('/skills')\nSB.select('select[aria-label=\"Format\"]', 'online')\nSB.expectText(SB.SKILL_CARD, 'Online')"),
C("S2-KAT-15", "Search", "EP filter", "Category chip filter", APP, "first category chip", "Chip is pressed; results limited to that category", "None",
  "SB.open('/skills')\nSB.click('main button[aria-pressed=\"false\"]')\nSB.expectVisible('main button[aria-pressed=\"true\"]')\nSB.expectVisible(SB.SKILL_CARD)"),
C("S2-KAT-16", "Search", "EP combined", "Query + level filter together", APP, "q=python, level=Beginner", "Results match both conditions or empty state", "None",
  "SB.open('/skills')\nSB.type(SB.SEARCH, 'python')\nSB.select('select[aria-label=\"Level\"]', 'beginner')\nSB.expectText('main', SB.apiTotal('/skills?q=python&level=beginner') + ' result')"),
C("S2-KAT-17", "Search", "EP invalid (no match)", "People search with no match", APP, "/people q=zzqxw", "Empty state 'Nobody found'", "None",
  "SB.open('/people')\nSB.type(SB.SEARCH, 'zzqxw')\nSB.expectText(SB.EMPTY, 'Nobody found')"),
C("S2-KAT-18", "Search", "EP valid", "Clear search restores the full list", APP, "type 'python' then click 'Clear search'", "Full result count shown again", "None",
  "SB.open('/skills')\nSB.type(SB.SEARCH, 'python')\nSB.click('button[aria-label=\"Clear search\"]')\nSB.expectText('main', SB.apiTotal('/skills') + ' results')"),
C("S2-KAT-19", "Search", "EP valid (deep link)", "Open /skills?q=python directly", APP, "/skills?q=python", "Search box pre-filled with 'python'; filtered results", "None",
  "SB.open('/skills?q=python')\nSB.expectValue(SB.SEARCH, 'python')\nSB.expectText('main', SB.apiTotal('/skills?q=python') + ' results')"),
C("S2-KAT-20", "Search", "EP (signed out)", "Signed-out visitor sees 'Join to learn' on cards", SIGNED_OUT, "/skills", "Cards show 'Join to learn' link instead of 'Request'", "None",
  "SB.open('/skills')\nSB.expectText(SB.SKILL_CARD, 'Join to learn')"),

C("S2-API-11", "Search", "EP valid", "GET /skills?q=python", APP, "q=python", "200; total>0; every item mentions python", "None"),
C("S2-API-12", "Search", "EP valid (case)", "GET /skills?q=PYTHON", APP, "q=PYTHON", "Same total as q=python", "None"),
C("S2-API-13", "Search", "BVA (negative input)", "pageSize=1000", APP, "pageSize=1000", "200; pageSize clamped to 30", "None"),
C("S2-API-14", "Search", "BVA (negative input)", "page=0", APP, "page=0", "200; page corrected to 1", "None"),
C("S2-API-15", "Search", "EP invalid (negative)", "Regex characters in q", APP, "q='(.*'", "200; total 0 (escaped, no regex injection)", "None"),
C("S2-API-16", "Search", "EP filter", "level=expert", APP, "level=expert", "Every item has level 'expert'", "None"),
C("S2-API-17", "Search", "EP filter", "kind=wanted", APP, "kind=wanted", "200; items are learning goals (currentLevel)", "None"),
C("S2-API-18", "Search", "EP valid", "GET /people?q=laila", APP, "q=laila", "total 1; name Laila Mostafa", "None"),
C("S2-API-19", "Search", "BVA (negative input)", "/people pageSize=1000", APP, "pageSize=1000", "pageSize clamped to 48", "None"),
C("S2-API-20", "Search", "EP invalid (negative)", "Unknown level value", APP, "level=guru", "200 with empty result (not 500)", "None"),

# ============================ S3  MALAK — CHAT ============================
C("S3-SEL-01", "Chat", "EP valid", "Open the QA conversation", CHAT, "/messages?c=<conversationId>", "Thread header shows 'Nour QA Receiver'; composer and Send visible", "None"),
C("S3-SEL-02", "Chat", "EP valid", "Send a message with the Send button", CHAT, "'QA <timestamp> via button'", "Own bubble appears and is confirmed (not pending)", "Message stored"),
C("S3-SEL-03", "Chat", "EP valid", "Send a message with the Enter key", CHAT, "'QA <timestamp> via enter' + Enter", "Delivered; composer cleared", "Message stored"),
C("S3-SEL-04", "Chat", "BVA 0", "Empty composer", CHAT, "''", "Send button disabled", "Nothing sent"),
C("S3-SEL-05", "Chat", "EP invalid", "Whitespace-only message", CHAT, "5 spaces + Enter", "Send disabled; no new bubble", "Nothing sent"),
C("S3-SEL-06", "Chat", "EP valid (multi-line)", "Shift+Enter inserts a new line", CHAT, "'line one' Shift+Enter 'line two'", "Composer holds two lines; sent as one message", "Message stored"),
C("S3-SEL-07", "Chat", "BVA min (1)", "One-character message", CHAT, "'k'", "Delivered", "Message stored"),
C("S3-SEL-08", "Chat", "BVA max (4000)", "Message of 4000 characters", CHAT, "'M' x 3990 + 10 digits", "Delivered and readable in the thread; layout intact", "Message stored"),
C("S3-SEL-09", "Chat", "BVA max+1 (4001)", "Message of 4001 characters", CHAT, "'X' x 4001", "Composer enforces 4000 or the UI explains the limit", "Nothing stored"),
C("S3-SEL-10", "Chat", "EP valid (real time)", "Receiver gets the message live (two browsers)", CHAT + "; second browser signed in as qa.s3b on the same thread", "'QA <timestamp> live'", "Message appears in receiver's thread without reload (Socket.IO via gateway)", "Message stored + delivered"),

C("S3-KAT-01", "Chat", "EP valid", "Start a chat from a person's profile", S3_IN, "/people/<s3b id> -> 'Message'", "Opens /messages?c=<conversation id>", "Conversation exists",
  "SB.loginAs(GlobalVariable.S3A_EMAIL, '/people/' + GlobalVariable.S3B_ID)\nSB.clickText('button', 'Message')\nSB.expectUrl('/messages?c=cnv_')"),
C("S3-KAT-02", "Chat", "EP valid (Unicode)", "Arabic text and emoji", CHAT, "'مرحبا يا نور 👋'", "Delivered exactly as typed", "Message stored",
  "SB.openChat()\nSB.type(SB.COMPOSER, 'مرحبا يا نور 👋')\nSB.click(SB.SEND)\nSB.expectLastMine('مرحبا يا نور')"),
C("S3-KAT-03", "Chat", "EP invalid (XSS)", "HTML in a message is shown as text", CHAT, "'<b>bold</b><img src=x onerror=alert(1)>'", "Bubble shows the literal text; no element rendered, no alert", "Message stored as text",
  "SB.openChat()\nSB.fill(SB.COMPOSER, '<b>bold</b><img src=x onerror=alert(1)>')\nSB.click(SB.SEND)\nSB.expectLastMine('<b>bold</b>')"),
C("S3-KAT-04", "Chat", "EP valid", "Messages persist after reload", CHAT, "send 'persist <ts>' then reload", "Message still in the thread after refresh", "Message stored",
  "String t = 'persist ' + System.currentTimeMillis()\nSB.openChat()\nSB.type(SB.COMPOSER, t)\nSB.click(SB.SEND)\nSB.expectLastMine(t)\nWebUI.refresh()\nSB.expectLastMine(t)"),
C("S3-KAT-05", "Chat", "EP valid", "Conversation list shows the last message preview", CHAT, "send 'preview <ts>'", "List item shows 'You: preview <ts>'", "Message stored",
  "String t = 'preview ' + System.currentTimeMillis()\nSB.openChat()\nSB.type(SB.COMPOSER, t)\nSB.click(SB.SEND)\nSB.expectText('a[href*=\"/messages?c=\"]', 'You: ' + t)"),
C("S3-KAT-06", "Chat", "EP invalid", "Unknown conversation id in the URL", S3_IN, "/messages?c=cnv_doesnotexist", "Redirect back to /messages (no crash)", "None",
  "SB.loginAs(GlobalVariable.S3A_EMAIL, '/messages?c=cnv_doesnotexist')\nSB.expectUrlEndsWith('/messages')"),
C("S3-KAT-07", "Chat", "EP (protected route)", "Open /messages signed out", SIGNED_OUT, "/messages", "Redirect to /login?next=%2Fmessages", "None",
  "SB.open('/messages')\nSB.expectUrl('/login?next=%2Fmessages')"),
C("S3-KAT-08", "Chat", "BVA max-1 (3999)", "Message of 3999 characters (with spaces)", CHAT, "'ab ' x 1333", "Delivered", "Message stored",
  "SB.openChat()\nSB.fill(SB.COMPOSER, 'ab ' * 1333)\nSB.click(SB.SEND)\nSB.expectLastMine('ab ab ab')"),
C("S3-KAT-09", "Chat", "EP valid (ordering)", "Two quick messages keep their order", CHAT, "'first <ts>' then 'second <ts>'", "'second' bubble is after 'first'", "Messages stored",
  "String t = '' + System.currentTimeMillis()\nSB.openChat()\nSB.type(SB.COMPOSER, 'first ' + t + '\\n')\nSB.type(SB.COMPOSER, 'second ' + t + '\\n')\nSB.expectLastMine('second ' + t)"),
C("S3-KAT-10", "Chat", "BVA min (1)", "Send button becomes enabled after 1 character", CHAT, "'a'", "Send enabled", "Nothing sent",
  "SB.openChat()\nSB.type(SB.COMPOSER, 'a')\nWebUI.verifyElementClickable(SB.css(SB.SEND))"),

C("S3-API-01", "Chat", "EP valid", "GET /conversations", TOK("qa.s3a"), "-", "200; list contains the QA conversation", "None"),
C("S3-API-02", "Chat", "EP valid", "POST /conversations with an existing user", TOK("qa.s3a"), "{userId: s3b id}", "200/201; same conversation id (idempotent)", "None"),
C("S3-API-03", "Chat", "EP invalid (negative)", "Conversation with yourself", TOK("qa.s3a"), "{userId: own id}", "400", "No conversation created"),
C("S3-API-04", "Chat", "EP invalid (negative)", "Conversation with a user that does not exist", TOK("qa.s3a"), "{userId:'usr_doesnotexist'}", "404 'User not found'", "No conversation created"),
C("S3-API-05", "Chat", "EP valid", "Send a valid message", TOK("qa.s3a"), "{body:'api message <ts>'}", "201; senderId = s3a", "Message stored; live event emitted"),
C("S3-API-06", "Chat", "EP invalid (negative)", "Whitespace-only message", TOK("qa.s3a"), "{body:'   '}", "400 'Message cannot be empty'", "Nothing stored"),
C("S3-API-07", "Chat", "BVA max (4000)", "Message of 4000 characters", TOK("qa.s3a"), "'w ' x 2000", "201", "Message stored"),
C("S3-API-08", "Chat", "BVA max+1 (negative)", "Message of 4001 characters", TOK("qa.s3a"), "'w' x 4001", "400", "Nothing stored"),
C("S3-API-09", "Chat", "EP invalid (negative)", "Outsider reads the conversation", TOK("qa.s3c"), "GET /conversations/<id>", "403", "None"),
C("S3-API-10", "Chat", "EP invalid (negative)", "Send without a token", APP, "no Authorization header", "401", "Nothing stored"),

# ============================ S3  MALAK — CONTENT MANAGEMENT ============================
C("S3-SEL-11", "Content Management", "EP valid", "Publish a valid experience", EXPF, "valid title/summary/field/category/challenge/approach/lessons", "Toast 'Your experience is published...'; experience page opens", "Experience stored and listed"),
C("S3-SEL-12", "Content Management", "BVA min-1 (7)", "Title of 7 characters", EXPF, "'Scrap 7'", "Alert 'Give your experience a descriptive title (8+ characters)'", "Nothing stored"),
C("S3-SEL-13", "Content Management", "BVA min (8)", "Title of exactly 8 characters", EXPF, "'Scrap 88'", "Published", "Experience stored"),
C("S3-SEL-14", "Content Management", "BVA min-1 (19)", "Summary of 19 characters", EXPF, "'S' x 19", "Alert 'Write a short summary (20+ characters)'", "Nothing stored"),
C("S3-SEL-15", "Content Management", "BVA min-1 (9)", "Lessons learned of 9 characters", EXPF, "'L' x 9", "Alert 'Share at least one lesson learned'", "Nothing stored"),
C("S3-SEL-16", "Content Management", "BVA 0", "Empty required title", EXPF, "title=''", "Browser blocks submit (validity.valueMissing); stays on /experiences/new", "Nothing stored"),
C("S3-SEL-17", "Content Management", "EP valid (file type)", "Attach a PNG image", EXPF, "fixtures/diagram.png", "Attachment row 'diagram.png' of kind 'image'", "File stored by media-service"),
C("S3-SEL-18", "Content Management", "EP invalid (file type)", "Attach a .txt file", EXPF, "fixtures/notes.txt", "Error toast 'notes.txt: Unsupported file type...'", "Nothing stored"),
C("S3-SEL-19", "Content Management", "BVA max+1 (11 tags)", "Enter 11 tags", EXPF, "tag1..tag11", "Only 10 tag chips kept", "Nothing stored"),
C("S3-SEL-20", "Content Management", "EP (protected route)", "Open /experiences/new signed out", SIGNED_OUT, "/experiences/new", "Redirect to /login?next=%2Fexperiences%2Fnew", "None"),

C("S3-KAT-11", "Content Management", "EP valid (kind)", "Publish as 'Case study'", EXPF, "kind=case_study + valid fields", "Toast 'Your experience is published'", "Case study stored",
  "SB.openExperienceForm()\nSB.clickText('button', 'Case study')\nSB.fillExperience([:])\nSB.clickText('button', 'Publish experience')\nSB.expectToast('success', 'Your experience is published')"),
C("S3-KAT-12", "Content Management", "BVA max (140)", "Title of exactly 140 characters", EXPF, "'T' x 140", "Published", "Experience stored",
  "SB.openExperienceForm()\nSB.fillExperience(['#t': 'T' * 140])\nSB.clickText('button', 'Publish experience')\nSB.expectToast('success', 'Your experience is published')"),
C("S3-KAT-13", "Content Management", "BVA max+1 (141)", "Title of 141 characters", EXPF, "'T' x 141", "Alert 'title: Too big ... <=140 characters'", "Nothing stored",
  "SB.openExperienceForm()\nSB.fillExperience(['#t': 'T' * 141])\nSB.clickText('button', 'Publish experience')\nSB.expectText(SB.ERROR, '<=140 characters')"),
C("S3-KAT-14", "Content Management", "EP valid (file type)", "Attach a PDF document", EXPF, "fixtures/checklist.pdf", "Attachment row 'checklist.pdf' of kind 'document'", "File stored",
  "SB.openExperienceForm()\nSB.attach('checklist.pdf')\nSB.expectText('form', 'checklist.pdf')\nSB.expectText('form', 'document')"),
C("S3-KAT-15", "Content Management", "EP valid", "Remove an attachment before publishing", EXPF, "attach diagram.png then 'Remove diagram.png'", "Row disappears", "Nothing published",
  "SB.openExperienceForm()\nSB.attach('diagram.png')\nSB.click('button[aria-label=\"Remove diagram.png\"]')\nSB.expectGone('button[aria-label=\"Remove diagram.png\"]')"),
C("S3-KAT-16", "Content Management", "BVA max (400)", "Summary of exactly 400 characters", EXPF, "'S' x 400", "Published", "Experience stored",
  "SB.openExperienceForm()\nSB.fillExperience(['#s': 'S' * 400])\nSB.clickText('button', 'Publish experience')\nSB.expectToast('success', 'Your experience is published')"),
C("S3-KAT-17", "Content Management", "BVA max+1 (401)", "Summary of 401 characters", EXPF, "'S' x 401", "Alert 'summary: Too big ... <=400 characters'", "Nothing stored",
  "SB.openExperienceForm()\nSB.fillExperience(['#s': 'S' * 401])\nSB.clickText('button', 'Publish experience')\nSB.expectText(SB.ERROR, '<=400 characters')"),
C("S3-KAT-18", "Content Management", "BVA min-1 (19)", "Challenge of 19 characters", EXPF, "'C' x 19", "Alert 'Describe the challenge (20+ characters)'", "Nothing stored",
  "SB.openExperienceForm()\nSB.fillExperience(['#challenge': 'C' * 19])\nSB.clickText('button', 'Publish experience')\nSB.expectText(SB.ERROR, 'Describe the challenge (20+ characters)')"),
C("S3-KAT-19", "Content Management", "BVA min-1 (19)", "Approach of 19 characters", EXPF, "'A' x 19", "Alert 'Explain what you did (20+ characters)'", "Nothing stored",
  "SB.openExperienceForm()\nSB.fillExperience(['#approach': 'A' * 19])\nSB.clickText('button', 'Publish experience')\nSB.expectText(SB.ERROR, 'Explain what you did (20+ characters)')"),
C("S3-KAT-20", "Content Management", "EP navigation", "Cancel returns to the previous page", S3_IN + "; came from /experiences", "click 'Cancel'", "Back on /experiences", "Nothing stored",
  "SB.loginAs(GlobalVariable.S3A_EMAIL, '/experiences')\nSB.go('/experiences/new')\nSB.clickText('button', 'Cancel')\nSB.expectUrlEndsWith('/experiences')"),

C("S3-API-11", "Content Management", "EP valid", "POST /experiences valid", TOK("qa.s3a"), "valid experience JSON", "201; id starts with exp_", "Experience stored; event published on Redis"),
C("S3-API-12", "Content Management", "BVA min-1 (negative)", "Title of 7 characters", TOK("qa.s3a"), "'Scrap 7'", "400 '8+ characters'", "Nothing stored"),
C("S3-API-13", "Content Management", "BVA max (140)", "Title of 140 characters", TOK("qa.s3a"), "'T' x 140", "201", "Experience stored"),
C("S3-API-14", "Content Management", "BVA max+1 (negative)", "Title of 141 characters", TOK("qa.s3a"), "'T' x 141", "400 '<=140'", "Nothing stored"),
C("S3-API-15", "Content Management", "BVA max+1 (negative)", "11 tags", TOK("qa.s3a"), "t0..t10", "400 'tags: ... <=10 items'", "Nothing stored"),
C("S3-API-16", "Content Management", "EP invalid (negative)", "Attachment URL outside SkillBridge", TOK("qa.s3a"), "url=https://evil.example/a.png", "400 'Attachments must be uploaded through SkillBridge'", "Nothing stored"),
C("S3-API-17", "Content Management", "EP valid (file type)", "POST /media PNG", TOK("qa.s3a"), "diagram.png (image/png)", "201; kind image; url /media/<id>", "File stored"),
C("S3-API-18", "Content Management", "EP invalid (negative)", "POST /media text/plain", TOK("qa.s3a"), "notes.txt (text/plain)", "400 'Unsupported file type...'", "Nothing stored"),
C("S3-API-19", "Content Management", "EP invalid (negative)", "POST /media without a token", APP, "diagram.png", "401", "Nothing stored"),
C("S3-API-20", "Content Management", "BVA max+1 (negative)", "Image of 8 MB + 1 byte", TOK("qa.s3a"), "8,388,609 bytes image/png", "413 'This image is too large (max 8 MB)'", "Nothing stored"),
]

assert len(CASES) == 180, len(CASES)
assert len({c["id"] for c in CASES}) == 180
for c in CASES:
    if c["tool"] == "KAT":
        assert c["groovy"], c["id"]
