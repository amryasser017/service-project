"""Fills the Word templates and writes the per-student design explanations and execution reports."""
import os, sys, copy, datetime, re
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'spec')); sys.path.insert(0, HERE)
from cases import CASES, STUDENTS, TOOLS
from results import DEFECTS
from build_xlsx import outcome, counts, TODAY
from design import DESIGN

REPO = os.path.join(HERE, '..', '..')
EVID = os.path.join(HERE, '..', 'evidence')
DATE = TODAY.strftime('%d %B %Y')
TEAM_LINE = 'S1 Malak Fathallah (240307), S2 Shady Hany (245331), S3 Amr Yasser (242537)'


# ------------------------------------------------------------------ docx helpers
def set_text(p, text):
    runs = p.runs
    if not runs:
        p.add_run(text); return p
    runs[0].text = text
    for r in runs[1:]:
        r.text = ''
    for r in runs:
        rpr = r._element.rPr
        if rpr is not None:
            for h in rpr.findall(qn('w:highlight')):
                rpr.remove(h)
    return p


def delete(p):
    p._element.getparent().remove(p._element)


def insert_after(anchor, text='', style=None, bold=False):
    """Insert a paragraph after a paragraph or table element."""
    el = anchor._element if hasattr(anchor, '_element') else anchor
    new = OxmlElement('w:p')
    el.addnext(new)
    from docx.text.paragraph import Paragraph
    para = Paragraph(new, anchor._parent if hasattr(anchor, '_parent') else None)
    if style:
        try:
            para.style = style
        except Exception:
            pass
    if text:
        r = para.add_run(text); r.bold = bold
    return para


def body_items(doc):
    from docx.text.paragraph import Paragraph
    from docx.table import Table
    for el in doc.element.body.iterchildren():
        if el.tag == qn('w:p'):
            yield Paragraph(el, doc)
        elif el.tag == qn('w:tbl'):
            yield Table(el, doc)


def find_par(doc, startswith, style=None, nth=0):
    hits = [p for p in doc.paragraphs if p.text.strip().startswith(startswith) and (style is None or p.style.name == style)]
    return hits[nth] if len(hits) > nth else None


def fill_table(t, rows, start=1):
    """Write rows into a table starting at row `start`, adding rows if needed, removing extra empty ones."""
    while len(t.rows) < start + len(rows):
        new = copy.deepcopy(t.rows[-1]._tr); t._tbl.append(new)
    for i, row in enumerate(rows):
        cells = t.rows[start + i].cells
        for j, v in enumerate(row):
            if j < len(cells):
                cell = cells[j]
                if cell.paragraphs:
                    set_text(cell.paragraphs[0], str(v))
                    for extra in cell.paragraphs[1:]:
                        delete(extra)
                else:
                    cell.text = str(v)
    for tr in list(t.rows)[start + len(rows):]:
        t._tbl.remove(tr._tr)


def new_table(doc_or_anchor, header, rows, widths=None, anchor=None, style='Table Grid', font=9):
    doc = doc_or_anchor
    t = doc.add_table(rows=1, cols=len(header))
    try:
        t.style = style
    except Exception:
        pass
    for i, h in enumerate(header):
        c = t.rows[0].cells[i]; c.text = ''
        r = c.paragraphs[0].add_run(h); r.bold = True; r.font.size = Pt(font)
        shade(c, '0F3D3E'); r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ''
            run = cells[i].paragraphs[0].add_run(str(v)); run.font.size = Pt(font)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    if anchor is not None:
        anchor_el = anchor._element if hasattr(anchor, '_element') else anchor
        anchor_el.addnext(t._tbl)
    return t


def shade(cell, hex_color):
    tcPr = cell._element.get_or_add_tcPr()
    shd = OxmlElement('w:shd'); shd.set(qn('w:val'), 'clear'); shd.set(qn('w:color'), 'auto'); shd.set(qn('w:fill'), hex_color)
    tcPr.append(shd)


def brand_footers(doc):
    for sec in doc.sections:
        for part in (sec.header, sec.footer, sec.first_page_header, sec.first_page_footer):
            for t in part._element.iter(qn('w:t')):
                if t.text and 'SoftwareTestingMaterial' in t.text:
                    t.text = 'SkillBridge - CS442 Final Project'
                elif t.text and ('www.' in t.text or 'http://' in t.text):
                    t.text = ''


def update_fields_on_open(doc):
    settings = doc.settings.element
    el = OxmlElement('w:updateFields'); el.set(qn('w:val'), 'true'); settings.append(el)


