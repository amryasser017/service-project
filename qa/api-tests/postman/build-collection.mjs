// Generates the Postman collection + local environment from one definition list.
// The IDs are identical to the Jest tests (Sn-API-nn).   Usage: node postman/build-collection.mjs
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const here = dirname(fileURLToPath(import.meta.url));
const qa = JSON.parse(readFileSync(join(here, '..', '..', 'setup', 'qa-data.json'), 'utf8'));
const S = (status) => `pm.test('status is ${status}', () => pm.response.to.have.status(${status}));`;
const has = (text) => `pm.test('message contains ${text.replace(/'/g, '')}', () => pm.expect(pm.response.json().message).to.include(${JSON.stringify(text)}));`;
const VALID_EXP = { title: 'Reducing scrap on line 3 with daily huddles', field: 'Manufacturing', category: 'Engineering & Manufacturing', summary: 'Ten-minute shift huddles cut scrap by a third in two months.', challenge: 'Scrap on line 3 was double the plant average and nobody knew why.', approach: 'We started a ten-minute huddle at every shift change and tracked defects on a whiteboard.', lessons: 'Operators already knew the causes; they needed a place to say it.' };
const uniq = '{{$timestamp}}{{$randomInt}}';

const C = [
  // ---------------- S1 Malak: Login ----------------
  ['S1', 'Login', 'S1-API-01', 'Valid credentials return 200 with a JWT', 'POST', '/auth/login', null, { email: '{{s1_email}}', password: '{{password}}' }, [S(200), `pm.test('token is a JWT', () => pm.expect(pm.response.json().token.split('.')).to.have.length(3));`]],
  ['S1', 'Login', 'S1-API-02', 'Wrong password returns 401', 'POST', '/auth/login', null, { email: '{{s1_email}}', password: 'WrongPass2026!' }, [S(401), has('Incorrect email or password')]],
  ['S1', 'Login', 'S1-API-03', 'Unknown email returns the same 401', 'POST', '/auth/login', null, { email: 'nobody.here@skillbridge.dev', password: '{{password}}' }, [S(401), has('Incorrect email or password')]],
  ['S1', 'Login', 'S1-API-04', 'Malformed email returns 400', 'POST', '/auth/login', null, { email: 'qa.s1.skillbridge.dev', password: '{{password}}' }, [S(400), has('Invalid email address')]],
  ['S1', 'Login', 'S1-API-05', 'Empty body returns 400', 'POST', '/auth/login', null, {}, [S(400), has('password')]],
  ['S1', 'Login', 'S1-API-06', 'Password of 128 chars (max) gets 401', 'POST', '/auth/login', null, { email: '{{s1_email}}', password: 'a'.repeat(128) }, [S(401)]],
  ['S1', 'Login', 'S1-API-07', 'Password of 129 chars (max+1) returns 400', 'POST', '/auth/login', null, { email: '{{s1_email}}', password: 'a'.repeat(129) }, [S(400), has('<=128')]],
  ['S1', 'Login', 'S1-API-08', 'GET /auth/me with token returns the account', 'GET', '/auth/me', 's1', null, [S(200), `pm.test('email matches', () => pm.expect(pm.response.json().account.email).to.eql(pm.environment.get('s1_email')));`]],
  ['S1', 'Login', 'S1-API-09', 'GET /auth/me with a tampered token returns 401', 'GET', '/auth/me', 'tampered', null, [S(401)]],
  ['S1', 'Login', 'S1-API-10', 'Suspended account gets 403', 'POST', '/auth/login', null, { email: '{{suspended_email}}', password: '{{password}}' }, [S(403), has('suspended')]],
  // ---------------- S1 Malak: Signup ----------------
  ['S1', 'Signup', 'S1-API-11', 'Valid registration returns 201', 'POST', '/auth/register', null, { name: 'Malak Postman', email: `pm.${uniq}@qa.skillbridge.dev`, password: 'Welcome2026' }, [S(201)]],
  ['S1', 'Signup', 'S1-API-12', 'Duplicate email returns 409', 'POST', '/auth/register', null, { name: 'Malak Dup', email: '{{s1_email}}', password: 'Welcome2026' }, [S(409), has('already exists')]],
  ['S1', 'Signup', 'S1-API-13', 'Name of 1 char (min-1) returns 400', 'POST', '/auth/register', null, { name: 'A', email: `pm.n1.${uniq}@qa.skillbridge.dev`, password: 'Welcome2026' }, [S(400), has('at least 2 characters')]],
  ['S1', 'Signup', 'S1-API-14', 'Name of 60 chars (max) returns 201', 'POST', '/auth/register', null, { name: 'N'.repeat(60), email: `pm.n60.${uniq}@qa.skillbridge.dev`, password: 'Welcome2026' }, [S(201)]],
  ['S1', 'Signup', 'S1-API-15', 'Name of 61 chars (max+1) returns 400', 'POST', '/auth/register', null, { name: 'N'.repeat(61), email: `pm.n61.${uniq}@qa.skillbridge.dev`, password: 'Welcome2026' }, [S(400), has('<=60')]],
  ['S1', 'Signup', 'S1-API-16', 'Password of 7 chars (min-1) returns 400', 'POST', '/auth/register', null, { name: 'Malak Postman', email: `pm.p7.${uniq}@qa.skillbridge.dev`, password: 'abc1234' }, [S(400), has('at least 8 characters')]],
  ['S1', 'Signup', 'S1-API-17', 'Password without digits returns 400', 'POST', '/auth/register', null, { name: 'Malak Postman', email: `pm.pl.${uniq}@qa.skillbridge.dev`, password: 'abcdefghij' }, [S(400), has('letters and numbers')]],
  ['S1', 'Signup', 'S1-API-18', 'Email of 120 chars (max) returns 201', 'POST', '/auth/register', null, { name: 'Malak Postman', email: '{{email120}}', password: 'Welcome2026' }, [S(201)], `pm.environment.set('email120', ('p' + Date.now()).padEnd(113, 'x') + '@qa.dev');`],
  ['S1', 'Signup', 'S1-API-19', 'Email of 121 chars (max+1) returns 400', 'POST', '/auth/register', null, { name: 'Malak Postman', email: '{{email121}}', password: 'Welcome2026' }, [S(400), has('<=120')], `pm.environment.set('email121', ('p' + Date.now()).padEnd(114, 'x') + '@qa.dev');`],
  ['S1', 'Signup', 'S1-API-20', 'Missing fields return 400', 'POST', '/auth/register', null, {}, [S(400), has('name')]],
  // ---------------- S2 Shady: Profile ----------------
  ['S2', 'Profile', 'S2-API-01', 'GET /profiles/me returns the profile', 'GET', '/profiles/me', 's2', null, [S(200), `pm.test('own profile', () => pm.expect(pm.response.json().userId).to.eql(pm.environment.get('s2_id')));`]],
  ['S2', 'Profile', 'S2-API-02', 'PATCH a valid headline returns 200', 'PATCH', '/profiles/me', 's2', { headline: 'Postman tested headline' }, [S(200), `pm.test('stored', () => pm.expect(pm.response.json().headline).to.eql('Postman tested headline'));`]],
  ['S2', 'Profile', 'S2-API-03', 'Headline of 121 chars (max+1) returns 400', 'PATCH', '/profiles/me', 's2', { headline: 'H'.repeat(121) }, [S(400), has('<=120')]],
  ['S2', 'Profile', 'S2-API-04', 'yearsExperience 70 (max) returns 200', 'PATCH', '/profiles/me', 's2', { yearsExperience: 70 }, [S(200)]],
  ['S2', 'Profile', 'S2-API-05', 'yearsExperience 71 (max+1) returns 400', 'PATCH', '/profiles/me', 's2', { yearsExperience: 71 }, [S(400), has('<=70')]],
  ['S2', 'Profile', 'S2-API-06', 'yearsExperience -1 (min-1) returns 400', 'PATCH', '/profiles/me', 's2', { yearsExperience: -1 }, [S(400), has('>=0')]],
  ['S2', 'Profile', 'S2-API-07', 'Unknown careerStage returns 400', 'PATCH', '/profiles/me', 's2', { careerStage: 'wizard' }, [S(400), has('careerStage')]],
  ['S2', 'Profile', 'S2-API-08', '9 languages (max+1) returns 400', 'PATCH', '/profiles/me', 's2', { languages: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'] }, [S(400), has('<=8 items')]],
  ['S2', 'Profile', 'S2-API-09', 'PATCH without a token returns 401', 'PATCH', '/profiles/me', null, { headline: 'no token' }, [S(401), has('Please sign in')]],
  ['S2', 'Profile', 'S2-API-10', 'Wrong current password returns 400', 'POST', '/auth/me/password', 's2pw', { currentPassword: 'NotMine2026', newPassword: 'NewPass2026' }, [S(400), has('Current password is incorrect')]],
  // ---------------- S2 Shady: Search ----------------
  ['S2', 'Search', 'S2-API-11', 'q=python returns matching skills', 'GET', '/skills?q=python', null, null, [S(200), `pm.test('has results', () => pm.expect(pm.response.json().total).to.be.above(0));`, `pm.environment.set('python_total', pm.response.json().total);`]],
  ['S2', 'Search', 'S2-API-12', 'Search is case-insensitive', 'GET', '/skills?q=PYTHON', null, null, [S(200), `pm.test('same total as lower case', () => pm.expect(pm.response.json().total).to.eql(Number(pm.environment.get('python_total'))));`]],
  ['S2', 'Search', 'S2-API-13', 'pageSize=1000 is clamped to 30', 'GET', '/skills?pageSize=1000', null, null, [S(200), `pm.test('pageSize 30', () => pm.expect(pm.response.json().pageSize).to.eql(30));`]],
  ['S2', 'Search', 'S2-API-14', 'page=0 is corrected to page 1', 'GET', '/skills?page=0', null, null, [S(200), `pm.test('page 1', () => pm.expect(pm.response.json().page).to.eql(1));`]],
  ['S2', 'Search', 'S2-API-15', 'Regex characters are escaped', 'GET', '/skills?q=(.*', null, null, [S(200), `pm.test('no results', () => pm.expect(pm.response.json().total).to.eql(0));`]],
  ['S2', 'Search', 'S2-API-16', 'level=expert returns only expert skills', 'GET', '/skills?level=expert&pageSize=30', null, null, [S(200), `pm.test('all expert', () => pm.response.json().items.forEach(r => pm.expect(r.skill.level).to.eql('expert')));`]],
  ['S2', 'Search', 'S2-API-17', 'kind=wanted returns learning goals', 'GET', '/skills?kind=wanted', null, null, [S(200), `pm.test('wanted shape', () => pm.expect(pm.response.json().items[0].skill).to.have.property('currentLevel'));`]],
  ['S2', 'Search', 'S2-API-18', '/people?q=laila finds one person', 'GET', '/people?q=laila', null, null, [S(200), `pm.test('one result', () => pm.expect(pm.response.json().total).to.eql(1));`]],
  ['S2', 'Search', 'S2-API-19', '/people pageSize=1000 is clamped to 48', 'GET', '/people?pageSize=1000', null, null, [S(200), `pm.test('pageSize 48', () => pm.expect(pm.response.json().pageSize).to.eql(48));`]],
  ['S2', 'Search', 'S2-API-20', 'Unknown level gives empty result, not error', 'GET', '/skills?level=guru', null, null, [S(200), `pm.test('empty', () => pm.expect(pm.response.json().total).to.eql(0));`]],
  // ---------------- S3 Amr: Chat ----------------
  ['S3', 'Chat', 'S3-API-01', 'GET /conversations lists the QA conversation', 'GET', '/conversations', 's3a', null, [S(200), `pm.test('contains QA conversation', () => pm.expect(pm.response.json().items.map(c => c.id)).to.include(pm.environment.get('conversation_id')));`]],
  ['S3', 'Chat', 'S3-API-02', 'Direct conversation with a real user is returned', 'POST', '/conversations', 's3a', { userId: '{{s3b_id}}' }, [`pm.test('status 200/201', () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));`, `pm.test('same conversation', () => pm.expect(pm.response.json().conversation.id).to.eql(pm.environment.get('conversation_id')));`]],
  ['S3', 'Chat', 'S3-API-03', 'Conversation with yourself returns 400', 'POST', '/conversations', 's3a', { userId: '{{s3a_id}}' }, [S(400)]],
  ['S3', 'Chat', 'S3-API-04', 'Conversation with a nonexistent user returns 404', 'POST', '/conversations', 's3a', { userId: 'usr_doesnotexist' }, [S(404)]],
  ['S3', 'Chat', 'S3-API-05', 'Valid message returns 201', 'POST', '/conversations/{{conversation_id}}/messages', 's3a', { body: 'postman message {{$timestamp}}' }, [S(201)]],
  ['S3', 'Chat', 'S3-API-06', 'Whitespace message returns 400', 'POST', '/conversations/{{conversation_id}}/messages', 's3a', { body: '   ' }, [S(400), has('Message cannot be empty')]],
  ['S3', 'Chat', 'S3-API-07', 'Message of 4000 chars (max) returns 201', 'POST', '/conversations/{{conversation_id}}/messages', 's3a', { body: 'w '.repeat(2000) }, [S(201)]],
  ['S3', 'Chat', 'S3-API-08', 'Message of 4001 chars (max+1) returns 400', 'POST', '/conversations/{{conversation_id}}/messages', 's3a', { body: 'w'.repeat(4001) }, [S(400)]],
  ['S3', 'Chat', 'S3-API-09', 'Outsider gets 403', 'GET', '/conversations/{{conversation_id}}', 's3c', null, [S(403)]],
  ['S3', 'Chat', 'S3-API-10', 'Sending without a token returns 401', 'POST', '/conversations/{{conversation_id}}/messages', null, { body: 'hi' }, [S(401)]],
  // ---------------- S3 Amr: Content ----------------
  ['S3', 'Content', 'S3-API-11', 'Valid experience returns 201', 'POST', '/experiences', 's3a', VALID_EXP, [S(201), `pm.test('id', () => pm.expect(pm.response.json().id).to.match(/^exp_/));`]],
  ['S3', 'Content', 'S3-API-12', 'Title of 7 chars (min-1) returns 400', 'POST', '/experiences', 's3a', { ...VALID_EXP, title: 'Scrap 7' }, [S(400), has('8+ characters')]],
  ['S3', 'Content', 'S3-API-13', 'Title of 140 chars (max) returns 201', 'POST', '/experiences', 's3a', { ...VALID_EXP, title: 'T'.repeat(140) }, [S(201)]],
  ['S3', 'Content', 'S3-API-14', 'Title of 141 chars (max+1) returns 400', 'POST', '/experiences', 's3a', { ...VALID_EXP, title: 'T'.repeat(141) }, [S(400), has('<=140')]],
  ['S3', 'Content', 'S3-API-15', '11 tags (max+1) returns 400', 'POST', '/experiences', 's3a', { ...VALID_EXP, tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }, [S(400), has('tags')]],
  ['S3', 'Content', 'S3-API-16', 'External attachment URL returns 400', 'POST', '/experiences', 's3a', { ...VALID_EXP, media: [{ id: 'x1', url: 'https://evil.example/a.png', kind: 'image', name: 'a.png' }] }, [S(400), has('uploaded through SkillBridge')]],
  ['S3', 'Content', 'S3-API-17', 'PNG upload returns 201 kind image', 'POST', '/media', 's3a', { file: 'diagram.png', type: 'image/png' }, [S(201), `pm.test('image', () => pm.expect(pm.response.json().kind).to.eql('image'));`]],
  ['S3', 'Content', 'S3-API-18', 'text/plain upload returns 400', 'POST', '/media', 's3a', { file: 'notes.txt', type: 'text/plain' }, [S(400), has('Unsupported file type')]],
  ['S3', 'Content', 'S3-API-19', 'Upload without a token returns 401', 'POST', '/media', null, { file: 'diagram.png', type: 'image/png' }, [S(401)]],
  ['S3', 'Content', 'S3-API-20', 'Image above 8 MB returns 413', 'POST', '/media', 's3a', { file: 'big-8mb.png', type: 'image/png' }, [S(413), has('too large')]],
];

const loginScript = (who) => who === 'tampered'
  ? `pm.sendRequest({ url: pm.environment.get('api_url') + '/auth/login', method: 'POST', header: { 'Content-Type': 'application/json' }, body: { mode: 'raw', raw: JSON.stringify({ email: pm.environment.get('s1_email'), password: pm.environment.get('password') }) } }, (err, res) => { const t = res.json().token; pm.variables.set('token', t.slice(0, -2) + (t.endsWith('A') ? 'BB' : 'AA')); });`
  : `pm.sendRequest({ url: pm.environment.get('api_url') + '/auth/login', method: 'POST', header: { 'Content-Type': 'application/json' }, body: { mode: 'raw', raw: JSON.stringify({ email: pm.environment.get('${who}_email'), password: pm.environment.get('password') }) } }, (err, res) => { pm.variables.set('token', res.json().token); });`;

const folders = new Map();
for (const [student, module, id, name, method, path, who, body, tests, pre] of C) {
  const key = `${student} - ${module}`;
  if (!folders.has(key)) folders.set(key, []);
  const header = [];
  const prerequest = [];
  if (pre) prerequest.push(pre);
  if (who) { prerequest.push(loginScript(who)); header.push({ key: 'Authorization', value: 'Bearer {{token}}' }); }
  let reqBody;
  if (body && body.file) {
    header.push({ key: 'Content-Type', value: body.type }, { key: 'x-file-name', value: body.file });
    reqBody = { mode: 'file', file: { src: `fixtures/${body.file}` } };
  } else if (body) {
    header.push({ key: 'Content-Type', value: 'application/json' });
    reqBody = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  }
  const [p, q] = path.split('?');
  folders.get(key).push({
    name: `${id} - ${name}`,
    event: [
      ...(prerequest.length ? [{ listen: 'prerequest', script: { type: 'text/javascript', exec: prerequest } }] : []),
      { listen: 'test', script: { type: 'text/javascript', exec: tests } },
    ],
    request: {
      method, header, ...(reqBody ? { body: reqBody } : {}),
      url: { raw: `{{api_url}}${path}`, host: ['{{api_url}}'], path: p.split('/').filter(Boolean), ...(q ? { query: q.split('&').map(kv => { const [k, v] = kv.split('='); return { key: k, value: v }; }) } : {}) },
      description: `${id} | Owner: ${student} | Module: ${module}`,
    },
  });
}

const collection = {
  info: { _postman_id: randomUUID(), name: 'SkillBridge CS442 - API Tests', description: 'CS442 Software Construction Quality final project.\nOne folder per student and module. IDs match the Excel workbook and the Jest tests.\nRun: newman run SkillBridge_CS442.postman_collection.json -e SkillBridge_local.postman_environment.json --working-dir ..', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  item: [...folders.entries()].map(([name, item]) => ({ name, item })),
};
writeFileSync(join(here, 'SkillBridge_CS442.postman_collection.json'), JSON.stringify(collection, null, 2));

const env = {
  id: randomUUID(), name: 'SkillBridge local', _postman_variable_scope: 'environment',
  values: [
    ['api_url', qa.api], ['password', qa.password], ['conversation_id', qa.conversationId],
    ...Object.entries(qa.users).flatMap(([k, u]) => [[`${k}_email`, u.email], [`${k}_id`, u.id ?? '']]),
  ].map(([key, value]) => ({ key, value, type: 'default', enabled: true })),
};
writeFileSync(join(here, 'SkillBridge_local.postman_environment.json'), JSON.stringify(env, null, 2));

// Fixtures used by the upload requests. diagram.png / notes.txt ship in ../fixtures; if missing they are copied
// from the Selenium fixtures (repository layout: ../../selenium, submission layout: ../../05_Selenium).
// The 8 MB + 1 byte file is generated here (not committed).
const fx = join(here, '..', 'fixtures');
mkdirSync(fx, { recursive: true });
for (const f of ['diagram.png', 'notes.txt']) {
  if (existsSync(join(fx, f))) continue;
  const src = ['selenium', '05_Selenium'].map(d => join(here, '..', '..', d, 'fixtures', f)).find(existsSync);
  if (!src) throw new Error(`Fixture ${f} not found: put it in ${fx}`);
  writeFileSync(join(fx, f), readFileSync(src));
}
writeFileSync(join(fx, 'big-8mb.png'), Buffer.alloc(8 * 1024 * 1024 + 1, 0));
console.log(`Collection written: ${C.length} requests in ${folders.size} folders`);
