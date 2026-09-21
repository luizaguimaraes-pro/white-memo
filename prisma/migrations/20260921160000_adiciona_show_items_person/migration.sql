-- AlterTable Person: adiciona coluna showItems
ALTER TABLE "Person" ADD COLUMN IF NOT EXISTS "showItems" BOOLEAN NOT NULL DEFAULT true;
