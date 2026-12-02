import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { getItemCoverUrl, getYoutubeThumbnail } from '@/lib/acervo';
import { GroupForm, type GroupFormData } from './group-form';
import type { CollectionReorderItem } from '@/components/admin/collection-items-reorder';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { HiArrowTopRightOnSquare } from 'react-icons/hi2';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (id === 'novo') return { title: 'Novo grupo' };
  const group = await prisma.group.findUnique({ where: { id }, select: { name: true } });
  return { title: group?.name ?? 'Grupo' };
}

export default async function GroupEditorPage({ params }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { id } = await params;
  await requireRole(CAN_EDIT, '/admin/grupos');

  const isNew = id === 'novo';
  const group = isNew ? null : await prisma.group.findUnique({ where: { id } });
  if (!isNew && !group) notFound();

  const [rawCollections, rawItemLinks] = isNew
    ? [[], []]
    : await Promise.all([
        prisma.collection.findMany({
          where: {
            OR: [{ groupId: id }, { groupLinks: { some: { groupId: id } } }],
            status: { not: PublishStatus.RASCUNHO },
          },
          orderBy: [{ position: 'asc' }, { referenceDate: 'desc' }],
          include: {
            _count: { select: { items: true } },
            groupLinks: {
              where: { groupId: id },
              select: { position: true },
            },
            items: {
              where: { item: { status: { not: PublishStatus.RASCUNHO } } },
              orderBy: { position: 'asc' },
              take: 1,
              include: {
                item: {
                  select: {
                    embedUrl: true,
                    files: {
                      orderBy: { position: 'asc' },
                      select: { url: true, thumbnailUrl: true, mimeType: true, fileName: true },
                    },
                  },
                },
              },
            },
          },
        }),
        prisma.groupOnItem.findMany({
          where: {
            groupId: id,
            item: { status: { not: PublishStatus.RASCUNHO } },
          },
          orderBy: [{ position: 'asc' }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
          include: {
            item: {
              select: {
                id: true,
                slug: true,
                title: true,
                status: true,
                type: true,
                embedUrl: true,
                files: {
                  orderBy: { position: 'asc' },
                  select: { url: true, thumbnailUrl: true, mimeType: true, fileName: true },
                },
              },
            },
          },
        }),
      ]);

  const groupCollections: CollectionReorderItem[] = rawCollections
    .map((c) => ({
      collection: c,
      effectivePosition: c.groupLinks[0]?.position ?? c.position,
    }))
    .sort(
      (a, b) =>
        a.effectivePosition - b.effectivePosition ||
        a.collection.createdAt.getTime() - b.collection.createdAt.getTime() ||
        a.collection.id.localeCompare(b.collection.id),
    )
    .map(({ collection: c }) => {
      const firstItem = c.items[0]?.item;
      const fallbackCover = firstItem
        ? getItemCoverUrl(firstItem) ??
          (firstItem.embedUrl ? getYoutubeThumbnail(firstItem.embedUrl) : null)
        : null;
      const count = c._count.items;
      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        status: c.status,
        type: 'COLECAO',
        subtitle: `${count} ${count === 1 ? 'item' : 'itens'}`,
        coverUrl: c.coverUrl || fallbackCover || null,
      };
    });

  const groupItems: CollectionReorderItem[] = rawItemLinks.map(({ item }) => ({
    id: item.id,
    slug: item.slug,
    title: item.title,
    status: item.status,
    type: item.type,
    coverUrl:
      getItemCoverUrl(item) ??
      (item.embedUrl ? getYoutubeThumbnail(item.embedUrl) : null) ??
      null,
  }));

  const formData: GroupFormData = group
    ? {
        id: group.id,
        slug: group.slug,
        name: group.name,
        description: group.description,
        eyebrow: group.eyebrow,
        featured: group.featured,
        position: group.position,
        coverUrl: group.coverUrl,
      }
    : {};

  return (
    <div className="container-memo py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-3">
        <nav className="text-xs font-semibold text-ink-muted">
          <Link
            href="/admin/grupos"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-ink-muted hover:text-action hover:bg-surface-2 transition-all border border-transparent hover:border-line-subtle"
          >
            <span>←</span>
            <span>{vocabulary.group.many}</span>
          </Link>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-ink break-words">
              {isNew ? 'Novo grupo' : group!.name}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
              {isNew
                ? `Cadastre um novo ${vocabulary.group.one.toLowerCase()} ou fundo documental para agrupar coleções temáticas.`
                : `Identificador: /g/${group!.slug} • ${groupCollections.length} ${groupCollections.length === 1 ? 'coleção' : 'coleções'} • ${groupItems.length} ${groupItems.length === 1 ? 'item direto' : 'itens diretos'}`}
            </p>
          </div>

          {!isNew && group && (
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/g/${group.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink hover:text-action hover:bg-surface-2 transition-all shadow-2xs"
                title="Abrir página pública no portal"
              >
                <span>Ver no Portal</span>
                <HiArrowTopRightOnSquare size={13} />
              </Link>
            </div>
          )}
        </div>
      </div>

      <GroupForm
        key={group ? `${group.id}:${group.updatedAt.toISOString()}` : 'novo'}
        group={formData}
        groupCollections={groupCollections}
        groupItems={groupItems}
        accept={ACCEPT_ATTRIBUTE}
        maxBytes={MAX_FILE_BYTES}
      />
    </div>
  );
}