def replace_section(doc, heading_startswith, paragraphs, heading_style=None, stop_styles=None, keep_tables=False, stop_regex=r'^(\d|[A-Z])'):
    """Replace the body paragraphs after a heading (until the next heading) with new paragraphs."""
    h = find_par(doc, heading_startswith, heading_style)
    if h is None:
        raise SystemExit(f'heading not found: {heading_startswith}')
    el = h._element.getnext()
    stop = stop_styles or ('Heading 1', 'K Heading 1', 'K Heading 2', 'Heading 2', 'Heading 3', 'K Heading 3')
    from docx.text.paragraph import Paragraph
    while el is not None:
        if el.tag == qn('w:p'):
            p = Paragraph(el, doc)
            if p.style.name in stop and re.match(stop_regex, p.text.strip() or 'x') and p.text.strip():
                break
            nxt = el.getnext(); el.getparent().remove(el); el = nxt
        elif el.tag == qn('w:tbl'):
            if keep_tables:
                break
            nxt = el.getnext(); el.getparent().remove(el); el = nxt
        else:
            el = el.getnext()
    last = h
    for item in paragraphs:
        if isinstance(item, tuple) and item[0] == 'table':
            _, header, rows, widths = item
            last = new_table(doc, header, rows, widths, anchor=last)
        else:
            style = None; text = item
            if isinstance(item, tuple):
                text, style = item
            last = insert_after(last, text, style or 'Normal')
    return last


