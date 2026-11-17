import { NextResponse } from 'next/server';
import { PublishStatus } from '@/generated/prisma';
import { getCurrentUser, can, CAN_EDIT } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { logger } from '@/lib/logger';

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }
  if (!can(user, CAN_EDIT)) {
    return NextResponse.json({ error: 'Permissão insuficiente' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || 'day'; // day, week, month, all

  try {
    let gteDate: Date | undefined;
    if (period !== 'all') {
      gteDate = new Date();
      gteDate.setHours(0, 0, 0, 0);

      if (period === 'week') {
        gteDate.setDate(gteDate.getDate() - 7);
      } else if (period === 'month') {
        gteDate.setDate(gteDate.getDate() - 30);
      }
    }

    const itemWhere = gteDate ? { createdAt: { gte: gteDate } } : {};
    const collectionWhere = gteDate ? { createdAt: { gte: gteDate } } : {};
    const groupWhere = gteDate ? { createdAt: { gte: gteDate } } : {};

    const [items, collections, groups, auditLogs] = await Promise.all([
      prisma.item.findMany({
        where: itemWhere,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          type: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.collection.findMany({
        where: collectionWhere,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.group.findMany({
        where: groupWhere,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          createdAt: true,
        },
      }),
      prisma.auditLog.findMany({
        where: {
          action: { in: ['ITEM_CRIADO', 'COLECAO_CRIADA', 'GRUPO_CRIADO'] },
        },
        select: {
          entityId: true,
          user: { select: { name: true } },
        },
      }),
    ]);

    const authorMap = new Map<string, string>();
    auditLogs.forEach((log) => {
      if (log.user?.name) {
        authorMap.set(log.entityId, log.user.name);
      }
    });

    const formattedItems = items.map((item) => ({
      id: item.id,
      title: item.title,
      type: `Acervo (${item.type})`,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
      createdBy: { name: authorMap.get(item.id) || 'Sistema' },
    }));

    const formattedCollections = collections.map((col) => ({
      id: col.id,
      title: col.title,
      type: 'Coleção',
      status: col.status,
      createdAt: col.createdAt.toISOString(),
      createdBy: { name: authorMap.get(col.id) || 'Sistema' },
    }));

    const formattedGroups = groups.map((g) => ({
      id: g.id,
      title: g.name,
      type: 'Grupo',
      status: PublishStatus.PUBLICADO,
      createdAt: g.createdAt.toISOString(),
      createdBy: { name: authorMap.get(g.id) || 'Sistema' },
    }));

    const allRecords = [...formattedItems, ...formattedCollections, ...formattedGroups].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return NextResponse.json({ items: allRecords });
  } catch (error) {
    logger.error({ error, context: 'exportActivity' }, 'Erro na exportação da visão geral');
    return NextResponse.json({ error: 'Erro interno ao exportar' }, { status: 500 });
  }
}
