# Katalon script validation (shim)

Katalon Studio is a desktop application and cannot run in our Linux CI container. To still catch mistakes in the
Katalon scripts before the real run, `run.sh` executes every Test Suite of `qa/katalon/SkillBridge_CS442` on Chrome
using `src/` — small classes with the same package names and method signatures as Katalon's WebUI API, implemented
with Selenium WebDriver. The test case scripts and `Keywords/qa/SB.groovy` are used unchanged.

This validates the scripts' logic only. The graded execution is the run in Katalon Studio (reports in 04_Katalon/reports).
