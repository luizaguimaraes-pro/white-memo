-- Natureza da coleção e vínculo com personalidades.
--
-- Migration aditiva: nenhuma coluna existente muda de tipo e nenhum dado é
-- reescrito. Coleções já cadastradas assumem PADRAO pelo default, que é o
-- comportamento que elas já tinham.

CREATE TYPE "CollectionKind" AS ENUM ('PADRAO', 'PERSONALIDADE');

ALTER TABLE "Collection"
  ADD COLUMN "kind" "CollectionKind" NOT NULL DEFAULT 'PADRAO';

CREATE INDEX "Collection_kind_status_idx" ON "Collection"("kind", "status");

CREATE TABLE "CollectionOnPerson" (
  "collectionId" TEXT NOT NULL,
  "personId"     TEXT NOT NULL,
  CONSTRAINT "CollectionOnPerson_pkey" PRIMARY KEY ("collectionId", "personId")
);

CREATE INDEX "CollectionOnPerson_personId_idx" ON "CollectionOnPerson"("personId");

ALTER TABLE "CollectionOnPerson"
  ADD CONSTRAINT "CollectionOnPerson_collectionId_fkey"
  FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CollectionOnPerson"
  ADD CONSTRAINT "CollectionOnPerson_personId_fkey"
  FOREIGN KEY ("personId") REFERENCES "Person"("id") ON DELETE CASCADE ON UPDATE CASCADE;
