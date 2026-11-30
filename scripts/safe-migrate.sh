#!/bin/bash
# Wrapper seguro para migração de banco de dados do White Memo
set -euo pipefail

# Incidente 01/12/2026: migração no boot + rollback automático esvaziou o banco de produção.
# Agora as migrações só rodam com RUN_MIGRATIONS=1, de forma explícita no deploy:
#   docker build --target builder -t memoria-fjm-v2-migrate . &&
#   docker run --rm --network host --env-file .env memoria-fjm-v2-migrate npx prisma migrate deploy
if [ "${RUN_MIGRATIONS:-0}" != "1" ]; then
  exec "$@"
fi

# Validar existência de variáveis necessárias
if [ -z "${DATABASE_URL:-}" ]; then
  echo "❌ [ERRO] Variável DATABASE_URL não encontrada. Abortando migração."
  exit 1
fi

TIMESTAMP=$(date +%s)
BACKUP_FILE="/backups/pre_migrate_${TIMESTAMP}.sql"

# Lógica de Wait-For-It nativa: Aguarda o banco estar apto para conexões
echo "⏳ Aguardando disponibilidade do PostgreSQL..."
max_retries=30
counter=0
until pg_isready -d "$DATABASE_URL" -q; do
  counter=$((counter + 1))
  if [ $counter -ge $max_retries ]; then
    echo "❌ [ERRO CRÍTICO] Timeout aguardando o banco de dados iniciar. Abortando boot (Fail-Fast)."
    exit 1
  fi
  echo "   O banco ainda não está pronto. Tentativa $counter/$max_retries..."
  sleep 2
done
echo "✅ PostgreSQL online e aceitando conexões."

rollback() {
  local exit_code=$?
  # Limpa o trap para não entrar em loop se o psql também falhar
  trap - ERR

  echo -e "\n❌ [ERRO CRÍTICO] Migração do Prisma falhou com código $exit_code."
  
  if [ -f "$BACKUP_FILE" ]; then
    echo "🔄 Iniciando operação de Rollback utilizando o backup de segurança..."
    echo "Restaurando de: $BACKUP_FILE"
    
    # CORREÇÃO DE CONCORRÊNCIA: Derruba todas as conexões ativas no banco atual.
    # Sem isso, conexões pendentes do Prisma podem gerar lock (database is being accessed by other users)
    # impedindo que o pg_restore / psql --clean apague o banco.
    echo "⚡ Encerrando conexões pendentes no banco alvo para evitar Locks..."
    psql "$DATABASE_URL" -c "
      SELECT pg_terminate_backend(pid) 
      FROM pg_stat_activity 
      WHERE datname = current_database() AND pid <> pg_backend_pid();
    " > /dev/null || true
    
    # Restaura apagando tabelas existentes antes de recriar (-c / --clean)
    if psql "$DATABASE_URL" -f "$BACKUP_FILE" > /dev/null; then
      echo "✅ Rollback concluído com sucesso. O banco voltou ao estado original."
    else
      echo "⚠️ [ALERTA] A operação de rollback encontrou problemas. Verifique o banco manualmente."
    fi
  else
    echo "⚠️ Arquivo de backup não encontrado. Impossível realizar o rollback."
  fi

  echo "🛑 Abortando inicialização da aplicação."
  exit 1
}

# Define o trap para invocar a função rollback se qualquer comando falhar
# trap rollback ERR  # desativado: restaurar dump sobre banco em uso é decisão humana
echo "🚀 Iniciando rotina de Safe Migration..."

echo "📦 Criando backup (pg_dump) do estado atual do banco..."
mkdir -p /backups
pg_dump --clean --if-exists "$DATABASE_URL" -f "$BACKUP_FILE"
echo "✅ Backup realizado: $BACKUP_FILE"

echo "⚙️ Executando migrações (Prisma Migrate Deploy)..."
npx prisma migrate deploy

echo "✅ Migrações aplicadas com sucesso!"

# Desativar o trap pois o script terminou com sucesso, evitando rollback falso
trap - ERR

# Prosseguir para a inicialização da aplicação original (caso seja usado como entrypoint)
if [ $# -gt 0 ]; then
  echo "▶️ Iniciando a aplicação..."
  exec "$@"
fi
