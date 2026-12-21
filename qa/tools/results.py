"""Loads the real execution results (cycle1 = build 1.0.0, cycle2 = build 1.0.1) for the docs."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
EVID = os.path.join(HERE, '..', 'evidence')


def _selenium(cycle):
    f = os.path.join(EVID, cycle, 'selenium-screenshots', 'results.jsonl')
    out = {}
    if os.path.exists(f):
        for line in open(f, encoding='utf-8'):
            if line.strip():
                r = json.loads(line)
                out[r['id']] = r
    return out


def _jest(cycle):
    f = os.path.join(EVID, cycle, 'jest-results.json')
    out = {}
    if os.path.exists(f):
        for suite in json.load(open(f, encoding='utf-8'))['testResults']:
            for a in suite['assertionResults']:
                m = re.match(r'(S\d-API-\d+)', a['title'])
                if m:
                    msg = ' '.join(a.get('failureMessages') or [])
                    msg = re.sub(r'\x1b\[[0-9;]*m', '', msg)
                    msg = ' '.join(l.strip() for l in msg.split('\n')[:4] if l.strip())
                    out[m.group(1)] = {'status': 'Pass' if a['status'] == 'passed' else 'Fail', 'message': msg[:220], 'ms': a.get('duration')}
    return out


def _newman(cycle):
    f = os.path.join(EVID, cycle, 'newman-results.json')
    out = {}
    if os.path.exists(f):
        for e in json.load(open(f, encoding='utf-8'))['run']['executions']:
            m = re.match(r'(S\d-API-\d+)', e['item']['name'])
            if not m:
                continue
            asserts = e.get('assertions', [])
            failed = [a for a in asserts if 'error' in a]
            out[m.group(1)] = {'status': 'Fail' if failed else 'Pass', 'code': (e.get('response') or {}).get('code'),
                               'assertions': len(asserts), 'message': '; '.join(a['error']['message'] for a in failed)[:220]}
    return out


def load():
    return {c: {'SEL': _selenium(c), 'JEST': _jest(c), 'NEWMAN': _newman(c)} for c in ('cycle1', 'cycle2')}


# Defects found by this project (real, reproduced against the running system)
DEFECTS = [
    dict(id='DEF-001', title='Direct conversation can be created with a user that does not exist',
         module='Chat (messaging-service / API Gateway)', owner='S3', reporter='Amr Yasser', found_by='S3-API-04',
         severity='Medium', priority='High', status='Closed', resolution='Fixed', build_found='1.0.0', build_fixed='1.0.1',
         assigned_to='Backend (API Gateway)', est='1 h', act_time='0.5 h',
         description='POST /conversations accepts any userId string. With userId "usr_doesnotexist" the API answers 201 and stores a conversation whose second participant does not exist (orphan data, possible spam/enumeration vector).',
         steps=['Sign in as qa.s3a@skillbridge.dev (POST /auth/login) and copy the token.',
                'POST http://localhost:4000/conversations with header Authorization: Bearer <token> and body {"userId":"usr_doesnotexist"}.',
                'Observe the status code and the returned conversation.'],
         url='http://localhost:4000/conversations', expected='404 "User not found"; nothing stored.',
         actual='201 Created; conversation {participantIds:[<me>, "usr_doesnotexist"]} stored in messaging-service DB.',
         root='messaging-service only validates that userId is a non-empty string; it owns no user data and nobody checked existence before creating the conversation.',
         fix='The API Gateway now looks the member up in profile-service (PROFILE.batch over TCP) before opening a conversation and returns 404 "User not found".'),
    dict(id='DEF-002', title='Over-long chat message fails with "Not sent" and no reason; composer has no length limit',
         module='Chat (web client)', owner='S3', reporter='Amr Yasser', found_by='S3-SEL-09',
         severity='Low', priority='Medium', status='Deferred', resolution='Deferred to next release', build_found='1.0.0', build_fixed='-',
         assigned_to='Frontend', est='2 h', act_time='-',
         description='The message composer accepts any length. A 4001-character message is rejected by the server (limit 4000) and the bubble only says "Not sent" in red, without telling the user why or how to fix it.',
         steps=['Sign in as qa.s3a@skillbridge.dev and open /messages?c=<QA conversation>.', 'Paste a text of 4001 characters into the composer.', 'Press Send.'],
         url='http://localhost:3000/messages', expected='Composer limited to 4000 characters (maxlength / counter) or a clear message "Messages can be up to 4000 characters".',
         actual='Bubble turns red with "Not sent"; no explanation; the text is lost from the composer.',
         root='Client has no maxLength on the textarea and discards the server validation message on failure.',
         fix='Planned: maxLength=4000 + character counter, and show the server message in the failed bubble.'),
    dict(id='DEF-003', title='Long unbroken text in a message breaks the chat layout and makes the conversation unusable',
         module='Chat (web client)', owner='S3', reporter='Amr Yasser', found_by='S3-SEL-08 (and blocked S3-SEL-01..07 in cycle 1)',
         severity='High', priority='High', status='Closed', resolution='Fixed', build_found='1.0.0', build_fixed='1.0.1',
         assigned_to='Frontend', est='1 h', act_time='0.5 h',
         description='A message containing a long string without spaces (e.g. 4000 characters, a long URL or a pasted token) widens the thread column beyond the window. The conversation list, the messages and the Send button are pushed out of view, so the conversation can no longer be used by either participant.',
         steps=['Sign in as qa.s3a@skillbridge.dev and open the QA conversation.', 'Send a message of 4000 characters without spaces ("MMMM...").', 'Reload /messages?c=<conversation>.'],
         url='http://localhost:3000/messages', expected='The message wraps inside its bubble; layout unchanged.',
         actual='The grid column grows to the text width; thread and composer are not visible (Selenium: "Waiting until element is visible").',
         root='CSS grid column declared as 1fr (min-width:auto) and the bubble used overflow-wrap:break-word, which does not reduce the min-content width.',
         fix='Grid column changed to minmax(0,1fr) and message text uses overflow-wrap:anywhere.'),
    dict(id='DEF-004', title='Inconsistent email validation messages between Sign in and Sign up',
         module='Login / Signup (auth-service)', owner='S1', reporter='Malak Fathallah', found_by='S1-SEL-04 vs S1-SEL-19',
         severity='Low', priority='Low', status='Deferred', resolution='Deferred (cosmetic)', build_found='1.0.0', build_fixed='-',
         assigned_to='Backend (auth-service)', est='0.5 h', act_time='-',
         description='The same invalid email produces "email: Invalid email address" on the Sign in page but "email: Enter a valid email address" on the Sign up page. Messages also expose the internal field name prefix "email:".',
         steps=['Open /login, type "malak.tester@" and any password, press Sign in.', 'Open /register, type the same email with a valid name/password, press Create account.', 'Compare the two alerts.'],
         url='http://localhost:3000/login , /register', expected='One consistent, user-friendly message, e.g. "Enter a valid email address".',
         actual='Two different messages, both prefixed with the technical field name.',
         root='Login schema uses the default zod message; register schema has a custom message.',
         fix='Planned: shared email schema in packages/contracts.'),
    dict(id='DEF-005', title='API Gateway responses miss standard security headers',
         module='API Gateway (bonus security testing)', owner='S1', reporter='Malak Fathallah', found_by='SEC-09 (bonus)',
         severity='Low', priority='Medium', status='Open', resolution='-', build_found='1.0.1', build_fixed='-',
         assigned_to='Backend (API Gateway)', est='1 h', act_time='-',
         description='JSON responses from the gateway do not include X-Content-Type-Options: nosniff or X-Frame-Options / Content-Security-Policy.',
         steps=['curl -I http://localhost:4000/skills', 'Inspect the response headers.'],
         url='http://localhost:4000/skills', expected='X-Content-Type-Options: nosniff and a frame/CSP policy on every response.',
         actual='Only Vary, CORS, x-request-id, Content-Type, ETag headers are returned.',
         root='No helmet-style middleware in the gateway bootstrap.',
         fix='Planned: add helmet (or equivalent headers) in the gateway main.ts.'),
    dict(id='DEF-006', title='Domain events are lost when Redis runs on a non-default port (no profile, no welcome credits)',
         module='All services (service-kit event bus)', owner='S3', reporter='Amr Yasser', found_by='Environment setup on Windows (seed + setup/accounts.mjs)',
         severity='High', priority='High', status='Closed', resolution='Fixed', build_found='1.0.1-rc', build_fixed='1.0.1',
         assigned_to='Backend (service-kit)', est='1 h', act_time='0.5 h',
         description='With REDIS_PORT=6380 in every .env file, new members got no profile and no starter credits: the seed failed with "Not enough credits" and opening a chat failed with 404 "User not found".',
         steps=['Run Redis on port 6380 only and set REDIS_PORT=6380 in every app .env file.', 'Start SkillBridge (npm run dev) and register a new account.', 'GET /profiles/me and GET /wallet with the new token.'],
         url='http://localhost:4000/auth/register', expected='Profile created and wallet balance 3 within a second of registration.',
         actual='No profile (404) and no wallet credits: the user.registered event never reached profile-service and wallet-service.',
         root='EventBusModule.forRoot() and the gateway ClientsModule read REDIS_PORT while the modules were imported, before bootstrap loaded .env. Publishers used the default 6379, subscribers the .env port 6380.',
         fix='service-kit now loads .env at import time, so every setting is read after .env is applied. Verified by registering a user with Redis only on 6380 (profile + 3 credits) and by a full seed.'),
]
DEFECT_OF = {'S3-API-04': 'DEF-001', 'S3-SEL-09': 'DEF-002', 'S3-SEL-08': 'DEF-003', 'S1-SEL-19': 'DEF-004'}
