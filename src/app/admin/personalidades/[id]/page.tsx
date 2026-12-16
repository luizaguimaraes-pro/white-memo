import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { can, CAN_EDIT, CAN_PUBLISH, requireRole } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { PersonForm, type PersonFormData } from './person-form';
import { getTenantVocabulary } from '@/lib/brand/tenant';

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ recusados?: string; salvo?: string; erro?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (id === 'novo') return { title: 'Nova personalidade' };
  const person = await prisma.person.findUnique({ where: { id }, select: { name: true } });
  return { title: person?.name ?? 'Personalidade' };
}

export default async function PersonEditorPage({ params, searchParams }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { id } = await params;
  const { recusados, salvo, erro } = searchParams ? await searchParams : {};
  const user = await requireRole(CAN_EDIT, '/admin/personalidades');

  const isNew = id === 'novo';
  const person = isNew 
    ? null 
    : await prisma.person.findUnique({ 
        where: { id },
        include: { 
          albumImages: { orderBy: { position: 'asc' } },
          roles: { orderBy: { position: 'asc' } },
        }
      });
  if (!isNew && !person) notFound();

  const formData: PersonFormData = person
    ? {
        id: person.id,
        slug: person.slug,
        name: person.name,
        biography: person.biography,
        role: person.role,
        roles: person.roles.map((r) => ({
          id: r.id,
          title: r.title,
          period: r.period,
          color: r.color,
        })),
        featured: person.featured,
        showCollections: person.showCollections,
        showItems: person.showItems,
        birthDate: person.birthDate
          ? person.birthDate.toISOString().slice(0, 10)
          : null,
        deathDate: person.deathDate
          ? person.deathDate.toISOString().slice(0, 10)
          : null,
        status: person.status,
        coverUrl: person.coverUrl,
        albumImages: person.albumImages.map((img) => ({
          id: img.id,
          url: img.url,
          fileName: img.fileName ?? img.url.split('/').pop() ?? 'imagem',
          originalName: img.originalName,
          mimeType: img.mimeType,
          sizeBytes: img.sizeBytes,
          checksum: img.checksum,
          caption: img.caption,
          event: img.event,
          locationCountry: img.locationCountry,
          locationState: img.locationState,
          locationCity: img.locationCity,
          dateText: img.dateText,
          peopleText: img.peopleText,
          rights: img.rights,
        })),
      }
    : {};

  return (
    <div className="container-memo py-10">
      <nav className="mb-4 text-sm">
        <Link href="/admin/personalidades" className="text-ink-muted hover:text-link">
          ← {vocabulary.person.many}
        </Link>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight">
        {isNew ? 'Nova personalidade' : person!.name}
      </h1>

      {salvo && !recusados && !erro && (
        <div
          role="status"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-2xs"
        >
          <span className="inline-block size-2 rounded-full bg-emerald-500" />
          <span>{vocabulary.person.one} salva com sucesso!</span>
        </div>
      )}

      {recusados && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-warning-ink/20 bg-warning px-4 py-3 text-sm font-medium text-warning-ink shadow-2xs"
        >
          O registro foi salvo, mas estes arquivos não foram aceitos: {recusados}
        </p>
      )}

      {erro && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-danger-ink/20 bg-danger px-4 py-3 text-sm font-medium text-danger-ink shadow-2xs"
        >
          Não foi possível salvar: {erro}
        </p>
      )}

      <PersonForm
        key={person ? `${person.id}:${person.updatedAt.toISOString()}` : 'novo'}
        person={formData}
        canPublish={can(user, CAN_PUBLISH)}
        accept={ACCEPT_ATTRIBUTE}
        maxBytes={MAX_FILE_BYTES}
      />
    </div>
  );
}
