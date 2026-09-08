-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "OcrStatus" AS ENUM ('NAO_APLICAVEL', 'PENDENTE', 'PROCESSANDO', 'CONCLUIDO', 'FALHA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "JobStatus" AS ENUM ('PENDENTE', 'PROCESSANDO', 'CONCLUIDO', 'FALHA');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Garante existência da tabela SearchLog (caso não tenha sido criada por migration anterior)
CREATE TABLE IF NOT EXISTS "SearchLog" (
    "id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SearchLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "SearchLog_createdAt_idx" ON "SearchLog"("createdAt");
CREATE INDEX IF NOT EXISTS "SearchLog_term_idx" ON "SearchLog"("term");

-- AlterTable MediaFile: adiciona coluna ocrStatus
ALTER TABLE "MediaFile" ADD COLUMN IF NOT EXISTS "ocrStatus" "OcrStatus" NOT NULL DEFAULT 'PENDENTE';

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MediaFile_ocrStatus_idx" ON "MediaFile"("ocrStatus");

-- CreateTable MediaPage
CREATE TABLE IF NOT EXISTS "MediaPage" (
    "id" TEXT NOT NULL,
    "mediaFileId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "extractedText" TEXT,
    "wordBoxes" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaPage_pkey" PRIMARY KEY ("id")
);

-- Adiciona searchVector gerado na MediaPage
DO $$ BEGIN
    ALTER TABLE "MediaPage"
      ADD COLUMN "searchVector" tsvector
      GENERATED ALWAYS AS (
        setweight(to_tsvector('portuguese', coalesce("extractedText", '')), 'B') ||
        setweight(to_tsvector('pt_unaccent', coalesce("extractedText", '')), 'B')
      ) STORED;
EXCEPTION
    WHEN duplicate_column THEN null;
END $$;

-- Índices MediaPage
CREATE UNIQUE INDEX IF NOT EXISTS "MediaPage_mediaFileId_pageNumber_key" ON "MediaPage"("mediaFileId", "pageNumber");
CREATE INDEX IF NOT EXISTS "MediaPage_itemId_pageNumber_idx" ON "MediaPage"("itemId", "pageNumber");
CREATE INDEX IF NOT EXISTS "MediaPage_searchVector_idx" ON "MediaPage" USING GIN ("searchVector");

-- Foreign Keys MediaPage
ALTER TABLE "MediaPage" DROP CONSTRAINT IF EXISTS "MediaPage_mediaFileId_fkey";
ALTER TABLE "MediaPage" ADD CONSTRAINT "MediaPage_mediaFileId_fkey" FOREIGN KEY ("mediaFileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MediaPage" DROP CONSTRAINT IF EXISTS "MediaPage_itemId_fkey";
ALTER TABLE "MediaPage" ADD CONSTRAINT "MediaPage_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable OcrJob
CREATE TABLE IF NOT EXISTS "OcrJob" (
    "id" TEXT NOT NULL,
    "mediaFileId" TEXT NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'PENDENTE',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "lockedAt" TIMESTAMP(3),
    "lockedBy" TEXT,
    "error" TEXT,
    "runAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OcrJob_pkey" PRIMARY KEY ("id")
);

-- Índices OcrJob
CREATE INDEX IF NOT EXISTS "OcrJob_status_runAt_idx" ON "OcrJob"("status", "runAt");
CREATE INDEX IF NOT EXISTS "OcrJob_mediaFileId_idx" ON "OcrJob"("mediaFileId");

-- Foreign Key OcrJob
ALTER TABLE "OcrJob" DROP CONSTRAINT IF EXISTS "OcrJob_mediaFileId_fkey";
ALTER TABLE "OcrJob" ADD CONSTRAINT "OcrJob_mediaFileId_fkey" FOREIGN KEY ("mediaFileId") REFERENCES "MediaFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
