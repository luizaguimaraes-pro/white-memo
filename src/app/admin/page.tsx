import Link from 'next/link';
import { getTenantConfig } from '@/lib/brand/tenant';
import { prisma } from '@/lib/db';
import { getCurrentUser, ROLE_LABEL } from '@/lib/auth';
import { StatusBadge } from '@/components/admin/ui';
import {
  HiArchiveBox,
  HiCheckCircle,
  HiPencilSquare,
  HiBookOpen,
  HiUserGroup,
  HiArrowRight,
  HiPhoto,
  HiChatBubbleLeftEllipsis,
  HiMagnifyingGlass,
} from 'react-icons/hi2';
import { DistribuicaoTipoChart, StatusAcervoChart, CrescimentoChart } from '@/components/admin/charts';
import ExportMenu from '@/components/dashboard/export-menu';
import type { DashboardStatsData } from '@/lib/dashboard-report';
import { isImageMedia, getMediaThumbBadge } from '@/lib/acervo';
import { parseMediaFraming } from '@/lib/media/framing';

import { PublishStatus, ContributionStatus, MediaType } from '@/generated/prisma';

export const metadata = { title: 'Visão geral' };

type Props = { searchParams: Promise<{ erro?: string }> };

export default async function AdminDashboard({ searchParams }: Props) {
  const config = await getTenantConfig();
  const { erro } = await searchParams;
  const user = await getCurrentUser();

  const [
    total, publicados, emRevisao, rascunhos, colecoes, grupos, recentes,
    byTypeData, byStatusData, topCollections, last6MonthsItems,
    contribuicoesPendentes, topSearches
  ] = await Promise.all([
    prisma.item.count(),
    prisma.item.count({ where: { status: PublishStatus.PUBLICADO } }),
    prisma.item.count({ where: { status: PublishStatus.EM_REVISAO } }),
    prisma.item.count({ where: { status: PublishStatus.RASCUNHO } }),
    prisma.collection.count(),
    prisma.group.count(),
    prisma.item.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 8,
      include: {
        collections: { take: 1, orderBy: { position: 'asc' }, include: { collection: { select: { title: true } } } },
        files: { take: 1, orderBy: { position: 'asc' }, select: { url: true, thumbnailUrl: true, mimeType: true } },
      },
    }),
    prisma.item.groupBy({ by: ['type'], _count: { type: true } }),
    prisma.item.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.collection.findMany({
      orderBy: { items: { _count: 'desc' } },
      take: 5,
      select: { title: true, _count: { select: { items: true } } }
    }),
    prisma.item.findMany({
      where: { createdAt: { gte: new Date(new Date().setMonth(new Date().getMonth() - 5, 1)) } }, // Last 6 months including current
      select: { createdAt: true }
    }),
    prisma.contribution.count({ where: { status: ContributionStatus.PENDENTE } }),
    prisma.searchLog.groupBy({
      by: ['term'],
      where: { createdAt: { gte: new Date(new Date().setMonth(new Date().getMonth() - 1)) } },
      _count: { term: true },
      orderBy: { _count: { term: 'desc' } },
      take: 5,
    })
  ]);

  // Formatar dados para Distribuição por Tipo
  let docsLivros = 0, imagens = 0, videos = 0, audios = 0;
  byTypeData.forEach(item => {
    if (item.type === MediaType.DOCUMENTO || item.type === MediaType.LIVRO) docsLivros += item._count.type;
    else if (item.type === MediaType.IMAGEM) imagens += item._count.type;
    else if (item.type === MediaType.VIDEO) videos += item._count.type;
    else if (item.type === MediaType.AUDIO) audios += item._count.type;
  });
  const distribuicaoData = [
    { name: 'Documentos e Livros', value: docsLivros, fill: '#9333ea' },
    { name: 'Imagens', value: imagens, fill: '#0ea5e9' },
    { name: 'Vídeos e Áudios', value: videos + audios, fill: '#10b981' }
  ].filter(d => d.value > 0);

  // Formatar dados para Status do Acervo
  let revisao = 0, incompletos = 0, publicado = 0;
  byStatusData.forEach(item => {
    if (item.status === PublishStatus.EM_REVISAO) revisao += item._count.status;
    else if (item.status === PublishStatus.RASCUNHO) incompletos += item._count.status;
    else if (item.status === PublishStatus.PUBLICADO) publicado += item._count.status;
  });
  const statusData = [
    { name: 'Em Revisão', value: revisao, fill: '#f59e0b' },
    { name: 'Incompletos', value: incompletos, fill: '#64748b' },
    { name: 'Publicado', value: publicado, fill: '#10b981' }
  ].filter(d => d.value > 0);

  // Formatar dados para Crescimento (Últimos 6 meses)
  const monthNames = ['Jan.', 'Fev.', 'Mar.', 'Abr.', 'Mai.', 'Jun.', 'Jul.', 'Ago.', 'Set.', 'Out.', 'Nov.', 'Dez.'];
  const crescimentoData: { name: string; value: number; sortKey: number }[] = [];
  const currentDate = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
    crescimentoData.push({ name: monthNames[d.getMonth()], value: 0, sortKey: d.getTime() });
  }
  
  last6MonthsItems.forEach(item => {
    const month = monthNames[item.createdAt.getMonth()];
    const entry = crescimentoData.find(d => d.name === month);
    if (entry) entry.value += 1;
  });

  const maxCollectionCount = topCollections.length > 0 ? Math.max(...topCollections.map(c => c._count.items)) : 1;

  const statsData: DashboardStatsData = {
    total,
    publicados,
    emRevisao,
    rascunhos,
    colecoes,
    grupos,
    institutionName: config.institution.name,
    brandColor: config.brand.primary,
    distribuicaoData,
    statusData,
    crescimentoData,
    topCollections,
    recentes: recentes.map((r) => ({
      id: r.id,
      title: r.title,
      type: r.type,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  return (
    <div className="container-memo py-10">
      {erro === 'permissao' && (
        <p
          role="alert"
          className="mb-6 rounded-sm border border-warning-ink/20 bg-warning px-4 py-3 text-sm font-medium text-warning-ink"
        >
          Seu papel ({user && ROLE_LABEL[user.role]}) não tem permissão para essa área.
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Visão geral</h1>
          <p className="mt-1 text-sm text-ink-muted">{config.institution.name}</p>
        </div>
        <ExportMenu stats={statsData} />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Itens no acervo" value={total} href="/admin/itens" icon={HiArchiveBox} />
        <Stat label="Publicados" value={publicados} href="/admin/itens?status=PUBLICADO" icon={HiCheckCircle} />
        <Stat
          label="Contribuições (Pendentes)"
          value={contribuicoesPendentes}
          href="/admin/contribuicoes"
          highlight={contribuicoesPendentes > 0}
          icon={HiChatBubbleLeftEllipsis}
        />
        <Stat label="Incompletos" value={rascunhos} href="/admin/itens?status=RASCUNHO" icon={HiPencilSquare} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Stat label="Coleções" value={colecoes} href="/admin/colecoes" icon={HiBookOpen} />
        <Stat label="Grupos" value={grupos} href="/admin/grupos" icon={HiUserGroup} />
      </div>

      {/* CHARTS GRID */}
      {/*
        `min-w-0` nos cartões: item de grade não encolhe abaixo do conteúdo por
        padrão, e o gráfico do Recharts reporta uma largura que estica a célula
        e transborda a página no telefone.
      */}
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-card border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-action"></span>
              Distribuição por Tipo
            </h2>
            <p className="text-sm text-ink-muted">Volume total quantitativo de mídias cadastradas.</p>
          </div>
          <DistribuicaoTipoChart data={distribuicaoData} />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm font-medium text-ink-muted">
            {distribuicaoData.map(d => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.fill }}></span>
                {d.name} <span className="font-bold text-ink">{d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-card border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                <span className="h-5 w-1 rounded-full bg-action"></span>
                Status do Acervo
              </h2>
              <p className="text-sm text-ink-muted">Monitoramento do fluxo de publicação e pendências.</p>
            </div>
            <div className="rounded-full bg-warning-ink/10 px-3 py-1 text-xs font-bold text-warning-ink">
              {incompletos} Itens Pendentes
            </div>
          </div>
          <StatusAcervoChart data={statusData} />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm font-medium text-ink-muted">
            {statusData.map(d => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.fill }}></span>
                {d.name} <span className="font-bold text-ink">{d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-card border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-action"></span>
              Crescimento (Últimos 6 Meses)
            </h2>
          </div>
          <CrescimentoChart data={crescimentoData} />
        </div>

        <div className="min-w-0 rounded-card border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-action"></span>
              Top 5 Coleções (Por Volume de Itens)
            </h2>
            <p className="text-sm text-ink-muted">Coleções que concentram a maior quantidade de itens no acervo.</p>
          </div>
          <div className="mt-8 flex flex-col gap-6">
            {topCollections.map((collection, index) => {
              const percentage = maxCollectionCount > 0 ? (collection._count.items / maxCollectionCount) * 100 : 0;
              return (
                <div key={index} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm font-bold text-ink">
                    <span className="truncate pr-4">{collection.title}</span>
                    <span>{collection._count.items}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                    <div 
                      className="h-full rounded-full bg-[#0ea5e9] transition-all duration-1000" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {topCollections.length === 0 && (
              <p className="text-sm text-ink-muted text-center py-4">Nenhuma coleção cadastrada.</p>
            )}
          </div>
        </div>
        <div className="min-w-0 rounded-card border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-action"></span>
              Termos Mais Pesquisados (Último Mês)
            </h2>
            <p className="text-sm text-ink-muted">Principais interesses do público no acervo recentemente.</p>
          </div>
          <div className="mt-8 flex flex-col gap-6">
            {topSearches.map((search, index) => {
              const maxSearchCount = topSearches.length > 0 ? topSearches[0]._count.term : 1;
              const percentage = maxSearchCount > 0 ? (search._count.term / maxSearchCount) * 100 : 0;
              return (
                <div key={index} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm font-bold text-ink">
                    <span className="truncate pr-4 capitalize">{search.term}</span>
                    <span>{search._count.term} {search._count.term === 1 ? 'busca' : 'buscas'}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                    <div 
                      className="h-full rounded-full bg-[#f59e0b] transition-all duration-1000" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {topSearches.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-ink-muted">
                <HiMagnifyingGlass size={32} className="mb-3 opacity-20" />
                <p className="text-sm">Nenhuma busca registrada no período.</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Alterados recentemente</h2>
          <Link href="/admin/itens/novo" className="text-sm font-semibold text-link hover:underline">
            + Novo item
          </Link>
        </div>

        {recentes.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-raised p-10 text-center text-sm text-ink-muted">
            Nenhum item cadastrado ainda.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
            {recentes.map((item) => {
              const cover = item.files[0];
              const isImage = cover ? isImageMedia(cover.mimeType, cover.url) : false;
              const coverUrl = cover?.thumbnailUrl || (isImage ? cover.url : null);
              const { cleanUrl, style: framingStyle } = parseMediaFraming(coverUrl);

              return (
                <Link
                  key={item.id}
                  href={`/admin/itens/${item.id}`}
                  className="group flex min-w-0 flex-col gap-3 rounded-card border border-line-subtle bg-raised p-4 transition-all hover:border-line hover:shadow-md sm:flex-row sm:items-center"
                >
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-sunken">
                    {coverUrl ? (
                      /*
                        Miniatura de 64px vinda de `public/uploads` ou S3/MinIO. O
                        otimizador do next/image não ajuda num quadrado
                        desses e o painel é interno, sem métrica de LCP a
                        defender.
                      */
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cleanUrl || coverUrl}
                        alt=""
                        style={framingStyle}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : cover ? (
                      <div className="flex h-full w-full items-center justify-center bg-surface-2">
                        <span
                          className="text-[11px] font-bold uppercase tracking-wider text-ink-muted"
                          title="Arquivo sem miniatura"
                        >
                          {getMediaThumbBadge(cover.mimeType, cover.url)}
                        </span>
                      </div>
                    ) : (
                      <HiPhoto size={20} className="text-line-strong" />
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-center">
                    <div className="mb-1 flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      <time
                        className="text-[11px] text-ink-muted"
                        dateTime={item.updatedAt.toISOString()}
                      >
                        {item.updatedAt.toLocaleDateString('pt-BR')}
                      </time>
                    </div>
                    <h3 className="truncate font-semibold text-ink group-hover:text-action">
                      {item.title}
                    </h3>
                    <p className="truncate text-xs text-ink-muted">
                      {item.collections[0]?.collection.title ?? 'Sem coleção'}
                    </p>
                  </div>

                  <HiArrowRight
                    size={18}
                    className="hidden text-ink-muted opacity-0 transition-all group-hover:translate-x-1 group-hover:text-action group-hover:opacity-100 sm:block"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  href,
  highlight,
  icon: Icon,
}: {
  label: string;
  value: number;
  href: string;
  highlight?: boolean;
  icon: React.ElementType;
}) {
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-card border bg-raised p-5 transition-all hover:border-line hover:shadow-lg hover:-translate-y-0.5 ${
        highlight ? 'border-warning-ink/30' : 'border-line-subtle'
      }`}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold tracking-widest text-ink-muted uppercase">{label}</p>
        <div
          className={`rounded-full p-2 transition-colors ${
            highlight
              ? 'bg-warning-ink/10 text-warning-ink'
              : 'bg-surface-2 text-ink-muted group-hover:bg-action/10 group-hover:text-action'
          }`}
        >
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums">{value}</p>
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-action opacity-0 transition-opacity group-hover:opacity-100" />
    </Link>
  );
}
