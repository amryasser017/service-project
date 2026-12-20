"""Generates the Katalon Studio project qa/katalon/SkillBridge_CS442 from spec/cases.py."""
import os, sys, uuid, shutil, html
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'spec'))
from cases import CASES, STUDENTS

ROOT = os.path.join(HERE, '..', 'katalon', 'SkillBridge_CS442')
NS = uuid.UUID('5b1d2c4e-1111-4c44-9a9a-cs442'.replace('cs442', '000000000442'))
uid = lambda s: str(uuid.uuid5(NS, s))
esc = html.escape

def w(path, text):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as f:
        f.write(text)

if os.path.isdir(ROOT):
    shutil.rmtree(ROOT)

w('SkillBridge_CS442.prj', f'''<?xml version="1.0" encoding="UTF-8"?>
<Project>
   <description>CS442 Software Construction Quality - SkillBridge UI tests (S1 Malak Fathallah, S2 Shady Hany, S3 Amr Yasser)</description>
   <name>SkillBridge_CS442</name>
   <tag></tag>
   <UUID>{uid('project')}</UUID>
   <migratedVersion>5.9.0</migratedVersion>
   <pageLoadTimeout>30</pageLoadTimeout>
   <sourceContent>
      <sourceFolderList>
         <sourceFolderConfiguration>
            <url>Include/scripts/groovy</url>
         </sourceFolderConfiguration>
      </sourceFolderList>
      <systemFolderList>
         <systemFolderConfiguration>
            <url>Include/features</url>
         </systemFolderConfiguration>
         <systemFolderConfiguration>
            <url>Include/config</url>
         </systemFolderConfiguration>
      </systemFolderList>
   </sourceContent>
   <type>WEBUI</type>
</Project>
''')

GV = [
    ('BASE_URL', "'http://localhost:3000'", 'Web client URL'),
    ('API_URL', "'http://localhost:4000'", 'API Gateway URL (used to sign in quickly and look up ids)'),
    ('QA_PASSWORD', "'QaPass2026!'", 'Password of every QA account created by setup/accounts.mjs'),
    ('S1_EMAIL', "'qa.s1@skillbridge.dev'", 'S1 Login account'),
    ('S2_EMAIL', "'qa.s2@skillbridge.dev'", 'S2 Profile account'),
    ('S2PW_EMAIL', "'qa.s2pw@skillbridge.dev'", 'S2 Password account'),
    ('S3A_EMAIL', "'qa.s3a@skillbridge.dev'", 'S3 Chat sender / content author'),
    ('S3B_EMAIL', "'qa.s3b@skillbridge.dev'", 'S3 Chat receiver'),
    ('S3B_ID', "''", 'Filled at runtime by SB.init()'),
    ('FIXTURES', "''", 'Absolute folder with diagram.png / checklist.pdf; empty = <project>/Data Files/fixtures'),
]
w('Profiles/default.glbl', '<?xml version="1.0" encoding="UTF-8"?>\n<GlobalVariableEntities>\n   <description></description>\n   <name>default</name>\n   <tag></tag>\n   <defaultProfile>true</defaultProfile>\n' +
  ''.join(f'   <GlobalVariableEntity>\n      <description>{esc(d)}</description>\n      <initValue>{esc(v)}</initValue>\n      <name>{n}</name>\n   </GlobalVariableEntity>\n' for n, v, d in GV) +
  '</GlobalVariableEntities>\n')

for f in ('diagram.png', 'checklist.pdf', 'notes.txt'):
    src = os.path.join(HERE, '..', 'selenium', 'fixtures', f)
    dst = os.path.join(ROOT, 'Data Files', 'fixtures', f)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy(src, dst)

w('Keywords/qa/SB.groovy', open(os.path.join(HERE, 'katalon_templates', 'SB.groovy'), encoding='utf-8').read())

