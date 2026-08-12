import 'dotenv/config';
import { searchItems } from './src/lib/queries';
import { prisma } from './src/lib/db';
import { MediaType } from './src/generated/prisma';

async function main() {
  try {
    const term = 'a'; // one char
    console.log('Testing single char:', term);
    await searchItems({ query: term, type: MediaType.DOCUMENTO });
    
    const term2 = "O'brien";
    console.log('Testing quotes:', term2);
    await searchItems({ query: term2, type: MediaType.DOCUMENTO });

    const term3 = "123";
    console.log('Testing numbers:', term3);
    await searchItems({ query: term3, type: MediaType.DOCUMENTO });
    
    console.log('All passed!');
  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