# ------------------------------------------------------------------ Test Strategy
def build_strategy(tpl, out):
    doc = Document(os.path.join(tpl, '1-Test-Strategy-Document.docx'))
    set_text(find_par(doc, '<Product/Project name>'), 'SkillBridge - skill exchange & knowledge legacy platform (SOA / microservices)')
    set_text(find_par(doc, '<Version'), 'Version 1.1 (covers builds 1.0.0 and 1.0.1)')
    set_text(find_par(doc, '<Date Here>'), DATE)
    t = doc.tables
    fill_table(t[0], [], 0)
    for row, v in zip(t[0].rows, ['SkillBridge Test Strategy - CS442 Software Construction Quality final project', '1.1', DATE,
                                  '1-Test-Strategy-Document.docx', 'SkillBridge_CS442_FinalProject.zip / 01_Documentation', 'Team SkillBridge', TEAM_LINE]):
        set_text(row.cells[1].paragraphs[0], v)
    fill_table(t[1], [['13 Dec 2026', '1.0', 'Working draft (scope, approach, tools)', 'Amr Yasser'],
                      [DATE, '1.1', 'Reviewed after cycle 1 and cycle 2 executions', 'Shady Hany, Malak Fathallah']])
    fill_table(t[2], [['2-Test-Plan.docx', '01_Documentation'], ['SkillBridge_CS442_Test_Cases.xlsx', '02_Test_Cases'],
                      ['Defect-Triage.xlsx + Bug_Report_DEF-00x.docx', '03_Defects'], ['SkillBridge DOCUMENTATION.md (system documentation)', 'repository /docs']])
    fill_table(t[3], [['Project Manager / Test Lead - Amr Yasser (S3)', 'Owns the strategy and plan, schedules the cycles, integrates reports, runs defect triage and release notes; owns Chat & Content Management tests'],
                      ['QA Engineer - Shady Hany (S2)', 'Designs and automates User Profile & Search tests; owns the status report'],
                      ['QA Engineer - Malak Fathallah (S1)', 'Designs and automates Login & Signup tests; owns the bug reports of her modules'],
                      ['Developers (same team)', 'Fix defects assigned in triage and deliver new builds (1.0.1)']])
    fill_table(t[4], [['1', 'Team of 3 is smaller than the 4-7 recommended; workload per person is higher', 'Each student owns exactly 2 modules; shared helpers (setup script, generators) reduce duplicated effort', 'Medium'],
                      ['2', 'Katalon Studio cannot run in the Linux CI container', 'Katalon project is generated from the same case spec as Selenium; executed on a student laptop with Katalon Studio', 'Medium'],
                      ['3', 'Login rate limiting (20/min) would block automated runs', 'Limit made configurable; QA environment uses RATE_LIMIT_AUTH_PER_MIN=300; brute-force protection still tested in the bonus suite', 'Low'],
                      ['4', 'Test data drift between runs (messages, experiences accumulate)', 'Idempotent setup/accounts.mjs resets the QA profile and creates the QA conversation before every cycle', 'Low']])
    fill_table(t[5], [['Test Lead / Project Manager', 'Amr Yasser'], ['QA Engineer', 'Malak Fathallah'], ['QA Engineer', 'Shady Hany']])

    k = counts()
    S = {
        '1. Scope and overview': [
            'SkillBridge is a skill-exchange and knowledge-legacy platform built with Service-Oriented Architecture: a Next.js web client, one NestJS API Gateway (authentication, routing, rate limiting, Socket.IO real-time layer, API composition) and 11 business services (auth, profile, exchange, wallet, knowledge, mentorship, community, messaging, notification, ai, media) that talk over HTTP, TCP, gRPC and a Redis event broker, each with its own MongoDB database.',
            'This strategy covers functional black-box testing of six modules through the user interface and through the public REST API of the gateway: Login, Signup (S1), User Profile, Search (S2), Chat, Content Management (S3). The work follows an iterative (Agile-style) approach: design -> automate -> execute cycle 1 -> triage -> fix -> retest/regression cycle 2.'],
        '2. Test Approach': [
            'Test levels: system testing through the UI (Katalon, Selenium) and API/integration testing through the API Gateway (Postman, Jest). Unit tests of the services are out of scope for this course project.',
            'Test types: functional positive and negative testing, input validation (Equivalence Partitioning and Boundary Value Analysis), access control, real-time behaviour, regression; bonus: security and performance (JMeter).',
            'Roles and responsibilities: see section 5. Environment requirements: see section 6.'],
        '3. Test Levels': ['System test (UI): complete user flows in Chrome against the running application.', 'API / integration test: every request goes through the API Gateway, so routing, JWT verification and the downstream services are exercised together.', 'Regression: the full Selenium + API suites are re-run on every new build (cycle 2 on build 1.0.1).'],
        '4. Test Types': ['Functional testing (EP valid/invalid classes)', 'Boundary value testing (min-1, min, max, max+1 for every length and numeric rule)', 'Negative testing (at least 2 negative API cases per module; in practice 6-8)', 'Access-control testing (no token, tampered token, outsider, suspended account)', 'Real-time testing (two browsers on one conversation)', 'Bonus: security testing (NoSQL/SQL injection, XSS, JWT tampering, session expiry, brute force, headers) and load testing with Apache JMeter'],
        '6. Environment requirements': ['Hardware: any laptop with 8 GB RAM (all services run locally).', 'Software: Node.js 22, MongoDB 7 and Redis 7 (Docker), Google Chrome + matching ChromeDriver, Katalon Studio 9/10, Postman/newman 6, Jest 30, Apache JMeter 5.6.3 (bonus).', 'Application: SkillBridge web http://localhost:3000, API Gateway http://localhost:4000, seed data from scripts/seed.mjs, QA accounts from qa/setup/accounts.mjs.'],
        '7. Testing tools': [('table', ['Tool', 'Used for', 'Owner'], [['Katalon Studio (Groovy, WebUI)', 'UI test cases Sn-KAT-nn', 'All students'], ['Selenium WebDriver 4 (JavaScript, Node)', 'UI test cases Sn-SEL-nn', 'All students'], ['Postman + newman', 'API test cases Sn-API-nn (collection)', 'All students'], ['Jest 30 + fetch', 'Same API cases as code (Sn-API-nn)', 'All students'], ['Excel templates', 'Test cases, scenarios, triage, status, summary', 'All students'], ['Apache JMeter 5.6.3', 'Bonus load test', 'S2'], ['Jest security suite', 'Bonus security tests', 'S1, S3']], [5, 7, 3])],
        '9. Test deliverables': ['Test Strategy, Test Plan, Test Scenarios, Test Case workbook (180 cases), per-student design explanations, Katalon / Selenium / Postman / Jest projects, execution reports with screenshots and logs, Defect triage + bug reports, Status report, Test summary report, Release notes.'],
        '10. Testing metrics': [f"Test cases planned {k['total']}, executed {k['executed']}, passed {k['passed']}, failed {k['failed']}, not run {k['notrun']}.", f"Pass rate of executed cases: {k['passed'] / k['executed']:.1%}. Defects found: {len(DEFECTS)} ({sum(d['status'] == 'Closed' for d in DEFECTS)} fixed and verified, {sum(d['status'] == 'Open' for d in DEFECTS)} open, {sum(d['status'] == 'Deferred' for d in DEFECTS)} deferred).", 'Defect density: defects per module; defect removal efficiency per cycle; automation coverage = automated cases / planned cases (100% of planned cases are automated).'],
        '11. Requirement Traceability Matrix': [('table', ['Requirement (module)', 'Owner', 'Katalon', 'Selenium', 'API'], [[m, f"{sid} {s['name']}", f"{sid}-KAT-{a:02d}..{b:02d}", f"{sid}-SEL-{a:02d}..{b:02d}", f"{sid}-API-{a:02d}..{b:02d}"] for sid, s in STUDENTS.items() for m, (a, b) in zip(s['modules'], [(1, 10), (11, 20)])], [4, 4, 3, 3, 3])],
        '13. Reporting tool': ['Defects are tracked in the Defect-Triage.xlsx template (03_Defects) with one bug report per defect (Sample-Bug-Report-Template). JIRA was not available for this course project.'],
        '14 Test summary': [f"Selenium: 60 cases executed, API (Jest + Postman): 60 cases executed, Katalon (Katalon Studio 11.8): 60 cases executed. Final cycle: {k['passed']} passed, {k['failed']} failed (linked to DEF-002 and the open chat items). Details in Test-Summary-Report.xlsx."],
    }
    for h, paras in S.items():
        replace_section(doc, h, paras, stop_styles=('Heading 1',), keep_tables=False, stop_regex=r'^\d+[\. ]')
    # Section 5 and 12 keep the template tables; section 8 + 15 text
    replace_section(doc, '5. Roles and Responsibilities', ['Roles are listed in the table below (team of three; every student is also the owner of two modules).'], stop_styles=('Heading 1',), keep_tables=True, stop_regex=r'^\d+[\. ]')
    replace_section(doc, '8. Industry standards', ['ISTQB Foundation terminology and techniques (EP, BVA), IEEE 829 / ISO/IEC/IEEE 29119-3 structure for plans, cases and reports, OWASP Top 10 for the bonus security checks, and the W3C WebDriver standard for UI automation.'], stop_styles=('Heading 1',), stop_regex=r'^\d+[\. ]')
    replace_section(doc, '12. Risk and mitigation', ['Main risks and how we handled them:'], stop_styles=('Heading 1',), keep_tables=True, stop_regex=r'^\d+[\. ]')
    brand_footers(doc)
    update_fields_on_open(doc)
    doc.save(out)


