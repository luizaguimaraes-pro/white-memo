import { searchItems } from '@/lib/queries';
import { prisma } from '@/lib/db';

async function main() {
  const query = process.argv[2] || 'aposentadoria';
  console.log(`[Busca Teste] Executando busca profunda por: "${query}"...`);

  const result = await searchItems({ query, perPage: 5 });
  console.log(`[Busca Teste] Total de itens encontrados: ${result.total}`);

  for (const item of result.results) {
    console.log(`\n========================================`);
    console.log(`Título: ${item.title}`);
    console.log(`Slug: ${item.slug}`);
    console.log(`Rank: ${item.rank}`);
    console.log(`Ocorrências em páginas (${item.pageMatches?.length ?? 0}):`);
    if (item.pageMatches && item.pageMatches.length > 0) {
      for (const match of item.pageMatches) {
        console.log(`   * [Pág. ${match.pageNumber}]: "${match.snippet}"`);
      }
    } else {
      console.log(`   (Encontrado no título/descrição do item)`);
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
