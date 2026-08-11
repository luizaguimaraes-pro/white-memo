-- Modelo de item conforme a especificação da curadoria.
--
--  • Coleções passam a ser múltiplas por item (tabela de vínculo).
--  • Novo tipo de mídia LIVRO; vídeo pode vir por link embutido.
--  • Datação ganha precisão explícita (dia, mês, ano, período) em vez de um
--    par texto-livre + data normalizada.
--  • Localização (estado obrigatoriamente opcional, cidade também).
--  • Pessoas relacionadas e evento relacionado viram entidades, para permitir
--    "ver tudo sobre esta pessoa" — a consulta mais pedida num acervo.
--  • Direitos autorais volta ao núcleo, a pedido.

-- ── Tipos ──────────────────────────────────────────────────────────────
ALTER TYPE "MediaType" ADD VALUE IF NOT EXISTS 'LIVRO';

DO $$ BEGIN
  CREATE TYPE "DatePrecision" AS ENUM ('DIA', 'MES', 'ANO', 'PERIODO');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Entidades novas ────────────────────────────────────────────────────
CREATE TABLE "Event" (
  "id"        TEXT NOT NULL PRIMARY KEY,
  "slug"      TEXT NOT NULL,
  "name"      TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

CREATE TABLE "Person" (
  "id"        TEXT NOT NULL PRIMARY KEY,
  "slug"      TEXT NOT NULL,
  "name"      TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Person_slug_key" ON "Person"("slug");

CREATE TABLE "PersonOnItem" (
  "itemId"   TEXT NOT NULL,
  "personId" TEXT NOT NULL,
  CONSTRAINT "PersonOnItem_pkey" PRIMARY KEY ("itemId", "personId"),
  CONSTRAINT "PersonOnItem_itemId_fkey"   FOREIGN KEY ("itemId")   REFERENCES "Item"("id")   ON DELETE CASCADE,
  CONSTRAINT "PersonOnItem_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE
);
CREATE INDEX "PersonOnItem_personId_idx" ON "PersonOnItem"("personId");

CREATE TABLE "CollectionOnItem" (
  "itemId"       TEXT NOT NULL,
  "collectionId" TEXT NOT NULL,
  "position"     INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "CollectionOnItem_pkey" PRIMARY KEY ("itemId", "collectionId"),
  CONSTRAINT "CollectionOnItem_itemId_fkey"       FOREIGN KEY ("itemId")       REFERENCES "Item"("id")       ON DELETE CASCADE,
  CONSTRAINT "CollectionOnItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE
);
CREATE INDEX "CollectionOnItem_collectionId_position_idx" ON "CollectionOnItem"("collectionId", "position");

-- Preserva os vínculos existentes antes de remover a coluna.
INSERT INTO "CollectionOnItem" ("itemId", "collectionId")
SELECT "id", "collectionId" FROM "Item" WHERE "collectionId" IS NOT NULL;

-- ── Colunas novas no item ──────────────────────────────────────────────
ALTER TABLE "Item"
  ADD COLUMN "embedUrl"      TEXT,
  ADD COLUMN "datePrecision" "DatePrecision",
  ADD COLUMN "dateStart"     TIMESTAMP(3),
  ADD COLUMN "dateEnd"       TIMESTAMP(3),
  ADD COLUMN "rights"        TEXT,
  ADD COLUMN "locationState" TEXT,
  ADD COLUMN "locationCity"  TEXT,
  ADD COLUMN "eventId"       TEXT;

ALTER TABLE "Item"
  ADD CONSTRAINT "Item_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL;

-- A data normalizada anterior vira o início do intervalo, com precisão de dia.
UPDATE "Item" SET "dateStart" = "dateSort", "datePrecision" = 'DIA' WHERE "dateSort" IS NOT NULL;

DROP INDEX IF EXISTS "Item_status_dateSort_idx";
DROP INDEX IF EXISTS "Item_collectionId_idx";
ALTER TABLE "Item" DROP COLUMN IF EXISTS "dateSort";
ALTER TABLE "Item" DROP COLUMN IF EXISTS "dateText";
ALTER TABLE "Item" DROP COLUMN IF EXISTS "collectionId";

CREATE INDEX "Item_status_dateStart_idx"           ON "Item"("status", "dateStart");
CREATE INDEX "Item_eventId_idx"                    ON "Item"("eventId");
CREATE INDEX "Item_locationState_locationCity_idx" ON "Item"("locationState", "locationCity");
