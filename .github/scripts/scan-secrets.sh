#!/usr/bin/env bash
# Uso: scan-secrets.sh repo | scan-secrets.sh dir <pasta>
# Mostra só onde encontrou, nunca o valor.
set -euo pipefail

pattern='npg_[A-Za-z0-9]{8,}|postgres(ql)?://[^[:space:]"'"'"']+:[^[:space:]"'"'"']+@[^[:space:]"'"'"']*neon\.tech|fc-[a-f0-9]{32}|GOCSPX-[A-Za-z0-9_-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----'

case "${1:-}" in
  repo)
    # Todo o histórico: apagar num commit seguinte não remove um segredo.
    found=$(git log --all --format='%h' --extended-regexp -G "$pattern" -- . ':!.github/scripts/scan-secrets.sh')
    ;;
  dir)
    found=$(grep -rlaE -e "$pattern" "$2" || [ $? -eq 1 ])
    ;;
  *)
    echo "uso: $0 repo | dir <pasta>" >&2
    exit 2
    ;;
esac

if [ -n "$found" ]; then
  printf 'Possível segredo encontrado em:\n%s\n' "$found" >&2
  exit 1
fi
echo 'Nenhum segredo encontrado.'
