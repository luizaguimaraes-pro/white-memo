#!/bin/bash
# Fleet Management Zero-Touch Provisioning para White Memo
set -euo pipefail

# Configuração de Trap para erros
cleanup() {
    local exit_code=$?
    echo -e "\n❌ [ERRO] O script falhou no meio da execução (Exit Code: $exit_code). Abortando..."
    exit $exit_code
}
trap cleanup ERR

echo "🚀 Iniciando provisionamento Zero-Touch do White Memo..."

# Parâmetros
CLIENT_ID=""
TOKEN=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --client-id)
      CLIENT_ID="$2"
      shift 2
      ;;
    --token)
      TOKEN="$2"
      shift 2
      ;;
    *)
      echo "❌ Argumento desconhecido: $1"
      exit 1
      ;;
  esac
done

if [[ -z "$CLIENT_ID" || -z "$TOKEN" ]]; then
  echo "❌ Uso: $0 --client-id <id> --token <token>"
  exit 1
fi

# Validação do SO (Debian/Ubuntu)
if [ ! -f /etc/os-release ]; then
  echo "❌ Não foi possível determinar o sistema operacional."
  exit 1
fi

. /etc/os-release
if [[ "$ID" != "ubuntu" && "$ID" != "debian" ]]; then
  echo "❌ Sistema não suportado. Apenas Debian/Ubuntu são suportados."
  exit 1
fi

echo "✅ Sistema Operacional Suportado: $PRETTY_NAME"

# Instalar dependências e Docker silenciosamente
echo "📦 Verificando dependências essenciais (curl, jq, docker)..."
sudo apt-get update -qq
sudo apt-get install -y -qq curl jq

if ! command -v docker &> /dev/null; then
  echo "🐳 Instalando Docker..."
  curl -fsSL https://get.docker.com -o get-docker.sh
  sudo sh get-docker.sh > /dev/null 2>&1
  rm get-docker.sh
fi

# Criar pasta do cliente
TARGET_DIR="/opt/whitememo/$CLIENT_ID"
echo "📂 Preparando diretório $TARGET_DIR..."
sudo mkdir -p "$TARGET_DIR"

# Baixar configuração do Control Plane
echo "🔐 Autenticando e baixando configuração do Control Plane..."
PAYLOAD=$(curl -sS -f -X GET \
  -H "Authorization: Bearer $TOKEN" \
  "http://localhost:3000/api/provisioning?client_id=$CLIENT_ID" || true)

if [[ -z "$PAYLOAD" ]]; then
  echo "❌ Falha ao contatar o Control Plane ou payload vazio."
  exit 1
fi

# Gerar arquivo .env de forma segura convertendo JSON
ENV_FILE="$TARGET_DIR/.env"
echo "$PAYLOAD" | jq -r 'to_entries | map("\(.key)=\"\(.value|tostring)\"") | .[]' | sudo tee "$ENV_FILE" > /dev/null
sudo chmod 600 "$ENV_FILE"
echo "✅ Arquivo de ambiente criado e protegido em $ENV_FILE"

# Gerar docker-compose.yml base
COMPOSE_FILE="$TARGET_DIR/docker-compose.yml"
echo "📝 Gerando $COMPOSE_FILE..."
sudo cat << 'EOF' > "$COMPOSE_FILE"
name: white-memo-${CLIENT_ID}

services:
  app:
    image: whitememo/app:latest
    container_name: wm_app_${CLIENT_ID}
    env_file: .env
    ports:
      - "3000:3000"
    depends_on:
      - db
    volumes:
      - wm_backups:/backups
    restart: unless-stopped
    entrypoint: ["/bin/bash", "/app/scripts/safe-migrate.sh"]
    command: ["npm", "run", "start"]

  db:
    image: postgres:16-alpine
    container_name: wm_db_${CLIENT_ID}
    env_file: .env
    volumes:
      - wm_postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  wm_postgres_data:
  wm_backups:
EOF

echo "✨ Provisionamento concluído com sucesso!"
echo "Para iniciar, rode: cd $TARGET_DIR && docker compose up -d"
