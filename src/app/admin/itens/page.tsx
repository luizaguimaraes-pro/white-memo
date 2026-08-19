import Link from 'next/link';
import { Plus, ExternalLink, ImageIcon, Pencil } from 'lucide-react';
import { prisma } from '@/lib/db';
import { deleteItem } from '@/app/admin/actions';
import { DeleteForm, StatusBadge } from '@/components/admin/ui';
import { MediaBadge } from '@/components/acervo';
import type { PublishStatus, MediaType } from '@/generated/prisma';
import { STATUS_LABEL } from '@/lib/acervo';
import { getTenantVocabulary } from '@/lib/brand/tenant';
import { itemsOfArchive, newLabel, withArticle } from '@/lib/brand/vocabulary';
import { AdminSearch, ResultCount } from '@/components/admin/search-field';
import { AdminRow, RowThumb } from '@/components/admin/admin-row';
import { Pagination } from '@/components/acervo';

export async function generateMetadata() {
  const vocabulary = await getTenantVocabulary();
  return { title: itemsOfArchive(vocabulary) };
}

/** Itens por página. */
const PER_PAGE = 24;

const STATUSES: PublishStatus[] = ['RASCUNHO', 'EM_REVISAO', 'APROVADO', 'PUBLICADO', 'ARQUIVADO'];

type Props = {
  searchParams: Promise<{ status?: string; q?: string; pagina?: string; salvo?: string; excluido?: string }>;
};

export default async function ItemsPage({ searchParams }: Props) {
  const vocabulary = await getTenantVocabulary();
  const params = await searchParams;
  const status = STATUSES.includes(params.status as PublishStatus)
    ? (params.status as PublishStatus)
    : null;
  const term = params.q?.trim() ?? '';
  const page = Math.max(1, Number(params.pagina) || 1);

  const where = {
    ...(status ? { status } : {}),
    // `mode: insensitive` é suficiente aqui: a busca da curadoria filtra uma
    // lista de trabalho, não é a busca pública do acervo.
    ...(term ? { title: { contains: term, mode: 'insensitive' as const } } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      include: {
        collections: { take: 1, orderBy: { position: 'asc' }, include: { collection: { select: { title: true } } } },
        files: { take: 1, orderBy: { position: 'asc' }, select: { thumbnailUrl: true, url: true, mimeType: true } },
      },
    }),
    prisma.item.count({ where }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const counts = await prisma.item.groupBy({ by: ['status'], _count: { _all: true } });
  const countOf = (value: PublishStatus) =>
    counts.find((row) => row.status === value)?._count._all ?? 0;

  /**
   * Monta href preservando todos os filtros ativos.
   * Ao trocar de filtro (status, busca), volta para a página 1.
   */
  function buildHref(overrides: Record<string, string | null>) {
    const merged = { status: status ?? null, q: term || null, pagina: String(page), ...overrides };
    const sp = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value && !(key === 'pagina' && value === '1')) {
        sp.set(key, value);
      }
    }
    const qs = sp.toString();
    return `/admin/itens${qs ? `?${qs}` : ''}`;
  }

  return (
    <div className="container-memo py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight break-words text-transparent sm:text-3xl">
            {itemsOfArchive(vocabulary)}
          </h1>
          <ResultCount
            shown={total}
            limit={total + 1}
            term={term}
            singular={vocabulary.item.one.toLowerCase()}
            plural={vocabulary.item.many.toLowerCase()}
          />
        </div>
        <Link
          href="/admin/itens/novo"
          className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-lg"
        >
          <Plus size={16} />
          {newLabel(vocabulary.item)}
        </Link>
      </div>

      {params.salvo && <Toast>Item salvo.</Toast>}
      {params.excluido && <Toast>Item excluído.</Toast>}

      <AdminSearch
        placeholder="Filtrar por título…"
        defaultValue={term}
        keep={{ status: status ?? undefined }}
      />

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-card border border-line-subtle bg-raised p-1 shadow-sm">
        <Chip href={buildHref({ status: null, pagina: '1' })} active={!status}>
          Todos
        </Chip>
        {STATUSES.map((value) => (
          <Chip key={value} href={buildHref({ status: value, pagina: '1' })} active={status === value}>
            {STATUS_LABEL[value]} <span className="opacity-60">{countOf(value)}</span>
          </Chip>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          {`Nenhum${vocabulary.item.gender === 'f' ? 'a' : ''} ${vocabulary.item.one.toLowerCase()} encontrad${vocabulary.item.gender === 'f' ? 'a' : 'o'} com esse filtro.`}
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {items.map((item) => {
            const cover = item.files[0];
            const isImage = cover?.mimeType.startsWith('image/');
            return (
              <AdminRow
                key={item.id}
                href={`/admin/itens/${item.id}`}
                title={item.title}
                subtitle={
                  item.collections[0]?.collection.title ??
                  `Sem ${vocabulary.collection.one.toLowerCase()}`
                }
                badges={
                  <>
                    <StatusBadge status={item.status} />
                    <MediaBadge type={item.type as MediaType} />
                  </>
                }
                thumb={
                  <RowThumb
                    url={isImage ? (cover.thumbnailUrl ?? cover.url) : null}
                    fallback={
                      cover ? (
                        <span className="text-[10px] font-bold uppercase">
                          {cover.mimeType.split('/')[0]}
                        </span>
                      ) : (
                        <ImageIcon size={16} />
                      )
                    }
                  />
                }
                meta={item.updatedAt.toLocaleDateString('pt-BR')}
                actions={
                  <>
                    <Link
                      href={`/admin/itens/${item.id}`}
                      className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
                    >
                      <Pencil size={14} />
                      <span className="hidden lg:inline">Editar</span>
                    </Link>
                    {item.status === 'PUBLICADO' && (
                      <Link
                        href={`/item/${item.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs font-semibold text-ink-muted transition-colors hover:bg-link/10 hover:text-link"
                      >
                        <ExternalLink size={14} />
                        <span className="hidden lg:inline">Ver</span>
                      </Link>
                    )}
                    <DeleteForm
                      action={deleteItem}
                      id={item.id}
                      itemName={withArticle(vocabulary.item, item.title)}
                    />
                  </>
                }
              />
            );
          })}
        </div>
      )}

      <Pagination
        page={page}
        pages={pages}
        buildHref={(num) => buildHref({ pagina: String(num) })}
      />
    </div>
  );
}

function Chip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`relative flex items-center gap-1.5 rounded-pill px-4 py-2 text-sm font-bold transition-all ${
        active 
          ? 'bg-page text-ink shadow-sm ring-1 ring-line' 
          : 'text-ink-muted hover:bg-surface-2 hover:text-ink-2'
      }`}
    >
      {children}
    </Link>
  );
}

function Toast({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 rounded-sm border border-success-ink/20 bg-success px-4 py-2.5 text-sm font-medium text-success-ink">
      {children}
    </p>
  );
}
