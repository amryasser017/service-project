#!/usr/bin/env bash
# Builds SkillBridge_CS442_FinalProject.zip from qa/, the course templates and the evidence.
# Usage: tools/package.sh "<templates dir>" <output dir>
set -euo pipefail
QA="$(cd "$(dirname "$0")/.." && pwd)"; TPL="${1:?templates dir}"; OUT="${2:?output dir}"
NAME=SkillBridge_CS442_FinalProject; R="${OUT:?}/${NAME:?}"
rm -rf "${R:?}" "${OUT:?}/${NAME:?}.zip"; mkdir -p "$R"
python3 "$QA/tools/check_ids.py"
python3 "$QA/tools/build_xlsx.py" "$TPL" "$R"
python3 "$QA/tools/build_docx.py" "$TPL" "$R"
cp "$QA/tools/README_zip.txt" "$R/README.txt"
mkdir -p "$R/setup"; cp "$QA/setup/accounts.mjs" "$R/setup/"
mkdir -p "$R/04_Katalon/reports"; cp -r "$QA/katalon/SkillBridge_CS442" "$R/04_Katalon/"
echo "Export Katalon Studio suite reports here (HTML/PDF) after running the suites." > "$R/04_Katalon/reports/README.txt"
S="$R/05_Selenium"; mkdir -p "$S/reports"
cp -r "$QA/selenium/package.json" "$QA/selenium/helpers.js" "$QA/selenium/run-all.js" "$QA/selenium/tests" "$QA/selenium/fixtures" "$S/"
for c in cycle1 cycle2; do mkdir -p "$S/reports/$c"; cp "$QA/evidence/$c/selenium.log" "$S/reports/$c/"; cp -r "$QA/evidence/$c/selenium-screenshots" "$S/reports/$c/screenshots"; done
A="$R/06_API_Testing"; mkdir -p "$A/reports" "$A/fixtures"
cp -r "$QA/api-tests/package.json" "$QA/api-tests/helpers.js" "$QA/api-tests/tests" "$QA/api-tests/postman" "$A/"
cp "$QA/api-tests/fixtures/diagram.png" "$QA/api-tests/fixtures/notes.txt" "$A/fixtures/"
for c in cycle1 cycle2; do mkdir -p "$A/reports/$c"; cp "$QA/evidence/$c/"jest* "$QA/evidence/$c/"newman* "$A/reports/$c/" 2>/dev/null || true; done
B="$R/07_Bonus"; mkdir -p "$B/security" "$B/jmeter"
cp "$QA/bonus/security/package.json" "$QA/bonus/security/security.test.js" "$QA/evidence/bonus/security.log" "$QA/evidence/bonus/security-results.json" "$B/security/"
cp "$QA/bonus/jmeter/SkillBridge_load.jmx" "$QA/evidence/bonus/jmeter-results.jtl" "$B/jmeter/"; cp -r "$QA/evidence/bonus/jmeter-report" "$B/jmeter/report"
python3 "$QA/tools/build_bonus.py" "$B/Bonus_Report.docx"
(cd "$OUT" && zip -qr "$NAME.zip" "$NAME")
ls -la "$OUT/$NAME.zip"
