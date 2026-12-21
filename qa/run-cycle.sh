#!/usr/bin/env bash
# Runs a full test cycle (all three automated tools) and stores logs in evidence/<cycle>/
# Usage: CHROMEDRIVER=/path/to/chromedriver ./run-cycle.sh cycle1
set -u
CYCLE=${1:-cycle1}
cd "$(dirname "$0")"
OUT=evidence/$CYCLE; mkdir -p "$OUT"
node setup/accounts.mjs > "$OUT/setup.log" 2>&1
(cd api-tests && node postman/build-collection.mjs >/dev/null && npx jest --runInBand --json --outputFile="../$OUT/jest-results.json" > "../$OUT/jest.log" 2>&1)
(cd api-tests && npx -y newman@6 run postman/SkillBridge_CS442.postman_collection.json -e postman/SkillBridge_local.postman_environment.json --working-dir . -r cli,json --reporter-json-export "../$OUT/newman-results.json" --color off > "../$OUT/newman.log" 2>&1)
rm -rf evidence/selenium && (cd selenium && node run-all.js > "../$OUT/selenium.log" 2>&1)
cp -r evidence/selenium "$OUT/selenium-screenshots"
if command -v mvn >/dev/null; then node setup/accounts.mjs >/dev/null; tools/katalon_shim/run.sh katalon/SkillBridge_CS442 "$OUT/katalon-shim" > "$OUT/katalon-shim.log" 2>&1 || true; fi
echo "cycle $CYCLE done"; tail -1 "$OUT/selenium.log"; grep -E "^Tests:" "$OUT/jest.log"; grep -E "assertions" "$OUT/newman.log"; grep SUMMARY "$OUT/katalon-shim.log" 2>/dev/null || true
