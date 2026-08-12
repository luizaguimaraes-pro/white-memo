-- Configuração dinâmica do sistema (`SystemSetting`).
--
-- Escrita à mão, e não gerada. O `migrate dev` recusou: o modelo já existia no
-- schema e a tabela já existia no banco de desenvolvimento, criada fora do
-- histórico de migrations. Nessa situação o Prisma classifica como drift e a
-- única saída que ele oferece é `migrate reset`, que apaga o acervo inteiro.
--
-- Sem esta migration a tabela existia só em desenvolvimento: `migrate deploy`
-- num banco novo criava as outras catorze tabelas e não esta — e a home
-- pública, que consulta `SystemSetting` em toda renderização, respondia 500
-- desde o primeiro acesso da instalação.
--
-- `IF NOT EXISTS` porque o banco de desenvolvimento já tem a tabela e esta
-- migration é marcada como aplicada lá (`migrate resolve --applied`). Num
-- banco novo ela cria de verdade.

-- CreateTable
CREATE TABLE IF NOT EXISTS "SystemSetting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("key")
);

-- ATENÇÃO — nada de `searchVector` aqui, e é de propósito.
--
-- `Item.searchVector` é coluna GERADA pelo Postgres (ver a migration
-- `busca_fulltext`), declarada como `Unsupported` no schema só para o Prisma
-- não acusar drift. O diff engine não entende isso e inclui, em TODA migration
-- gerada:
--
--     DROP INDEX "Item_searchVector_idx";
--     ALTER TABLE "Item" ALTER COLUMN "searchVector" DROP DEFAULT;
--
-- Aceitar essas linhas derruba o índice GIN da busca, e a falha é silenciosa:
-- a busca continua respondendo, só que varrendo a tabela inteira. Conferir
-- isto em toda migration nova.
