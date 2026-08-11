import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { can, CAN_EDIT, CAN_PUBLISH, requireRole } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { CollectionForm, type CollectionFormData } from './collection-form';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (id === 'nova') return { title: 'Nova coleção' };
  const collection = await prisma.collection.findUnique({ where: { id }, select: { title: true } });
  return { title: collection?.title ?? 'Coleção' };
}

export default async function CollectionEditorPage({ params }: Props) {
  const { id } = await params;
  const user = await requireRole(CAN_EDIT, '/admin/colecoes');

  const isNew = id === 'nova';
  const collection = isNew ? null : await prisma.collection.findUnique({ where: { id } });
  if (!isNew && !collection) notFound();

  const groups = await prisma.group.findMany({
    orderBy: { position: 'asc' },
    select: { id: true, name: true },
  });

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
      }
    : {};

  return (
    <div className="container-memo py-10">
      <nav className="mb-4 text-sm">
        <Link href="/admin/colecoes" className="text-ink-muted hover:text-link">
          ← Coleções
        </Link>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight">
        {isNew ? 'Nova coleção' : collection!.title}
      </h1>

      <CollectionForm
        collection={formData}
        groups={groups}
        canPublish={can(user, CAN_PUBLISH)}
        accept={ACCEPT_ATTRIBUTE}
        maxBytes={MAX_FILE_BYTES}
      />
    </div>
  );
}
