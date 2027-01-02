#!/usr/bin/env bash
# Chamado pelo workflow telas.yml, com o emulador já ligado.
set -uo pipefail
root=$(pwd)
mkdir -p telas
# Retrato da NASA, em domínio público, para provar que o app recusa rostos.
FOTO_COM_ROSTO=$(mktemp)
export FOTO_COM_ROSTO
curl -fsSL --retry 3 -o "$FOTO_COM_ROSTO" https://raw.githubusercontent.com/scikit-image/scikit-image/v0.22.0/skimage/data/astronaut.png || exit 1
node apps/mobile/e2e/api-falsa.mjs > telas/api.log 2>&1 &
server=$!
adb reverse tcp:3333 tcp:3333
# Avisos do próprio sistema (como o launcher travado) cobririam o app. Uma falha do app ainda reprova o percurso.
adb shell settings put global hide_error_dialogs 1
adb install -r app-release.apk
adb logcat -c
(cd telas && maestro test --debug-output maestro "$root/apps/mobile/e2e/percurso.yaml")
status=$?
adb logcat -d -s ReactNativeJS:V AndroidRuntime:E > telas/app.log
# As capturas ficam onde o Maestro decidir: junta todas num lugar só.
find telas "$HOME/.maestro/tests" -name '*.png' -not -path 'telas/capturas/*' -print0 2>/dev/null |
  while IFS= read -r -d '' file; do mkdir -p telas/capturas && cp "$file" telas/capturas/; done
kill "$server"
exit "$status"
