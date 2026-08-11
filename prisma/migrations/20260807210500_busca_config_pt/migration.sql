-- Corrige a ordem de normalização da busca.
--
-- Antes: unaccent() era aplicado ANTES do to_tsvector, o que quebra o stemmer
-- português — ele depende das formas acentuadas para reduzir plural/singular.
-- "Resoluções" virava 'resoluco' e "Resolução" virava 'resoluca', então buscar
-- no singular não encontrava o plural.
--
-- Agora: configuração própria que encadeia unaccent como dicionário e só então
-- aplica o stemmer. A normalização acontece no lugar certo do pipeline.

CREATE TEXT SEARCH CONFIGURATION pt_unaccent (COPY = portuguese);

ALTER TEXT SEARCH CONFIGURATION pt_unaccent
  ALTER MAPPING FOR hword, hword_part, word
  WITH unaccent, portuguese_stem;

DROP INDEX IF EXISTS "Item_searchVector_idx";
ALTER TABLE "Item" DROP COLUMN IF EXISTS "searchVector";

ALTER TABLE "Item"
  ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('pt_unaccent', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('pt_unaccent', coalesce("summary", '')), 'B') ||
    setweight(to_tsvector('pt_unaccent', coalesce("description", '')), 'C') ||
    setweight(to_tsvector('pt_unaccent', coalesce("searchText", '')), 'D')
  ) STORED;

CREATE INDEX "Item_searchVector_idx" ON "Item" USING GIN ("searchVector");
