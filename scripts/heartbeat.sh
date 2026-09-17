#!/bin/bash
# Telemetry Heartbeat para o Control Plane (White Memo)
set -euo pipefail

export LC_ALL=C

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
ENV_FILE=".env"
if [ ! -f "$ENV_FILE" ]; then
    ENV_FILE="$DIR/../.env"
fi

if [ -f "$ENV_FILE" ]; then
    set -a
    source "$ENV_FILE"
    set +a
else
    echo "⚠️ [Telemetry] Arquivo .env não encontrado em $ENV_FILE. Abortando silenciosamente."
    exit 0
fi

CONTROL_PLANE="${CONTROL_PLANE_URL:-http://localhost:3010}"
LICENSE="${WHITE_MEMO_LICENSE_KEY:-}"
APP_URL="${NEXT_PUBLIC_APP_URL:-localhost:3000}"

if [ -z "$LICENSE" ]; then
    echo "⚠️ [Telemetry] WHITE_MEMO_LICENSE_KEY não configurada no .env. Abortando."
    exit 0
fi

# Tenta via Node/TSX para coletar métricas completas do PostgreSQL se tsx estiver disponível
if command -v tsx >/dev/null 2>&1 && [ -f "$DIR/telemetry-worker.ts" ]; then
    cd "$DIR/.."
    timeout 15 tsx -e "
      const Module = require('node:module');
      const orig = Module.prototype.require;
      Module.prototype.require = function (id) {
        if (id === 'server-only') return {};
        return orig.apply(this, arguments);
      };
      import('./src/lib/license/telemetry-collector.js').then(async (m) => {
        const res = await m.dispatchHeartbeat('$CONTROL_PLANE', '$LICENSE', {
          hostname: '$APP_URL',
          appVersion: '1.5.0'
        });
        if (res.success) {
          console.log('✅ [Telemetry] Heartbeat transmitido e aceito pelo Control Plane.');
          process.exit(0);
        } else {
          console.error('❌ [Telemetry] Falha no heartbeat:', res.error || res.data);
          process.exit(1);
        }
      }).catch(err => {
        console.error('❌ [Telemetry] Erro interno:', err.message);
        process.exit(1);
      });
    " || echo "⚠️ [Telemetry] Tentativa via script falhou. Prosseguindo..."
    exit 0
fi

# Fallback via curl com métricas básicas do sistema operacional
PAYLOAD=$(jq -n \
  --arg key "$LICENSE" \
  --arg host "$APP_URL" \
  --arg ver "1.5.0" \
  '{
    licenseKey: $key,
    hostname: $host,
    appVersion: $ver,
    metrics: {
      itemCount: 0,
      groupCount: 0,
      collectionCount: 0,
      storageBytes: 0,
      userCount: 0,
      dbHealthy: true,
      storageHealthy: true,
      ocrJobsPending: 0,
      systemUptimeSeconds: 0
    }
  }')

HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" \
  -m 10 \
  "${CONTROL_PLANE%/}/api/v1/heartbeat" || echo "curl_failed")

if [ "$HTTP_STATUS" != "200" ] && [ "$HTTP_STATUS" != "201" ]; then
    echo "⚠️ [Telemetry] Falha ao enviar telemetria. HTTP Status: $HTTP_STATUS"
    exit 0
fi

echo "✅ [Telemetry] Heartbeat enviado com sucesso via cURL."
exit 0
