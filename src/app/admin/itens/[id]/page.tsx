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
  resolveDedicatedItemCoverFile,
} from '@/lib/acervo';
import { DatePrecision } from '@/generated/prisma';
import { StatusBadge } from '@/components/admin/ui';
import { HiArrowTopRightOnSquare } from 'react-icons/hi2';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ recusados?: string; salvo?: string }>;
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
  const { recusados, salvo } = await searchParams;
  const user = await requireRole(CAN_EDIT, '/admin/itens');

  const isNew = id === 'novo';
  const item = isNew
    ? null
    : await prisma.item.findUnique({
        where: { id },
        include: {
          files: { orderBy: { position: 'asc' } },
          collections: { orderBy: { position: 'asc' } },
          groups: { orderBy: { position: 'asc' } },
          people: { include: { person: true } },
          event: true,
        },
      });

  if (!isNew && !item) notFound();

  const [collections, groups] = await Promise.all([
    prisma.collection.findMany({
      orderBy: [{ group: { position: 'asc' } }, { position: 'asc' }],
      select: { id: true, title: true, group: { select: { name: true } } },
    }),
    prisma.group.findMany({
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true },
    }),
  ]);

  const isPeriod = item?.datePrecision === DatePrecision.PERIODO && item.dateStart;
  const periodType = isPeriod ? inferPeriodGranularity(item.dateStart, item.dateEnd) : null;
  const dayStart = isPeriod && periodType === DATE_PERIOD_TYPE.DIA && item.dateStart ? item.dateStart.toISOString().slice(0, 10) : null;
  const dayEnd = isPeriod && periodType === DATE_PERIOD_TYPE.DIA && item.dateEnd ? item.dateEnd.toISOString().slice(0, 10) : null;
  const monthStart = isPeriod && periodType === DATE_PERIOD_TYPE.MES && item.dateStart ? item.dateStart.toISOString().slice(0, 7) : null;
  const monthEnd = isPeriod && periodType === DATE_PERIOD_TYPE.MES && item.dateEnd ? item.dateEnd.toISOString().slice(0, 7) : null;

  const dedicatedCoverFile = resolveDedicatedItemCoverFile(item);

  const formData: ItemFormData = item
    ? {
        id: item.id,
        slug: item.slug,
        title: item.title,
        description: item.description,
        type: item.type,
        status: item.status,
        embedUrl: item.embedUrl,
        capaUrl: dedicatedCoverFile?.url ?? null,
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
        groupIds: item.groups.map((link) => link.groupId),
        people: item.peopleText ?? item.people.map((link) => link.person.name).join(', '),
        event: item.event?.name ?? null,
        locationCountry: item.locationCountry,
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
        groupIds: [],
      };

  const files: ExistingFile[] =
    item?.files
      .filter((file) => file.id !== dedicatedCoverFile?.id)
      .map((file) => ({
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
    <div className="container-memo py-8 sm:py-10">
      <div className="mb-6 flex flex-col gap-3">
        <nav className="text-xs font-semibold text-ink-muted">
          <Link
            href="/admin/itens"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-ink-muted hover:text-action hover:bg-surface-2 transition-all border border-transparent hover:border-line-subtle"
          >
            <span>←</span>
            <span>{itemsOfArchive(vocabulary)}</span>
          </Link>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-ink break-words">
                {isNew ? 'Novo Item do Acervo' : item!.title}
              </h1>
              {!isNew && item && (
                <StatusBadge status={item.status} />
              )}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed break-words">
              {isNew
                ? 'Cadastre um novo registro histórico, anexe arquivos e configure seus metadados institucionais.'
                : `Identificador: /item/${item!.slug} • Atualizado em ${item!.updatedAt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}`}
            </p>
          </div>

          {!isNew && item && (
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/item/${item.slug}`}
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

      {salvo && !recusados && (
        <div
          role="status"
          className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-2xs"
        >
          <span className="inline-block size-2 rounded-full bg-emerald-500" />
          <span>Alterações salvas com sucesso! Você permanece na tela de edição deste item.</span>
        </div>
      )}

      {recusados && (
        <p
          role="alert"
          className="mb-6 rounded-xl border border-warning-ink/20 bg-warning px-4 py-3 text-sm font-medium text-warning-ink shadow-2xs"
        >
          O item foi salvo, mas estes arquivos não foram aceitos: {recusados}
        </p>
      )}

      <div>
        <ItemForm
          key={item ? `${item.id}:${item.updatedAt.toISOString()}` : 'novo'}
          item={formData}
          files={files}
          collections={collections.map((collection) => ({
            id: collection.id,
            title: collection.title,
            groupName: collection.group?.name ?? null,
          }))}
          groups={groups}
          canPublish={can(user, CAN_PUBLISH)}
          accept={ACCEPT_ATTRIBUTE}
          maxBytes={MAX_FILE_BYTES}
        />
      </div>
    </div>
  );
}
