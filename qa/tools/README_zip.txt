SkillBridge - CS442 Software Construction Quality - Final Project
================================================================
Team: SkillBridge   (Project Manager / Test Lead: Amr Yasser)
  S1  Malak Fathallah   240307   Modules: Login, Signup
  S2  Shady Hany        245331   Modules: User Profile, Search
  S3  Amr Yasser        242537   Modules: Chat (real-time messaging), Content Management (experiences + media)

System under test: SkillBridge (our CS425 SOA project) - Next.js web client + NestJS API Gateway + 11 microservices.
Source code: GitHub repository amryasser017/service-project (folder qa/ holds this test project).

Test case IDs: Sn-TOOL-nn  (n = student, TOOL = KAT | SEL | API, nn 01-10 = first module, 11-20 = second module).
The same ID is used in the Excel workbook, Katalon, Selenium, Postman and Jest.  180 cases = 3 x 2 modules x 3 tools x 10.

Folder contents
---------------
01_Documentation  Test Strategy, Test Plan, Status Report, Test Summary Report, Release Notes,
                  S1/S2/S3 execution reports (results + screenshots).
02_Test_Cases     SkillBridge_CS442_Test_Cases.xlsx (Summary, one sheet per student, all cases),
                  Test-Scenario.xlsx, S1_design.docx, S2_design.docx, S3_design.docx (EP/BVA explanations).
03_Defects        Defect-Triage.xlsx + Bug_Report_DEF-001..006.docx
04_Katalon        Katalon Studio project SkillBridge_CS442 (Test Cases/S1..S3, one Test Suite per student+module),
                  reports/ (Katalon Studio exports) and script-validation/ (pre-run of the scripts on Chrome).
05_Selenium       Selenium WebDriver (JavaScript) project, tests/S1, tests/S2, tests/S3 + reports/ (logs, screenshots).
06_API_Testing    Jest project (tests/S1..S3) + postman/ collection & environment + reports/ (Jest JSON, newman JSON/log).
07_Bonus          Security test suite + JMeter load test (plan, HTML report) + Bonus_Report.docx.
setup             accounts.mjs - creates the QA accounts/data every suite needs (run before each cycle).

Results (final cycle, build 1.0.1)
----------------------------------
Selenium 60 cases: 59 pass, 1 fail (DEF-002, deferred)        API 60 cases (Jest + Postman): 60 pass
Katalon 60 cases: executed in Katalon Studio 11.8 on Windows - 60/60 pass (reports in 04_Katalon/reports;
                  one test-script issue in S3-KAT-01 was fixed and the Chat suite re-run).
Defects: DEF-001 (Medium), DEF-003 (High) and DEF-006 (High) fixed in 1.0.1 and verified in cycle 2;
DEF-002, DEF-004 deferred (Low); DEF-005 (Low, bonus security) open.

How to run
----------
Requirements: Node.js 18+ (22 used), Docker (MongoDB + Redis), Google Chrome + matching ChromeDriver,
Katalon Studio, Postman (or newman), optionally Apache JMeter 5.6.

1. Start SkillBridge from the repository root:
     docker run -d -p 27017:27017 mongo:7      docker run -d -p 6379:6379 redis:7
     npm install
     QA environment only - raise the login rate limit: in apps/api-gateway/.env set  RATE_LIMIT_AUTH_PER_MIN=300
     (a PowerShell $env: variable does NOT reach the gateway: turbo filters undeclared environment variables)
     npm run dev            (web http://localhost:3000, API Gateway http://localhost:4000)
     node scripts/seed.mjs  (demo data; password of seed users: SkillBridge2026!)
2. QA data (every cycle):   node setup/accounts.mjs      (QA accounts use password QaPass2026!)
3. Selenium:   cd 05_Selenium && npm install && npm test          (or npm run test:s1 / test:s2 / test:s3)
               HEADLESS=0 shows the browser; CHROMEDRIVER=<path> if chromedriver is not on PATH.
4. API (Jest): cd 06_API_Testing && npm install && npm test        (npm run test:s1 / s2 / s3)
   Postman:    run "node postman/build-collection.mjs" (refreshes the environment, creates fixtures/big-8mb.png),
               then import postman/SkillBridge_CS442.postman_collection.json + SkillBridge_local.postman_environment.json
               or: npx newman run postman/SkillBridge_CS442.postman_collection.json -e postman/SkillBridge_local.postman_environment.json --working-dir .
5. Katalon:    open 04_Katalon/SkillBridge_CS442/SkillBridge_CS442.prj, check Profiles > default (BASE_URL, API_URL),
               run each Test Suite with Chrome and export the report to 04_Katalon/reports.
               Then fill ACTUAL RESULT / STATUS of the Sn-KAT-nn rows in the workbook.

Tool versions used: Node.js 22, selenium-webdriver 4.x, Chrome/ChromeDriver 158, Jest 30, newman 6, JMeter 5.6.3.
Note: the brief asks for 4-7 students; our team has 3, each owning 2 modules as required.
