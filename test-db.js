/* eslint-disable @typescript-eslint/no-require-imports */
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL
});

async function run() {
  await client.connect();
  try {
    const res = await client.query(`
      SELECT
        i."id", i."slug", i."title", i."description", i."type"::text AS type,
        i."datePrecision"::text AS "datePrecision", i."dateStart", i."dateEnd",
        COALESCE(f."thumbnailUrl", f."url") AS "coverUrl",
        c."slug"  AS "collectionSlug",
        c."title" AS "collectionTitle",
        GREATEST(
          ts_rank(i."searchVector", websearch_to_tsquery('portuguese', $1)),
          ts_rank(i."searchVector", websearch_to_tsquery('pt_unaccent', $2)),
          word_similarity(memo_unaccent($3), memo_unaccent(i."title")) * 0.5
        ) AS rank
      FROM "Item" i
      LEFT JOIN LATERAL (
        SELECT "url", "thumbnailUrl" FROM "MediaFile"
        WHERE "itemId" = i."id" ORDER BY "position" ASC LIMIT 1
      ) f ON TRUE
      LEFT JOIN LATERAL (
        SELECT c2."slug", c2."title"
        FROM "CollectionOnItem" ci
        JOIN "Collection" c2 ON c2."id" = ci."collectionId"
        WHERE ci."itemId" = i."id"
        ORDER BY ci."position" ASC
        LIMIT 1
      ) c ON TRUE
      WHERE i."status" = 'PUBLICADO' AND (
      i."searchVector" @@ websearch_to_tsquery('portuguese', $4)
      OR i."searchVector" @@ websearch_to_tsquery('pt_unaccent', $5)
      OR memo_unaccent($6) <% memo_unaccent(i."title")
    )
      ORDER BY rank DESC, i."dateStart" DESC NULLS LAST
      LIMIT $7 OFFSET $8
    `, ['teste', 'teste', 'teste', 'teste', 'teste', 'teste', 24, 0]);
    console.log(res.rows);
  } catch (e) {
    console.error(e);
  } finally {
    await client.end();
  }
}

run();