# ------------------------------------------------------------------ Test Plan (ARAB bank sample replaced)
def build_plan(tpl, out):
    doc = Document(os.path.join(tpl, '2-Test-Plan.docx'))
    rep = {'ARAB bank': 'SkillBridge', 'Detailed Test Plan - UIS': 'Detailed Test Plan - CS442 Final Project', 'ARAB System': 'Skill exchange & knowledge legacy platform (SOA)'}
    for p in doc.paragraphs:
        t = p.text.strip()
        if t in rep:
            set_text(p, rep[t])
        elif t.startswith('This copy printed on'):
            set_text(p, f'This copy printed on: \t\t\t\t{DATE}')
        elif t.startswith('Document Last Modification'):
            set_text(p, f'Document Last Modification date: \t\t{DATE}')
        elif t == ', 2016' or t.startswith('This is document template format'):
            delete(p)
        elif t.startswith('Version:'):
            set_text(p, 'Version:\t\t\t\t\t1.1')
        elif t.startswith('Status:'):
            set_text(p, 'Status:\t\t\t\t\t\tFinal')
        elif t.startswith('Revision:'):
            set_text(p, 'Revision:\t\t\t\t\t2')
        elif t.startswith('Document Owner'):
            set_text(p, 'Document Owner: \t\t\t\tTeam SkillBridge (CS442)')
        elif t.startswith('Document Author'):
            set_text(p, 'Document Author: \t\t\t\tAmr Yasser (Test Lead), Malak Fathallah, Shady Hany')
        elif t.startswith('Document Reviewer'):
            set_text(p, 'Document Reviewer:\t\t\t\tCS442 course instructor')
    T = doc.tables
    fill_table(T[0], [['V 1.0', '13 December 2026', 'Initial version (scope, approach, design)', 'Amr Yasser'], ['V 1.1', DATE, 'Cycle 1 / cycle 2 results, defects, schedule', 'Team SkillBridge']])
    fill_table(T[1], [['Amr Yasser', 'Test Lead / Project Manager (S3)', '1.1', DATE], ['Malak Fathallah', 'QA Engineer (S1)', '1.1', DATE], ['Shady Hany', 'QA Engineer (S2)', '1.1', DATE]])
    fill_table(T[2], [['(Instructor)', 'CS442 Software Construction Quality', '1.1', '-']])
    fill_table(T[3], [['CS442 instructor', 'Reviewer'], ['Team SkillBridge', 'Authors']])
    fill_table(T[4], [['Product Owner', 'Team SkillBridge', 'team (course LMS)', 'CS442'], ['Test Lead / Project Manager', 'Amr Yasser (242537)', '-', 'CS442'], ['Test Team', 'Malak Fathallah (240307), Shady Hany (245331)', '-', 'CS442'], ['Development Team', 'Team SkillBridge (SOA course project)', '-', 'CS425 / CS442']])
    fill_table(T[5], [['1. Test Strategy (1-Test-Strategy-Document.docx)', 'Amr Yasser', 'V1.1', DATE], ['2. SkillBridge system documentation (docs/DOCUMENTATION.md)', 'Team SkillBridge', 'V1.0', '14 Dec 2026'], ['3. RTM - Summary sheet of SkillBridge_CS442_Test_Cases.xlsx', 'Team SkillBridge', 'V1.1', DATE], ['4. CS442 Final Project brief', 'Instructor', '-', '-']])
    fill_table(T[6], [['SOA', 'Service-Oriented Architecture'], ['EP / BVA', 'Equivalence Partitioning / Boundary Value Analysis'], ['JWT', 'JSON Web Token (HS256) verified at the API Gateway'], ['KAT / SEL / API', 'Katalon / Selenium / Postman+Jest test case prefixes'], ['SUT', 'System Under Test (SkillBridge build 1.0.0 / 1.0.1)'], ['TCP / gRPC / Redis', 'Internal transports between the gateway and the services']])
    func = []
    for sid, s in STUDENTS.items():
        for m in s['modules']:
            for sub, d in DESIGN[m]['subareas']:
                func.append([f'{m} ({sid})', sub, d])
    fill_table(T[7], func)
    fill_table(T[8], [['NFR-001 Security (bonus)', 'Injection, XSS, JWT tampering/expiry, brute-force throttling, admin authorisation, security headers (qa/bonus/security).'], ['NFR-002 Performance (bonus)', 'JMeter: 50 concurrent users x 20 loops on 5 public gateway endpoints, 1 s response assertion.'], ['NFR-003 Real time', 'Messages delivered live to the other participant through Socket.IO without reload.']])
    fill_table(T[9], [['1', 'Password reset (not implemented in this release)'], ['2', 'Skill Credits payments, exchanges, mentorship, communities, notifications, AI assistant, admin console (not assigned to a student)'], ['3', 'Unit tests inside each microservice; mobile browsers; accessibility audit']])
    fill_table(T[10], [['Cycle 1 (build 1.0.0)', 'Selenium 60 + Jest 60 + Postman 60 on all six modules', '20 Dec 2026'], ['Fix window', 'DEF-001 (gateway) and DEF-003 (chat layout) fixed -> build 1.0.1', '20 Dec 2026'], ['Cycle 2 (build 1.0.1)', 'Retest of failed cases + full regression of all automated suites', '20 Dec 2026']])
    fill_table(T[11], [['API / integration testing', 'Gateway + 11 services healthy (/health); QA accounts created; collection and Jest suites reviewed', 'All 60 API cases executed; no open High defect'], ['System (UI) testing', 'Web client build deployed; ChromeDriver matches Chrome; seed + QA data present', 'All Selenium cases executed; failures logged and triaged'], ['Regression', 'New build with fixes delivered', 'Fixed defects verified; no new failure introduced']])
    # delete the sample business tables (BE14 sample + schedule sample)
    for t in (T[12],):
        t._element.getparent().remove(t._element)

    replace_section(doc, 'Background', ['This Detailed Test Plan describes how Team SkillBridge tests the SkillBridge platform for the CS442 final project. SkillBridge connects students, professionals and retired experts to exchange skills, keep a legacy of experiences and chat in real time. The system follows SOA: a Next.js client calls one API Gateway, which authenticates the user (JWT) and routes to 11 independent services.'])
    replace_section(doc, 'Testing  Objectives', ['The objectives of testing are:', '- Verify six user-facing modules (Login, Signup, User Profile, Search, Chat, Content Management) against their validation rules and expected behaviour.', '- Apply EP and BVA to every input and automate each case in three tools (Katalon, Selenium, Postman/Jest) with one shared ID.', '- Find, report and retest defects, and give the team a clear release recommendation.'])
    replace_section(doc, 'Document Audience', ['Course instructor, the three team members (as testers and developers).'])
    replace_section(doc, 'References', ['This document is based on and refers to the following documents:'], keep_tables=True)
    replace_section(doc, 'Definition and Acronyms', ['Terms used in this document:'], keep_tables=True)
    replace_section(doc, 'In  Scope', ['This test activity focuses on the following:', '1. Login and Signup (S1 Malak Fathallah).', '2. User Profile and Search (S2 Shady Hany).', '3. Chat and Content Management (S3 Amr Yasser).'])
    replace_section(doc, 'Functional   Scope', ['Functional areas and sub-areas in scope:'], keep_tables=True)
    replace_section(doc, 'Non Functional Scope', ['Non functional areas (bonus):'], keep_tables=True)
    replace_section(doc, 'Out of Scope', ['Not tested in this plan:'], keep_tables=True)
    replace_section(doc, 'Testing Exclusions', ['Katalon suites run in Katalon Studio on a team laptop (Windows), because the Linux CI container cannot run Katalon Studio; in CI the same scripts are pre-validated with a Katalon-API shim. Email delivery and production deployment are excluded.'])
    replace_section(doc, 'Detailed Test Approach', ['Black-box testing driven by one case specification (qa/spec/cases.py). For every module each student wrote 10 Katalon, 10 Selenium and 10 API cases using EP and BVA. UI tools use stable locators (id, aria-label, data-testid) and explicit waits only. API cases run twice: as a Postman collection (newman) and as Jest code with identical IDs. All cases run against a local environment reset by qa/setup/accounts.mjs.'])
    replace_section(doc, 'Naming Conventions', ['Test case ID: Sn-TOOL-nn, n = student (S1..S3), TOOL = KAT | SEL | API, nn = 01-10 first module, 11-20 second module. The same ID is used in Excel, Katalon (test case name), Selenium (runTest id), Postman (request name) and Jest (test title). Scenario IDs: TS-Sn-nn. Defects: DEF-nnn.'])
    replace_section(doc, 'Test Case Design', ['Each input is split into valid and invalid equivalence classes and tested at min-1, min, max, max+1 (see each student\'s design explanation in 02_Test_Cases). Every API module has 6-8 negative cases (requirement: at least 2). Real-time chat is tested with two browsers. Regression = full re-run of the automated suites on every new build.'])
    replace_section(doc, 'Test Scheduling', ['Execution cycles:'], keep_tables=True)
    replace_section(doc, 'Data Build', ['Data comes from scripts/seed.mjs (12 people, skills, experiences, communities) plus qa/setup/accounts.mjs, which creates the QA accounts (qa.s1, qa.suspended, qa.s2, qa.s2pw, qa.s3a, qa.s3b, qa.s3c), resets the S2 profile and opens the QA conversation. Unique emails are generated per run for signup cases.'])
    replace_section(doc, 'Pass/Fail Criteria', ['A case passes when every expected result is observed; a case fails on any difference, and the difference is logged as a defect. Release criteria: no open Critical/High defect; all Medium defects fixed or accepted by the team.'], stop_styles=('K Heading 1', 'Heading 1'), keep_tables=True)
    # Test Conditions: one sub-heading per module
    h = find_par(doc, 'Test Conditions', 'K Heading 1')
    el = h._element.getnext()
    from docx.text.paragraph import Paragraph
    while el is not None:
        if el.tag == qn('w:p') and Paragraph(el, doc).style.name == 'K Heading 1':
            break
        nxt = el.getnext(); el.getparent().remove(el); el = nxt
    last = h
    for sid, s in STUDENTS.items():
        for m in s['modules']:
            last = insert_after(last, f'{m} - {sid} {s["name"]}', 'Heading 2')
            last = insert_after(last, 'Testing will demonstrate the following:', 'Normal')
            for cond in DESIGN[m]['conditions']:
                last = insert_after(last, '- ' + cond, 'Normal')
    replace_section(doc, 'Test Environments', ['All testing runs on a local SkillBridge stack started with `npm run dev` (Turborepo) plus MongoDB and Redis in Docker.'])
    replace_section(doc, 'Client Side Infrastructure', ['Windows 11 / Ubuntu 24.04 laptops, Google Chrome 158 with ChromeDriver 158, Katalon Studio, Postman, Node.js 22.'])
    replace_section(doc, 'Host/Server Side Infrastructure', ['Web client (Next.js 16) on :3000, API Gateway (NestJS) on :4000, 11 microservices on internal ports, MongoDB 7 (database per service), Redis 7 (event broker). QA configuration: RATE_LIMIT_AUTH_PER_MIN=300 so automated logins are not throttled.'])
    replace_section(doc, 'Middleware', ['API Gateway (JWT verification, routing, rate limiting, Socket.IO), Redis pub/sub broker, TCP and gRPC transports between services.'])
    replace_section(doc, 'Test Data preparation', ['Run `node scripts/seed.mjs` once, then `node qa/setup/accounts.mjs` before each cycle. All QA accounts use the password QaPass2026!.'])
    replace_section(doc, 'Test Schedule', [('table', ['Activity', 'Dates', 'Owner'], [['Strategy, plan, scope', '13-14 Dec 2026', 'Amr Yasser (Test Lead)'], ['EP/BVA design + workbook', '14-16 Dec 2026', 'All'], ['Automation (Katalon, Selenium, Postman, Jest)', '16-19 Dec 2026', 'All'], ['Cycle 1 execution + triage', '20 Dec 2026', 'All'], ['Fixes (build 1.0.1) + cycle 2 regression', '20 Dec 2026', 'Developers + all'], ['Reports, release notes, packaging', '20 Dec 2026', 'All']], [7, 4, 4])])
    a = find_par(doc, 'Appendix A', 'K Heading 1')
    nxt = a._element.getnext()
    if nxt is not None and nxt.tag == qn('w:p'):
        nxt.getparent().remove(nxt)
    p = insert_after(a, 'SkillBridge architecture: web client -> API Gateway -> 11 services (HTTP, TCP, gRPC, Redis events), each with its own database.', 'Normal')
    img = os.path.join(REPO, 'docs', 'diagrams', 'architecture.png')
    if os.path.exists(img):
        pic = insert_after(p)
        pic.add_run().add_picture(img, width=Cm(16))
    for p in list(doc.paragraphs):
        if p.text.strip().startswith(('[Document all other', '<Select from below')):
            delete(p)
    swap = {'ARAB System': 'SkillBridge', 'ARAB BANK Confidential': 'Team SkillBridge - CS442', 'ARAB BANK': 'SkillBridge',
            '<Version>': 'Version 1.1', '<Draft/Revised/Final>': 'Final'}
    for sec in doc.sections:
        for part in (sec.header, sec.footer, sec.first_page_header, sec.first_page_footer, sec.even_page_header, sec.even_page_footer):
            for p in part.paragraphs + [q for t in part.tables for row in t.rows for c in row.cells for q in c.paragraphs]:
                for r in p.runs:
                    for a, b in swap.items():
                        if a in r.text:
                            r.text = r.text.replace(a, b)
                t = p.text
                if any(a in t for a in swap):
                    for a, b in swap.items():
                        t = t.replace(a, b)
                    set_text(p, t)
    update_fields_on_open(doc)
    doc.save(out)


