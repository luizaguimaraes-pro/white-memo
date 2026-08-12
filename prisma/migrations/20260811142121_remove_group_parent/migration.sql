-- Remove a árvore de grupos (`Group.parentId`).
--
-- A coluna existia desde a migration inicial e nunca foi lida nem escrita por
-- nenhuma tela. A hierarquia do produto é fixa em três níveis — Grupo →
-- Coleção → Item — e manter a coluna morta convidava alguém a preenchê-la
-- pelo banco, com as telas ignorando o valor em silêncio.
--
-- Conferido antes de aplicar: nenhuma linha tinha `parentId` preenchido.

-- DropForeignKey
ALTER TABLE "Group" DROP CONSTRAINT "Group_parentId_fkey";

-- DropIndex
DROP INDEX "Group_parentId_position_idx";

-- AlterTable
ALTER TABLE "Group" DROP COLUMN "parentId";

-- CreateIndex
CREATE INDEX "Group_position_idx" ON "Group"("position");

-- ATENÇÃO — duas linhas foram removidas do SQL gerado pelo Prisma:
--
--     DROP INDEX "Item_searchVector_idx";
--     ALTER TABLE "Item" ALTER COLUMN "searchVector" DROP DEFAULT;
--
-- `Item.searchVector` é coluna GERADA pelo Postgres (ver a migration
-- `busca_fulltext`), declarada como `Unsupported` no schema só para o Prisma
-- não acusar drift. O diff engine não entende isso e reinclui essas duas
-- linhas em TODA migration gerada. Aceitá-las derruba o índice GIN da busca —
-- e a falha é silenciosa: a busca continua respondendo, só que varrendo a
-- tabela inteira. Conferir isto em toda migration nova.
