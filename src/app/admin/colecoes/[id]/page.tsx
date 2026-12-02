import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublishStatus } from '@/generated/prisma';
import { prisma } from '@/lib/db';
import { can, CAN_EDIT, CAN_PUBLISH, requireRole } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { getItemCoverUrl, getYoutubeThumbnail } from '@/lib/acervo';
import { CollectionForm, type CollectionFormData } from './collection-form';
import type { CollectionReorderItem } from '@/components/admin/collection-items-reorder';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { newLabel } from '@/lib/brand/vocabulary';

import { StatusBadge } from '@/components/admin/ui';
import { HiArrowTopRightOnSquare } from 'react-icons/hi2';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { id } = await params;
  if (id === 'nova') return { title: newLabel(vocabulary.collection) };
  const collection = await prisma.collection.findUnique({ where: { id }, select: { title: true } });
  return { title: collection?.title ?? vocabulary.collection.one };
}

export default async function CollectionEditorPage({ params }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { id } = await params;
  const user = await requireRole(CAN_EDIT, '/admin/colecoes');

  const isNew = id === 'nova';
  const collection = isNew
    ? null
    : await prisma.collection.findUnique({
        where: { id },
        include: {
          people: { select: { personId: true } },
          _count: { select: { items: true } },
        },
      });
  if (!isNew && !collection) notFound();

  const itemCount = collection?._count.items ?? 0;

  const [groups, people, itemLinks] = await Promise.all([
    prisma.group.findMany({
      orderBy: { position: 'asc' },
      select: { id: true, name: true },
    }),
    // Todas, inclusive as não publicadas: a coleção costuma ser catalogada
    // antes do verbete da pessoa estar pronto para o público.
    prisma.person.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, role: true, coverUrl: true },
    }),
    isNew
      ? Promise.resolve([])
      : prisma.collectionOnItem.findMany({
          where: {
            collectionId: id,
            item: { status: { not: PublishStatus.RASCUNHO } },
          },
          orderBy: [{ position: 'asc' }, { item: { dateStart: 'desc' } }, { item: { createdAt: 'asc' } }, { itemId: 'asc' }],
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

  const collectionItems: CollectionReorderItem[] = itemLinks.map(({ item }) => ({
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

  const formData: CollectionFormData = collection
    ? {
        id: collection.id,
        slug: collection.slug,
        title: collection.title,
        description: collection.description,
        eyebrow: collection.eyebrow,
        groupId: collection.groupId,
        featured: collection.featured,
        position: collection.position,
        referenceDate: collection.referenceDate
          ? collection.referenceDate.toISOString().slice(0, 10)
          : null,
        status: collection.status,
        coverUrl: collection.coverUrl,
        kind: collection.kind,
        personIds: collection.people.map((link) => link.personId),
      }
    : {};

  return (
    <div className="container-memo py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-3">
        <nav className="text-xs font-semibold text-ink-muted">
          <Link
            href="/admin/colecoes"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-ink-muted hover:text-action hover:bg-surface-2 transition-all border border-transparent hover:border-line-subtle"
          >
            <span>←</span>
            <span>{vocabulary.collection.many}</span>
          </Link>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-ink break-words">
                {isNew ? newLabel(vocabulary.collection) : collection!.title}
              </h1>
              {!isNew && collection && (
                <StatusBadge status={collection.status} />
              )}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
              {isNew
                ? `Cadastre uma nova ${vocabulary.collection.one.toLowerCase()}, organize seu conteúdo temático e configure seus metadados institucionais.`
                : `Identificador: /c/${collection!.slug} • ${itemCount} ${itemCount === 1 ? 'item catalogado' : 'itens catalogados'}`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {!isNew && collection && (
              <Link
                href={`/c/${collection.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink hover:text-action hover:bg-surface-2 transition-all shadow-2xs"
                title="Abrir página pública no portal"
              >
                <span>Ver no Portal</span>
                <HiArrowTopRightOnSquare size={13} />
              </Link>
            )}
          </div>
        </div>
      </div>

      <CollectionForm
        key={collection ? `${collection.id}:${collection.updatedAt.toISOString()}` : 'nova'}
        collection={formData}
        groups={groups}
        people={people}
        collectionItems={collectionItems}
        canPublish={can(user, CAN_PUBLISH)}
        accept={ACCEPT_ATTRIBUTE}
        maxBytes={MAX_FILE_BYTES}
      />
    </div>
  );
}