# ------------------------------------------------------------------ Bug reports + release notes
def build_bug_reports(tpl, outdir):
    for d in DEFECTS:
        doc = Document(os.path.join(tpl, 'Sample-Bug-Report-Template.docx'))
        vals = {
            'Defect ID': d['id'], 'Reporter Name': f"{d['reporter']} ({d['owner']})", 'Defect Reported Date': DATE, 'Who Detected': 'QA (student tester)',
            'How Detected': f"Testing - automated case {d['found_by']}", 'Project Name': 'SkillBridge', 'Release/Build Version': f"Found in {d['build_found']}" + (f", fixed in {d['build_fixed']}" if d['build_fixed'] != '-' else ''),
            'Defect/Enhancement': 'Defect', 'Environment': 'Ubuntu 24.04 (container) / Google Chrome 158 + ChromeDriver 158 / Node.js 22 / MongoDB 7 / Redis 7; SkillBridge web :3000, gateway :4000',
            'Priority': d['priority'], 'Severity': d['severity'], 'Status': d['status'], 'Description': f"{d['title']}. {d['description']}",
            'Steps to reproduce': '', 'URL': d['url'], 'Expected Result': d['expected'], 'Actual Result': d['actual'],
            'Defect Close Date': DATE if d['status'] == 'Closed' else 'Open (not closed)'}
        paras = list(doc.paragraphs)
        for p in paras:
            t = p.text
            if t.startswith('(E.g.'):
                delete(p); continue
            key = t.split(':')[0].strip()
            if key in vals:
                set_text(p, f'{key}: {vals[key]}')
                if p.runs:
                    p.runs[0].bold = False
                    r = p.runs[0]; r.text = ''
                    b = p.add_run(f'{key}: '); b.bold = True
                    p.add_run(vals[key])
                    p._element.remove(r._element); p._element.insert(1, b._element)
                if key == 'Steps to reproduce':
                    last = p
                    for i, s in enumerate(d['steps'], 1):
                        last = insert_after(last, f'{i}. {s}', 'Normal')
                if key == 'Actual Result':
                    extra = insert_after(p, '', 'Normal')
                    rr = extra.add_run('Root cause / fix: '); rr.bold = True
                    extra.add_run(f"{d['root']} {d['fix']}")
        brand_footers(doc)
        doc.save(os.path.join(outdir, f"Bug_Report_{d['id']}.docx"))


