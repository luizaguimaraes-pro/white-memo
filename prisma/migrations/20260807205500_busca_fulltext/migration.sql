-- Busca full-text do acervo, sem acento e com pesos por campo.
--
-- Acervo brasileiro exige busca insensível a acento: quem procura "memoria"
-- precisa encontrar "memória". unaccent() não é IMMUTABLE por padrão, então
-- envolvemos numa função imutável para poder usá-la em coluna gerada e índice.

CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION memo_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$ SELECT public.unaccent('public.unaccent', $1) $$;

-- Pesos: título (A) domina, resumo (B), descrição (C) e o texto consolidado
-- de OCR + metadados (D) entram como reforço.
ALTER TABLE "Item"
  ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('portuguese', memo_unaccent(coalesce("title", ''))), 'A') ||
    setweight(to_tsvector('portuguese', memo_unaccent(coalesce("summary", ''))), 'B') ||
    setweight(to_tsvector('portuguese', memo_unaccent(coalesce("description", ''))), 'C') ||
    setweight(to_tsvector('portuguese', memo_unaccent(coalesce("searchText", ''))), 'D')
  ) STORED;

CREATE INDEX "Item_searchVector_idx" ON "Item" USING GIN ("searchVector");

-- Busca por prefixo/erro de digitação nos títulos ("mangabera" -> "Mangabeira").
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX "Item_title_trgm_idx" ON "Item" USING GIN (memo_unaccent("title") gin_trgm_ops);
