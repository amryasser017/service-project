#!/usr/bin/env bash
# Local helper: rebuild every backend app and (re)start it in the background.
set -e
LOGS=${LOGS:-/tmp/skillbridge-logs}
mkdir -p "$LOGS"
pkill -f "node dist/main.js" 2>/dev/null || true
npx turbo build --filter=@skillbridge/api-gateway --filter='./apps/services/*' --output-logs=errors-only
sleep 1
for d in apps/services/*/ apps/api-gateway/; do
  n=$(basename "$d")
  (cd "$d" && setsid nohup node dist/main.js > "$LOGS/$n.log" 2>&1 < /dev/null &)
done
echo "started; logs in $LOGS"
