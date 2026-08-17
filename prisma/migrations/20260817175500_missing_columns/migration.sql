ALTER TABLE "Item" ADD COLUMN "peopleText" TEXT;
ALTER TABLE "Person" ADD COLUMN "showCollections" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "MediaFile" ADD COLUMN "originalName" TEXT, ADD COLUMN "checksum" TEXT;
ALTER TABLE "PersonAlbumImage" ADD COLUMN "originalName" TEXT, ADD COLUMN "checksum" TEXT, ADD COLUMN "fileName" TEXT, ADD COLUMN "mimeType" TEXT, ADD COLUMN "sizeBytes" INTEGER;
