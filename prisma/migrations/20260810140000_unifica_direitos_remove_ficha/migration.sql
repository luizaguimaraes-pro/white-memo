-- Simplificação do item.
--
--  • "Crédito / procedência" e "Direitos autorais" guardavam a mesma coisa na
--    prática: o curador escrevia a atribuição nos dois e um deles envelhecia.
--    Fica apenas `rights`, e o conteúdo de `credit` é preservado nele.
--
--  • A ficha catalográfica dinâmica (Dublin Core / ISAD(G)) sai. O conjunto de
--    campos do item passou a ser fixo e suficiente, e manter uma segunda
--    superfície de descrição significava dois lugares para procurar a mesma
--    informação.

-- Não perde conteúdo: onde só havia crédito, ele vira o texto de direitos.
UPDATE "Item" SET "rights" = "credit" WHERE "rights" IS NULL AND "credit" IS NOT NULL;
UPDATE "Item" SET "rights" = "rights" || ' · ' || "credit"
  WHERE "rights" IS NOT NULL AND "credit" IS NOT NULL AND "credit" <> "rights";

ALTER TABLE "Item" DROP COLUMN IF EXISTS "credit";

DROP TABLE IF EXISTS "ItemMetadata";
