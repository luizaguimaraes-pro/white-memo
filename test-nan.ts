import 'dotenv/config';
import { searchItems } from './src/lib/queries';
import { prisma } from './src/lib/db';

async function main() {
  try {
    const result = await searchItems({ query: 'teste', page: Number('a'), perPage: 24 });
    console.log(result);
  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
