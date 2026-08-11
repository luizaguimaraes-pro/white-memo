-- Remove campos redundantes do acervo.
--
-- `summary` e `description` guardavam a mesma coisa, e o resumo é que vencia:
-- era ele que aparecia nos cartões e nos resultados de busca, enquanto a
-- descrição — o campo que o curador realmente preenche — ficava só na página
-- do item. Dois campos para o mesmo conteúdo garantem que um deles envelhece.
--
-- `Item.rights` duplicava um campo que já existe na própria ficha catalográfica
-- (`dc.rights` no Dublin Core, `isad.condicoesReproducao` na NOBRADE). Direito
-- de uso é metadado de norma, não coluna do núcleo.
--
-- A coluna gerada da busca referencia `summary`, então precisa ser desfeita e
-- recriada — o Postgres não permite remover uma coluna da qual outra depende.

DROP INDEX IF EXISTS "Item_searchVector_idx";
ALTER TABLE "Item" DROP COLUMN IF EXISTS "searchVector";

-- Não perde conteúdo: onde só existia resumo, ele vira a descrição.
UPDATE "Item"       SET "description" = "summary" WHERE "description" IS NULL AND "summary" IS NOT NULL;
UPDATE "Collection" SET "description" = "summary" WHERE "description" IS NULL AND "summary" IS NOT NULL;

ALTER TABLE "Item"       DROP COLUMN IF EXISTS "summary";
ALTER TABLE "Item"       DROP COLUMN IF EXISTS "rights";
ALTER TABLE "Collection" DROP COLUMN IF EXISTS "summary";

ALTER TABLE "Item"
  ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('portuguese',  coalesce("title", '')), 'A') ||
    setweight(to_tsvector('pt_unaccent', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('portuguese',  coalesce("description", '')), 'B') ||
    setweight(to_tsvector('pt_unaccent', coalesce("description", '')), 'B') ||
    setweight(to_tsvector('pt_unaccent', coalesce("searchText", '')), 'C')
  ) STORED;

CREATE INDEX "Item_searchVector_idx" ON "Item" USING GIN ("searchVector");
