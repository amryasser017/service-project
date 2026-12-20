"""Verifies that every test case ID in the spec/workbook exists in its tool, and that no tool has an unknown ID."""
import os, re, sys, glob, json
HERE = os.path.dirname(os.path.abspath(__file__)); Q = os.path.join(HERE, '..')
sys.path.insert(0, os.path.join(Q, 'spec'))
from cases import CASES
spec = {t: {c['id'] for c in CASES if c['tool'] == t} for t in ('KAT', 'SEL', 'API')}
found = {
    'SEL': set(re.findall(r"runTest\('(S\d-SEL-\d\d)'", ''.join(open(f).read() for f in glob.glob(os.path.join(Q, 'selenium/tests/*/*.js'))))),
    'API': set(re.findall(r"test\('(S\d-API-\d\d)", ''.join(open(f).read() for f in glob.glob(os.path.join(Q, 'api-tests/tests/*/*.js'))))),
    'KAT': {os.path.basename(f)[:-3] for f in glob.glob(os.path.join(Q, 'katalon/SkillBridge_CS442/Test Cases/*/*/*.tc'))},
}
postman = set(re.findall(r'"name": "(S\d-API-\d\d)', open(os.path.join(Q, 'api-tests/postman/SkillBridge_CS442.postman_collection.json')).read()))
ok = True
for tool in spec:
    miss, extra = spec[tool] - found[tool], found[tool] - spec[tool]
    print(f'{tool}: spec {len(spec[tool])}, code {len(found[tool])}, missing {sorted(miss)}, unknown {sorted(extra)}')
    ok &= not miss and not extra
miss = spec['API'] - postman
print(f'Postman: {len(postman)} requests, missing {sorted(miss)}'); ok &= not miss
print('ID CHECK', 'OK' if ok else 'FAILED'); sys.exit(0 if ok else 1)