def build_release_notes(tpl, out):
    doc = Document(os.path.join(tpl, 'Software-Release-Notes.docx'))
    fixed = [d for d in DEFECTS if d['status'] == 'Closed']
    known = [d for d in DEFECTS if d['status'] != 'Closed']
    for p in list(doc.paragraphs):
        t = p.text.strip()
        if t.startswith('Product/Project'):
            set_text(p, 'Product/Project: SkillBridge - skill exchange & knowledge legacy platform')
        elif t.startswith('Release Version'):
            set_text(p, 'Release Version No.: 1.0.1')
        elif t.startswith('Release Date'):
            set_text(p, f'Release Date: {DATE}')
        elif t.startswith('Description'):
            set_text(p, 'Description: Quality release produced from the CS442 test cycles. It fixes the defects found in cycle 1 (invalid chat conversations and a chat layout breakage) and makes test-environment limits configurable. All Selenium and API regression suites were re-run on this build.')
        elif t == 'Fix 1':
            last = p
            set_text(p, f"{fixed[0]['id']}: {fixed[0]['title']} - {fixed[0]['fix']}")
            for d in fixed[1:]:
                last = insert_after(last, f"{d['id']}: {d['title']} - {d['fix']}", 'List Paragraph')
        elif t == 'Improvement 1':
            set_text(p, 'API Gateway rate limits are configurable per environment (RATE_LIMIT_AUTH_PER_MIN, RATE_LIMIT_AI_PER_MIN); defaults unchanged (20 and 12 per minute).')
        elif t == 'Improvement 2':
            set_text(p, 'Stable data-testid hooks added to forms, toasts, cards, empty states and chat messages for reliable UI automation.')
        elif t == 'Improvement 3':
            set_text(p, 'QA tooling: idempotent QA data setup, 180 documented test cases, Katalon / Selenium / Postman / Jest suites with shared IDs.')
        elif t.startswith('Known issues'):
            last = p
            for d in known:
                last = insert_after(last, f"{d['id']} ({d['severity']}): {d['title']}. Workaround/plan: {d['fix']}", 'List Paragraph')
            last = insert_after(last, 'Out of scope for this release: password reset.', 'List Paragraph')
    brand_footers(doc)
    doc.save(out)


