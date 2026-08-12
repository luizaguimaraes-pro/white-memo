import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { GroupForm, type GroupFormData } from './group-form';
import { getTenantVocabulary } from '@/lib/brand/tenant';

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
    <div className="container-memo py-10">
      <nav className="mb-4 text-sm">
        <Link href="/admin/grupos" className="text-ink-muted hover:text-link">
          ← {vocabulary.group.many}
        </Link>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight">{isNew ? 'Novo grupo' : group!.name}</h1>

      <GroupForm group={formData} accept={ACCEPT_ATTRIBUTE} maxBytes={MAX_FILE_BYTES} />
    </div>
  );
}
