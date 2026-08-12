-- Legenda por arquivo de mídia.
--
-- Aditiva e anulável: nenhum arquivo existente precisa de valor, e a galeria
-- continua funcionando sem legenda nenhuma.

-- AlterTable
ALTER TABLE "MediaFile" ADD COLUMN "caption" TEXT;

-- ATENÇÃO — duas linhas foram removidas do SQL gerado pelo Prisma:
--
--     DROP INDEX "Item_searchVector_idx";
--     ALTER TABLE "Item" ALTER COLUMN "searchVector" DROP DEFAULT;
--
-- `Item.searchVector` é coluna GERADA pelo Postgres (ver a migration
-- `busca_fulltext`), declarada como `Unsupported` no schema só para o Prisma
-- não acusar drift. O diff engine reinclui essas duas linhas em TODA migration
-- gerada. Aceitá-las derruba o índice GIN da busca, e a falha é silenciosa: a
-- busca continua respondendo, só que varrendo a tabela inteira.
