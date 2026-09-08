import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { can, CAN_EDIT, CAN_PUBLISH, requireRole } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { CollectionForm, type CollectionFormData } from './collection-form';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { itemsOfArchive, newLabel } from '@/lib/brand/vocabulary';
import { ReorderButton } from '@/components/admin/reorder-button';
import { getCollectionItemsForReorder, reorderCollectionItems } from '@/app/admin/actions';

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

  const [groups, people] = await Promise.all([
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
  ]);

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
    <div className="container-memo py-10">
      <nav className="mb-4 text-sm">
        <Link href="/admin/colecoes" className="text-ink-muted hover:text-link">
          ← {vocabulary.collection.many}
        </Link>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">
          {isNew ? newLabel(vocabulary.collection) : collection!.title}
        </h1>

        {/*
          A ordem dos itens é decisão da coleção, não do item. Antes disto ela
          só se definia pela sequência em que o curador marcava as coleções no
          formulário de cada item — o avesso de como o trabalho acontece.
        */}
        {!isNew && itemCount > 1 && (
          <ReorderButton
            label={itemsOfArchive(vocabulary).toLowerCase()}
            fetchItems={getCollectionItemsForReorder.bind(null, collection!.id)}
            onSave={reorderCollectionItems.bind(null, collection!.id)}
          />
        )}
      </div>

      <CollectionForm
        collection={formData}
        groups={groups}
        people={people}
        canPublish={can(user, CAN_PUBLISH)}
        accept={ACCEPT_ATTRIBUTE}
        maxBytes={MAX_FILE_BYTES}
      />
    </div>
  );
}