# ------------------------------------------------------------------ per-student design + execution reports
def heading(doc, text, lvl=1):
    return doc.add_heading(text, lvl)


def build_design(sid, out):
    s = STUDENTS[sid]
    doc = Document()
    doc.styles['Normal'].font.size = Pt(10)
    doc.add_heading(f"{sid} - {s['name']} ({s['id']}) - Test Design Explanation", 0)
    doc.add_paragraph(f"SkillBridge - CS442 Final Project - {DATE}. Modules owned: {s['modules'][0]} and {s['modules'][1]}.")
    for m in s['modules']:
        D = DESIGN[m]
        heading(doc, f'Module: {m}', 1)
        doc.add_paragraph(D['intro'])
        heading(doc, 'Equivalence partitions and boundaries', 2)
        new_table(doc, ['Input / rule', 'Valid classes', 'Invalid classes', 'Boundaries tested'], D['partitions'], [3.5, 4, 4.5, 4])
        heading(doc, 'Why these cases', 2)
        for line in D['why']:
            doc.add_paragraph(line, style='List Bullet')
        heading(doc, 'Case allocation per tool', 2)
        rows = []
        for c in [c for c in CASES if c['owner'] == sid and c['suite'] == m]:
            rows.append([c['id'], c['tech'], c['desc'], c['data'][:60]])
        new_table(doc, ['ID', 'Technique', 'Case', 'Data'], rows, [2.5, 3, 7, 4.5], font=8)
    heading(doc, 'Automation design decisions', 1)
    for line in ['Locators: element ids (#email, #h, #t...), aria-labels (Message, Send, Level) and data-testid hooks (form-error, toast-*, skill-card, message). No absolute XPath, no CSS classes that change with styling.',
                 'Waits: explicit waits only (until.elementLocated / elementIsVisible / urlContains / custom conditions such as "message not pending"). No sleeps.',
                 'Independence: every Selenium and Katalon case starts a fresh browser; signed-in cases inject the JWT into localStorage (same as the app) so that only the Login/Signup suites depend on the login form.',
                 'Test data: QA accounts are created idempotently; signup cases use unique timestamped emails; long values are set through the React value setter to keep runs fast.',
                 'Traceability: the same ID is used in Excel, Katalon, Selenium, Postman and Jest; tools/check_ids.py fails if an ID is missing in any tool.']:
        doc.add_paragraph(line, style='List Bullet')
    doc.save(out)


