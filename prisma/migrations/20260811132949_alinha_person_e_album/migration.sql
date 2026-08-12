-- Alinha Person/PersonAlbumImage ao schema.
--
-- ATENÇÃO — dois comandos foram removidos da geração automática:
--
--   DROP INDEX "Item_searchVector_idx";
--   ALTER TABLE "Item" ALTER COLUMN "searchVector" DROP DEFAULT;
--
-- `searchVector` é coluna GERADA pelo Postgres (ver `busca_fulltext`) e está
-- declarada como Unsupported só para o Prisma não acusar drift. O diff não
-- entende isso e propõe derrubar o índice GIN — que é justamente o que faz a
-- busca do acervo usar índice em vez de varrer a tabela. Se o Prisma propuser
-- de novo numa próxima migration, remova outra vez: não é correção, é regressão.

-- DropForeignKey
ALTER TABLE "CollectionOnItem" DROP CONSTRAINT "CollectionOnItem_collectionId_fkey";

-- DropForeignKey
ALTER TABLE "CollectionOnItem" DROP CONSTRAINT "CollectionOnItem_itemId_fkey";

-- DropForeignKey
ALTER TABLE "Item" DROP CONSTRAINT "Item_eventId_fkey";

-- DropForeignKey
ALTER TABLE "PersonOnItem" DROP CONSTRAINT "PersonOnItem_itemId_fkey";

-- DropForeignKey
ALTER TABLE "PersonOnItem" DROP CONSTRAINT "PersonOnItem_personId_fkey";

-- AlterTable
ALTER TABLE "Person" ADD COLUMN     "biography" TEXT,
ADD COLUMN     "birthDate" TIMESTAMP(3),
ADD COLUMN     "coverUrl" TEXT,
ADD COLUMN     "deathDate" TIMESTAMP(3),
ADD COLUMN     "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "role" TEXT,
ADD COLUMN     "status" "PublishStatus" NOT NULL DEFAULT 'RASCUNHO',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "PersonAlbumImage" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonAlbumImage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PersonAlbumImage_personId_idx" ON "PersonAlbumImage"("personId");

-- AddForeignKey
ALTER TABLE "Item" ADD CONSTRAINT "Item_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CollectionOnItem" ADD CONSTRAINT "CollectionOnItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CollectionOnItem" ADD CONSTRAINT "CollectionOnItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonAlbumImage" ADD CONSTRAINT "PersonAlbumImage_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonOnItem" ADD CONSTRAINT "PersonOnItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonOnItem" ADD CONSTRAINT "PersonOnItem_personId_fkey" FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;
