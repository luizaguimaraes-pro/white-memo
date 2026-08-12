#!/bin/bash
# Telemetry Heartbeat para o Control Plane (White Memo)
set -euo pipefail

# Garante que floats utilizem ponto ao invés de vírgula independente da máquina
export LC_ALL=C

# Diretório base (assumido que roda a partir de /opt/whitememo/$CLIENT_ID ou similar)
# Busca o .env no mesmo diretório do script ou no diretório atual
ENV_FILE=".env"
if [ ! -f "$ENV_FILE" ]; then
    # Fallback se rodar via cron com CWD diferente
    DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
    ENV_FILE="$DIR/.env"
fi

if [ -f "$ENV_FILE" ]; then
    # Abordagem segura para exportar variáveis preservando espaços e aspas
    set -a
    source "$ENV_FILE"
    set +a
else
    echo "⚠️ [Telemetry] Arquivo .env não encontrado em $ENV_FILE. Abortando silenciosamente."
    exit 0
fi

# ==============================================================================
# Coleta de Métricas
# ==============================================================================

# 1. Uso de Disco da partição root (em porcentagem)
DISK_USAGE=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')

# 2. Uso de Memória RAM (em porcentagem)
MEM_USAGE=$(free -m | awk '/Mem:/ { printf("%3.1f", $3/$2*100) }')

# 3. Status do Container da Aplicação
# Assumimos que o container segue o padrão de nomeação wm_app_${CLIENT_ID} definido no install.sh
CONTAINER_NAME="wm_app_${CLIENT_ID:-acervo-demo}"
CONTAINER_STATUS=$(docker inspect -f '{{.State.Status}}' "$CONTAINER_NAME" 2>/dev/null || echo "not_found")

# 4. Timestamp do último backup
LAST_BACKUP=0
# O '|| true' garante que o script não quebre se a pasta estiver vazia
LATEST_FILE=$(ls -t /backups/*.sql 2>/dev/null | head -n 1 || true)
if [ -n "$LATEST_FILE" ]; then
    LAST_BACKUP=$(stat -c %Y "$LATEST_FILE" 2>/dev/null || echo 0)
fi

# ==============================================================================
# Construção Segura do Payload
# ==============================================================================

# Utilizamos o jq para garantir que strings e números escapem corretamente gerando JSON válido
PAYLOAD=$(jq -n \
  --arg disk "$DISK_USAGE" \
  --arg mem "$MEM_USAGE" \
  --arg status "$CONTAINER_STATUS" \
  --arg backup "$LAST_BACKUP" \
  '{
    disk_usage_percent: ($disk | tonumber?),
    memory_usage_percent: ($mem | tonumber?),
    container_status: $status,
    last_backup_timestamp: ($backup | tonumber?)
  }')

# ==============================================================================
# Transmissão (Fail-Fast silencioso)
# ==============================================================================

# Usamos um timeout agressivo (-m 10). Em caso de falha (api fora, sem internet),
# capturamos o erro e damos exit 0 para não jogar spam pro deamon do Cron (MTA/syslog).
HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TELEMETRY_TOKEN:-missing}" \
  -H "X-Client-ID: ${CLIENT_ID:-missing}" \
  -d "$PAYLOAD" \
  -m 10 \
  "http://localhost:3000/api/telemetry" || echo "curl_failed")

if [ "$HTTP_STATUS" != "200" ] && [ "$HTTP_STATUS" != "201" ]; then
    echo "⚠️ [Telemetry] Falha ao enviar métricas. HTTP Status: $HTTP_STATUS"
    # Exit 0 intencional para isolamento de falha (engolir o erro)
    exit 0
fi

echo "✅ [Telemetry] Heartbeat enviado com sucesso."
exit 0
