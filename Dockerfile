# ==============================================================================
# ESTÁGIO 1: Dependências
# ==============================================================================
FROM node:22-alpine AS deps
# Alpine precisa do libc6-compat para algumas bindings nativas (ex: SWC do Next)
RUN apk add --no-cache libc6-compat && corepack enable && corepack prepare pnpm@12.8.1 --activate
WORKDIR /app

# Instalar dependências usando npm ci para garantir consistência via lockfile
# pnpm-lock.yaml é a fonte de verdade (o package-lock.json está desatualizado e quebra o npm ci).
# O postinstall precisa do schema do Prisma e de scripts/ e gera arquivos em public/,
# por isso o código inteiro entra antes do install.
COPY . .
RUN pnpm install --frozen-lockfile

# ==============================================================================
# ESTÁGIO 2: Builder
# ==============================================================================
FROM deps AS builder
WORKDIR /app


# Desativa a telemetria do Next.js
ENV NEXT_TELEMETRY_DISABLED=1

# Gera o client do Prisma antes do build
RUN npx prisma generate

# Executa o build da aplicação. Como next.config.ts tem output: 'standalone',
# isso gerará uma pasta com apenas os arquivos e dependências necessárias.
# Variáveis fictícias apenas no comando de build do estágio builder para satisfazer
# src/env.ts e src/lib/db.ts na coleta de metadados das rotas force-dynamic (nunca vão para o runner).
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" \
    AUTH_SECRET="build-time-placeholder-secret-never-used-at-runtime-0000" \
    npm run build

# ==============================================================================
# ESTÁGIO 3: Runner (Produção)
# ==============================================================================
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Instala o cliente do PostgreSQL (necessário estritamente para o safe-migrate.sh)
RUN apk add --no-cache postgresql-client bash

# Segurança: Princípio do Menor Privilégio
# Cria um grupo e um usuário não-root nativo do node
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Configura diretórios que precisarão de acesso de escrita
RUN mkdir -p /backups && chown nextjs:nodejs /backups

# Copia os estáticos essenciais do public
COPY --from=builder /app/public ./public

# Cria a pasta temporária do Next e ajusta as permissões
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Copia a estrutura standalone criada pelo builder, ajustando ownership
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copia a pasta prisma e scripts essenciais (para o entrypoint funcionar)
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
RUN chmod +x ./scripts/safe-migrate.sh
# O standalone do Next copia o .env do build: não levar segredos na imagem
RUN rm -f /app/.env /app/.env.*

# Troca para o usuário restrito
USER nextjs

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Executa o Wrapper de Migração Segura ANTES do boot da aplicação
ENTRYPOINT ["/bin/bash", "/app/scripts/safe-migrate.sh"]

# Inicialização do servidor standalone gerado pelo Next.js
CMD ["node", "server.js"]
