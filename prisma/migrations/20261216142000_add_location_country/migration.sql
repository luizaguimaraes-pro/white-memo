-- AlterTable
ALTER TABLE "Item" ADD COLUMN IF NOT EXISTS "locationCountry" TEXT;

-- AlterTable
ALTER TABLE "PersonAlbumImage" ADD COLUMN IF NOT EXISTS "locationCountry" TEXT;
