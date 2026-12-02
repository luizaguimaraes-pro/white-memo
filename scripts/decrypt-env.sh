#!/usr/bin/env bash
# Descriptografa os .env*.enc deste projeto (SOPS + age).
# Chave privada: ~/.config/sops/age/keys.txt do usuário que roda o deploy (ou a chave admin).
set -euo pipefail
cd "$(dirname "$0")/.."
find . -name ".env*.enc" -not -path "*/node_modules/*" | while read -r enc; do
  out="${enc%.enc}"
  sops decrypt --input-type dotenv --output-type dotenv "$enc" > "$out.tmp"
  if [ -f "$out" ]; then chmod --reference="$out" "$out.tmp"; chown --reference="$out" "$out.tmp" 2>/dev/null || true; else chmod 640 "$out.tmp"; fi
  mv "$out.tmp" "$out"; echo "ok: $out"
done
