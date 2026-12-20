"""07_Bonus report: security results + JMeter results (from the real runs)."""
import os, sys, json
from docx import Document
from docx.shared import Pt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from build_docx import new_table, DATE
EV = os.path.join(HERE, '..', 'evidence', 'bonus')

def build(out):
    doc = Document(); doc.styles['Normal'].font.size = Pt(10)
    doc.add_heading('SkillBridge - CS442 Bonus: Security & Performance Testing', 0)
    doc.add_paragraph(f'Executed {DATE} against build 1.0.1 (API Gateway http://localhost:4000).')
    doc.add_heading('1. Security testing (Jest, 07_Bonus/security)', 1)
    doc.add_paragraph('Covers the bonus items of the brief: injection (SQL/NoSQL), XSS, session timeout (expired JWT), token tampering, brute-force protection (throttling instead of CAPTCHA), authorisation and security headers.')
    res = json.load(open(os.path.join(EV, 'security-results.json')))
    rows = [[a['title'].split(' - ')[0], a['title'].split(' - ', 1)[1], 'Pass' if a['status'] == 'passed' else 'Fail', '' if a['status'] == 'passed' else 'DEF-005'] for s in res['testResults'] for a in s['assertionResults']]
    new_table(doc, ['ID', 'Check', 'Status', 'Defect'], rows, [1.8, 11, 1.6, 1.8])
    doc.add_paragraph()
    doc.add_paragraph('Notes: SEC-05 signs a token with the gateway secret but an expiry in the past, proving sessions really expire. SEC-10 sends limit+5 failed logins and receives HTTP 429 (the login rate limit is the anti-automation control; SkillBridge has no CAPTCHA). SEC-09 failed: missing nosniff / frame headers, logged as DEF-005 (Low, open). XSS in the UI is covered by S3-KAT-03 (message rendered as text).')
    doc.add_heading('2. Performance testing (Apache JMeter 5.6.3)', 1)
    doc.add_paragraph('Plan SkillBridge_load.jmx: 50 virtual users, 10 s ramp-up, 20 loops, 5 public read endpoints through the API Gateway (search, people, experiences, communities, health fan-out to 11 services). Assertions: HTTP 200 and response time < 1000 ms.')
    st = json.load(open(os.path.join(EV, 'jmeter-report', 'statistics.json')))
    rows = [[k, v['sampleCount'], f"{v['errorPct']:.1f}%", f"{v['meanResTime']:.0f}", f"{v['pct1ResTime']:.0f}", f"{v['pct2ResTime']:.0f}", f"{v['maxResTime']:.0f}", f"{v['throughput']:.1f}"] for k, v in sorted(st.items(), key=lambda x: x[0] == 'Total')]
    new_table(doc, ['Request', 'Samples', 'Errors', 'Avg ms', 'p90 ms', 'p95 ms', 'Max ms', 'Req/s'], rows, [5.5, 1.5, 1.5, 1.4, 1.4, 1.4, 1.4, 1.4], font=8)
    doc.add_paragraph()
    doc.add_paragraph('Result: 0% errors and every response far below the 1 s target on one machine. /health is the slowest request because the gateway calls all 11 services in parallel. Full HTML dashboard: 07_Bonus/jmeter/report/index.html.')
    doc.add_heading('3. How to run', 1)
    for l in ['cd 07_Bonus/security && npm install && npx jest --runInBand   (env: JWT_SECRET = gateway secret, RATE_LIMIT_AUTH_PER_MIN = gateway limit)',
              'jmeter -n -t 07_Bonus/jmeter/SkillBridge_load.jmx -l results.jtl -e -o report   (optional -Jusers=50 -Jloops=20 -Jhost=localhost -Jport=4000)']:
        doc.add_paragraph(l, style='List Bullet')
    doc.save(out)

if __name__ == '__main__':
    build(sys.argv[1]); print('bonus done')