HEADER = '''import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

'''
suites = {}
for i, c in enumerate(x for x in CASES if x['tool'] == 'KAT'):
    mod = c['suite'].replace(' ', '_')
    folder = f"{c['owner']}/{mod}"
    tc = f"Test Cases/{folder}/{c['id']}"
    desc = f"{c['id']} | Owner: {c['owner']} {STUDENTS[c['owner']]['name']} | {c['tech']}\n{c['desc']}\nData: {c['data']}\nExpected: {c['expected']}"
    w(f"{tc}.tc", f'''<?xml version="1.0" encoding="UTF-8"?>
<TestCaseEntity>
   <description>{esc(desc)}</description>
   <name>{c['id']}</name>
   <tag>{c['owner']},{mod},{esc(c['tech'])}</tag>
   <comment></comment>
   <recordOption>OTHER</recordOption>
   <testCaseGuid>{uid(c['id'])}</testCaseGuid>
</TestCaseEntity>
''')
    body = f"// {c['id']} - {c['desc']}\n// Technique: {c['tech']} | Data: {c['data']}\n// Expected: {c['expected']}\ntry {{\n" + \
           '\n'.join('\t' + line for line in c['groovy'].split('\n')) + "\n} finally {\n\tSB.close()\n}\n"
    w(f"Scripts/{folder}/{c['id']}/Script{1766000000000 + i}.groovy", HEADER + body)
    suites.setdefault((c['owner'], mod), []).append(tc)

for (owner, mod), tcs in suites.items():
    name = f"{owner}_{STUDENTS[owner]['name'].split()[0]}_{mod}"
    links = ''.join(f'''   <testCaseLink>
      <guid>{uid(name + t)}</guid>
      <isReuseDriver>false</isReuseDriver>
      <isRun>true</isRun>
      <testCaseId>{esc(t)}</testCaseId>
      <usingDataBindingAtTestSuiteLevel>true</usingDataBindingAtTestSuiteLevel>
   </testCaseLink>
''' for t in tcs)
    w(f"Test Suites/{name}.ts", f'''<?xml version="1.0" encoding="UTF-8"?>
<TestSuiteEntity>
   <description>{owner} {STUDENTS[owner]['name']} ({STUDENTS[owner]['id']}) - {mod.replace('_', ' ')} - Katalon cases</description>
   <name>{name}</name>
   <tag>{owner}</tag>
   <isRerun>false</isRerun>
   <mailRecipient></mailRecipient>
   <numberOfRerun>0</numberOfRerun>
   <pageLoadTimeout>30</pageLoadTimeout>
   <pageLoadTimeoutDefault>true</pageLoadTimeoutDefault>
   <rerunFailedTestCasesOnly>false</rerunFailedTestCasesOnly>
   <rerunImmediately>false</rerunImmediately>
   <testSuiteGuid>{uid(name)}</testSuiteGuid>
{links}</TestSuiteEntity>
''')
    w(f"Test Suites/{name}.groovy", 'import com.kms.katalon.core.annotation.SetUp\nimport com.kms.katalon.core.annotation.TearDown\n\n@SetUp\ndef setUp() {\n\t// QA accounts must exist: run `node setup/accounts.mjs` once before the suite.\n}\n\n@TearDown\ndef tearDown() {\n}\n')

for d in ('Object Repository', 'Include/scripts/groovy', 'Include/features', 'Include/config', 'Reports', 'Checkpoints', 'Test Listeners'):
    os.makedirs(os.path.join(ROOT, d), exist_ok=True)
    open(os.path.join(ROOT, d, '.gitkeep'), 'w').close()
w('README.md', '''# SkillBridge CS442 - Katalon Studio project

Open this folder in Katalon Studio (File > Open Project > select `SkillBridge_CS442.prj`).

1. Start SkillBridge (`npm run dev` at the repo root) and run `node qa/setup/accounts.mjs` once.
2. Check `Profiles > default` (BASE_URL, API_URL).
3. Run a suite from `Test Suites/` (one per student and module), e.g. `S1_Malak_Login`, with Chrome.
4. Export the report (Reports > right-click > Export as HTML/PDF) into `04_Katalon/reports/`.

All locators are CSS / data-testid based and built in `Keywords/qa/SB.groovy`; every wait is explicit.
''')
print('Katalon project generated:', sum(len(v) for v in suites.values()), 'cases in', len(suites), 'suites')
