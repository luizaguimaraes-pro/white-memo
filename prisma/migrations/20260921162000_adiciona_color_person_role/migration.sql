-- AlterTable PersonRole: adiciona coluna color para personalização das etiquetas de cargo
ALTER TABLE "PersonRole" ADD COLUMN IF NOT EXISTS "color" TEXT;
