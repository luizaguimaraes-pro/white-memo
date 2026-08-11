-- Indexação dupla da busca.
--
-- Há uma assimetria insolúvel: o stemmer português só unifica plural/singular
-- quando recebe texto acentuado ("Resoluções" e "Resolução" -> 'resolu'), mas
-- o visitante digita sem acento e não existe como devolver o acento à consulta.
--
-- Solução: indexar as duas formas e consultar as duas.
--   • ramo 'portuguese'  -> stemming correto para quem digita com acento
--   • ramo 'pt_unaccent' -> casamento para quem digita sem acento
-- O que escapar dos dois (plural/singular digitado sem acento) é recuperado
-- pela similaridade por trigrama no título, já indexada.

DROP INDEX IF EXISTS "Item_searchVector_idx";
ALTER TABLE "Item" DROP COLUMN IF EXISTS "searchVector";

ALTER TABLE "Item"
  ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('portuguese',  coalesce("title", '')), 'A') ||
    setweight(to_tsvector('pt_unaccent', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('portuguese',  coalesce("summary", '')), 'B') ||
    setweight(to_tsvector('pt_unaccent', coalesce("summary", '')), 'B') ||
    setweight(to_tsvector('portuguese',  coalesce("description", '')), 'C') ||
    setweight(to_tsvector('pt_unaccent', coalesce("description", '')), 'C') ||
    setweight(to_tsvector('pt_unaccent', coalesce("searchText", '')), 'D')
  ) STORED;

CREATE INDEX "Item_searchVector_idx" ON "Item" USING GIN ("searchVector");
