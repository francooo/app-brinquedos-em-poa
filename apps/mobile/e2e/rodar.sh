#!/usr/bin/env bash
# Chamado pelo workflow telas.yml, com o emulador já ligado.
set -uo pipefail
root=$(pwd)
mkdir -p telas
node apps/mobile/e2e/api-falsa.mjs > telas/api.log 2>&1 &
server=$!
adb reverse tcp:3333 tcp:3333
adb install -r apps/mobile/android/app/build/outputs/apk/release/app-release.apk
adb logcat -c
(cd telas && maestro test --debug-output maestro "$root/apps/mobile/e2e/percurso.yaml")
status=$?
adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > telas/app.log
kill "$server"
exit "$status"
