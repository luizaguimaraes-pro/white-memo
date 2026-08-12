-- Remove colunas de `MediaFile` que nada escrevia nem lia.
--
-- `ocrText`, `width`, `height` e `duration` foram declaradas para um
-- processamento de mídia que nunca existiu: zero escritas no código, zero
-- leituras. Coluna que só um pipeline futuro preencheria engana quem lê o
-- schema e aparece em todo `SELECT *`. Voltam junto com o pipeline.
--
-- Escrita à mão pelo mesmo motivo das anteriores — ver o aviso no fim.

-- AlterTable
ALTER TABLE "MediaFile"
  DROP COLUMN IF EXISTS "ocrText",
  DROP COLUMN IF EXISTS "width",
  DROP COLUMN IF EXISTS "height",
  DROP COLUMN IF EXISTS "duration";

-- ATENÇÃO — duas linhas foram deixadas de fora do SQL gerado pelo Prisma:
--
--     DROP INDEX "Item_searchVector_idx";
--     ALTER TABLE "Item" ALTER COLUMN "searchVector" DROP DEFAULT;
--
-- `Item.searchVector` é coluna GERADA pelo Postgres (ver a migration
-- `busca_fulltext`), declarada como `Unsupported` no schema só para o Prisma
-- não acusar drift. O diff engine reinclui essas duas linhas em TODA migration
-- gerada. Aceitá-las derruba o índice GIN da busca, e a falha é silenciosa: a
-- busca continua respondendo, só que varrendo a tabela inteira.