def build_execution(sid, out, shots):
    s = STUDENTS[sid]
    doc = Document(); doc.styles['Normal'].font.size = Pt(10)
    doc.add_heading(f"{sid} - {s['name']} ({s['id']}) - Execution Report", 0)
    doc.add_paragraph(f"SkillBridge build 1.0.0 (cycle 1) and 1.0.1 (cycle 2), executed {DATE} on Ubuntu 24.04, Chrome 158, Node.js 22. Final status below is from cycle 2.")
    rows = []
    for m in s['modules']:
        for tool in ('KAT', 'SEL', 'API'):
            st = [outcome(c)[1] for c in CASES if c['owner'] == sid and c['suite'] == m and c['tool'] == tool]
            rows.append([m, TOOLS[tool], len(st), st.count('Pass'), st.count('Fail'), st.count('Not Run')])
    new_table(doc, ['Module', 'Tool', 'Cases', 'Pass', 'Fail', 'Not run'], rows, [3.5, 5, 1.5, 1.5, 1.5, 2])
    doc.add_paragraph()
    doc.add_paragraph('Katalon cases were executed in Katalon Studio 11.8 on Windows (Chrome); the exported suite reports are in 04_Katalon/reports.')
    heading(doc, 'Case results', 1)
    rows = []
    for c in [c for c in CASES if c['owner'] == sid]:
        a, st, d, cm = outcome(c)
        rows.append([c['id'], c['desc'], st, d, (cm or '')[:140]])
    new_table(doc, ['ID', 'Case', 'Status', 'Defect', 'Notes'], rows, [2.3, 6, 1.5, 1.6, 6], font=7)
    heading(doc, 'Command-line evidence', 1)
    for cyc in ('cycle1', 'cycle2'):
        log = os.path.join(EVID, cyc, 'selenium.log')
        if os.path.exists(log):
            lines = [l.rstrip() for l in open(log, encoding='utf-8') if l.strip() and (sid in l or l.startswith('===') and sid in l or l.startswith('  ') and False)]
            doc.add_paragraph(f'Selenium {cyc} (node run-all.js):', style='Intense Quote' if 'Intense Quote' in [st.name for st in doc.styles] else None)
            p = doc.add_paragraph('\n'.join(lines))
            for r in p.runs:
                r.font.name = 'Consolas'; r.font.size = Pt(8)
    heading(doc, 'Screenshots (Selenium, final cycle)', 1)
    for cid in shots:
        f = os.path.join(EVID, 'cycle2', 'selenium-screenshots', f'{cid}.png')
        if os.path.exists(f):
            c = next(x for x in CASES if x['id'] == cid)
            doc.add_paragraph(f"{cid} - {c['desc']} ({outcome(c)[1]})").runs[0].bold = True
            doc.add_picture(f, width=Cm(15))
    doc.save(out)


SHOTS = {'S1': ['S1-SEL-01', 'S1-SEL-02', 'S1-SEL-14', 'S1-SEL-18'], 'S2': ['S2-SEL-01', 'S2-SEL-03', 'S2-SEL-11', 'S2-SEL-20'],
         'S3': ['S3-SEL-02', 'S3-SEL-08', 'S3-SEL-09', 'S3-SEL-11', 'S3-SEL-18']}

if __name__ == '__main__':
    tpl, out = sys.argv[1], sys.argv[2]
    for d in ('01_Documentation', '02_Test_Cases', '03_Defects'):
        os.makedirs(os.path.join(out, d), exist_ok=True)
    build_strategy(tpl, os.path.join(out, '01_Documentation', '1-Test-Strategy-Document.docx'))
    build_plan(tpl, os.path.join(out, '01_Documentation', '2-Test-Plan.docx'))
    build_release_notes(tpl, os.path.join(out, '01_Documentation', 'Software-Release-Notes.docx'))
    build_bug_reports(tpl, os.path.join(out, '03_Defects'))
    for sid in STUDENTS:
        build_design(sid, os.path.join(out, '02_Test_Cases', f'{sid}_design.docx'))
        build_execution(sid, os.path.join(out, '01_Documentation', f'{sid}_Execution_Report.docx'), SHOTS[sid])
    print('docx done')
