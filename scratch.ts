import { prisma } from './src/lib/db';

async function main() {
  const byType = await prisma.item.groupBy({
    by: ['type'],
    _count: { type: true },
  });
  console.log('byType', byType);

  const byStatus = await prisma.item.groupBy({
    by: ['status'],
    _count: { status: true },
  });
  console.log('byStatus', byStatus);

  // Growth (last 6 months)
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const items = await prisma.item.findMany({
    where: { createdAt: { gte: sixMonthsAgo } },
    select: { createdAt: true }
  });
  console.log('items last 6 months', items.length);

  const topCollections = await prisma.collection.findMany({
    orderBy: { items: { _count: 'desc' } },
    take: 5,
    select: { title: true, _count: { select: { items: true } } }
  });
  console.log('topCollections', topCollections);
}
main().catch(console.error);
