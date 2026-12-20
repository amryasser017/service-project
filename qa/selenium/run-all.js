// Runs every student's suite one after another and prints a summary.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const files = ['S1/login', 'S1/signup', 'S2/profile', 'S2/search', 'S3/chat', 'S3/content'];
let failed = false;
for (const f of files) {
  try { execFileSync(process.execPath, [path.join(__dirname, 'tests', `${f}.test.js`)], { stdio: 'inherit' }); }
  catch { failed = true; }
}
const results = path.join(__dirname, '..', 'evidence', 'selenium', 'results.jsonl');
if (fs.existsSync(results)) {
  const rows = fs.readFileSync(results, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const last = new Map(rows.map(r => [r.id, r]));
  const all = [...last.values()];
  console.log(`\nSUMMARY: ${all.length} cases, ${all.filter(r => r.status === 'Pass').length} passed, ${all.filter(r => r.status === 'Fail').length} failed`);
}
process.exitCode = failed ? 1 : 0;
