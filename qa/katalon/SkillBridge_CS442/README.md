# SkillBridge CS442 - Katalon Studio project

Open this folder in Katalon Studio (File > Open Project > select `SkillBridge_CS442.prj`).

1. Start SkillBridge (`npm run dev` at the repo root) and run `node qa/setup/accounts.mjs` once.
2. Check `Profiles > default` (BASE_URL, API_URL).
3. Run a suite from `Test Suites/` (one per student and module), e.g. `S1_Malak_Login`, with Chrome.
4. Export the report (Reports > right-click > Export as HTML/PDF) into `04_Katalon/reports/`.

All locators are CSS / data-testid based and built in `Keywords/qa/SB.groovy`; every wait is explicit.
