import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { can, CAN_PUBLISH, requireRole, CAN_EDIT } from '@/lib/auth';
import { ACCEPT_ATTRIBUTE, MAX_FILE_BYTES } from '@/lib/uploads';
import { ItemForm, type ItemFormData, type ExistingFile } from './item-form';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { itemsOfArchive } from '@/lib/brand/vocabulary';
import {
  inferPeriodGranularity,
  DATE_PERIOD_TYPE,
  type DatePeriodType,
} from '@/lib/acervo';
import { DatePrecision } from '@/generated/prisma';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ recusados?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (id === 'novo') return { title: 'Novo item' };
  const item = await prisma.item.findUnique({ where: { id }, select: { title: true } });
  return { title: item?.title ?? 'Item' };
}

export default async function ItemEditorPage({ params, searchParams }: Props) {
  const vocabulary = await getTenantVocabulary();
  const { id } = await params;
  const { recusados } = await searchParams;
  const user = await requireRole(CAN_EDIT, '/admin/itens');

  const isNew = id === 'novo';
  const item = isNew
    ? null
    : await prisma.item.findUnique({
        where: { id },
        include: {
          files: { orderBy: { position: 'asc' } },
          collections: { orderBy: { position: 'asc' } },
          people: { include: { person: true } },
          event: true,
        },
      });

  if (!isNew && !item) notFound();

  const collections = await prisma.collection.findMany({
    orderBy: [{ group: { position: 'asc' } }, { position: 'asc' }],
    select: { id: true, title: true, group: { select: { name: true } } },
  });

  let periodType: DatePeriodType | null = null;
  let dayStart: string | null = null;
  let dayEnd: string | null = null;
  let monthStart: string | null = null;
  let monthEnd: string | null = null;

  if (item?.datePrecision === DatePrecision.PERIODO && item.dateStart) {
    periodType = inferPeriodGranularity(item.dateStart, item.dateEnd);
    if (periodType === DATE_PERIOD_TYPE.DIA) {
      dayStart = item.dateStart.toISOString().slice(0, 10);
      dayEnd = item.dateEnd ? item.dateEnd.toISOString().slice(0, 10) : null;
    } else if (periodType === DATE_PERIOD_TYPE.MES) {
      monthStart = item.dateStart.toISOString().slice(0, 7);
      monthEnd = item.dateEnd ? item.dateEnd.toISOString().slice(0, 7) : null;
    }
  }

  const formData: ItemFormData = item
    ? {
        id: item.id,
        slug: item.slug,
        title: item.title,
        description: item.description,
        type: item.type,
        status: item.status,
        embedUrl: item.embedUrl,
        capaUrl: item.files.find((f) => f.fileName === 'cover-external')?.url ?? null,
        // Cada precisão tem seu próprio formato de campo no formulário.
        date: {
          precision: item.datePrecision,
          periodType,
          day: item.dateStart ? item.dateStart.toISOString().slice(0, 10) : null,
          month: item.dateStart ? item.dateStart.toISOString().slice(0, 7) : null,
          year: item.dateStart ? String(item.dateStart.getUTCFullYear()) : null,
          yearEnd: item.dateEnd ? String(item.dateEnd.getUTCFullYear()) : null,
          monthStart,
          monthEnd,
          dayStart,
          dayEnd,
        },
        collectionIds: item.collections.map((link) => link.collectionId),
        people: item.peopleText ?? item.people.map((link) => link.person.name).join(', '),
        event: item.event?.name ?? null,
        locationState: item.locationState,
        locationCity: item.locationCity,
        rights: item.rights,
      }
    : {
        date: {
          precision: null,
          periodType: DATE_PERIOD_TYPE.ANO,
          day: null,
          month: null,
          year: null,
          yearEnd: null,
          monthStart: null,
          monthEnd: null,
          dayStart: null,
          dayEnd: null,
        },
        collectionIds: [],
      };

  const files: ExistingFile[] =
    item?.files.map((file) => ({
      id: file.id,
      url: file.url,
      thumbnailUrl: file.thumbnailUrl,
      fileName: file.fileName,
      originalName: file.originalName,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      checksum: file.checksum,
      caption: file.caption,
    })) ?? [];

  return (
    <div className="container-memo py-10">
      <nav className="mb-4 text-sm">
        <Link href="/admin/itens" className="text-ink-muted hover:text-link">
          ← {itemsOfArchive(vocabulary)}
        </Link>
      </nav>

      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{isNew ? 'Novo item' : item!.title}</h1>
        {!isNew && (
          <p className="text-sm text-ink-muted">
            Atualizado em {item!.updatedAt.toLocaleDateString('pt-BR')}
          </p>
        )}
      </div>

      {recusados && (
        <p
          role="alert"
          className="mt-6 rounded-sm border border-warning-ink/20 bg-warning px-4 py-3 text-sm font-medium text-warning-ink"
        >
          O item foi salvo, mas estes arquivos não foram aceitos: {recusados}
        </p>
      )}

      <div className="mt-8">
        <ItemForm
          item={formData}
          files={files}
          collections={collections.map((collection) => ({
            id: collection.id,
            title: collection.title,
            groupName: collection.group?.name ?? null,
          }))}
          canPublish={can(user, CAN_PUBLISH)}
          accept={ACCEPT_ATTRIBUTE}
          maxBytes={MAX_FILE_BYTES}
        />
      </div>
    </div>
  );
}
