#!/usr/bin/env bash
# Executes the Katalon project's suites on Chrome WITHOUT Katalon Studio, by running the same Groovy scripts against
# an executable stand-in of the Katalon WebUI API (src/). Purpose: validate the scripts' logic (locators, waits,
# expected messages) in CI. The graded Katalon run is still done in Katalon Studio.
# Usage: CHROMEDRIVER=/path/chromedriver tools/katalon_shim/run.sh <katalon project dir> <output dir> [suite prefix]
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; W="${TMPDIR:-/tmp}/katalon-shim"; mkdir -p "$W/classes"
[ -d "$W/lib" ] || mvn -q -f "$HERE/pom.xml" dependency:copy-dependencies -DoutputDirectory="$W/lib"
CP="$(ls "$W"/lib/*.jar | tr '\n' ':')"
java -cp "$CP" org.codehaus.groovy.tools.FileSystemCompiler -d "$W/classes" $(find "$HERE/src" -name '*.groovy')
java -cp "$CP:$W/classes" org.codehaus.groovy.tools.FileSystemCompiler -d "$W/classes" "$1/Keywords/qa/SB.groovy"
java -Dstdout.encoding=UTF-8 -cp "$CP:$W/classes" groovy.ui.GroovyMain "$HERE/Runner.groovy" "$@"
