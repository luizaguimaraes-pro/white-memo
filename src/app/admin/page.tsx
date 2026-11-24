import Link from 'next/link';
import { getTenantConfig } from '@/lib/brand/tenant';
import { prisma } from '@/lib/db';
import { CAN_EDIT, requireRole, ROLE_LABEL } from '@/lib/auth';
import {
  HiArchiveBox,
  HiBookOpen,
  HiClock,
  HiPhoto,
  HiVideoCamera,
  HiDocumentText,
  HiUser,
} from 'react-icons/hi2';
import { DistribuicaoTipoChart, StatusAcervoChart, CrescimentoChart } from '@/components/admin/charts';
import ExportMenu from '@/components/dashboard/export-menu';
import type { DashboardStatsData } from '@/lib/dashboard-report';
import { PublishStatus, MediaType } from '@/generated/prisma';

export const metadata = { title: 'Visão Geral' };

const TYPE_LABEL: Record<MediaType, string> = {
  [MediaType.IMAGEM]: 'Imagem',
  [MediaType.VIDEO]: 'Vídeo',
  [MediaType.AUDIO]: 'Áudio',
  [MediaType.DOCUMENTO]: 'Documento',
  [MediaType.LIVRO]: 'Livro',
  [MediaType.MULTIMIDIA]: 'Multimídia',
};

type Props = { searchParams: Promise<{ erro?: string }> };

export default async function AdminDashboard({ searchParams }: Props) {
  const user = await requireRole(CAN_EDIT, '/admin');
  const config = await getTenantConfig();
  const { erro } = await searchParams;

  const now = new Date();
  const monthNames = ['Jan.', 'Fev.', 'Mar.', 'Abr.', 'Mai.', 'Jun.', 'Jul.', 'Ago.', 'Set.', 'Out.', 'Nov.', 'Dez.'];
  const monthRanges: { label: string; start: Date; end: Date; sortKey: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    monthRanges.push({
      label: monthNames[start.getMonth()],
      start,
      end,
      sortKey: start.getTime(),
    });
  }

  const [
    colecoes,
    grupos,
    recentes,
    byTypeData,
    byStatusData,
    totalMediaFiles,
    allItems,
  ] = await Promise.all([
    prisma.collection.count(),
    prisma.group.count(),
    prisma.item.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        type: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.item.groupBy({ by: ['type'], _count: { type: true } }),
    prisma.item.groupBy({ by: ['status'], _count: { status: true } }),
    prisma.mediaFile.count({ where: { mimeType: { startsWith: 'image/' } } }),
    prisma.item.findMany({
      select: {
        id: true,
        type: true,
        createdAt: true,
        collections: { select: { collection: { select: { id: true, title: true } } } },
        _count: { select: { files: true } },
      },
    }),
  ]);

  let total = 0, publicados = 0, emRevisao = 0, rascunhos = 0;
  byStatusData.forEach((item) => {
    total += item._count.status;
    if (item.status === PublishStatus.PUBLICADO) publicados += item._count.status;
    else if (item.status === PublishStatus.EM_REVISAO) emRevisao += item._count.status;
    else if (item.status === PublishStatus.RASCUNHO) rascunhos += item._count.status;
  });

  let docsLivros = 0, imagens = 0, videos = 0, audios = 0;
  byTypeData.forEach((item) => {
    if (item.type === MediaType.DOCUMENTO || item.type === MediaType.LIVRO) docsLivros += item._count.type;
    else if (item.type === MediaType.IMAGEM) imagens += item._count.type;
    else if (item.type === MediaType.VIDEO) videos += item._count.type;
    else if (item.type === MediaType.AUDIO) audios += item._count.type;
  });

  const totalImagensPecas = totalMediaFiles > 0 ? totalMediaFiles : imagens;
  const totalVideosAudios = videos + audios;
  const totalPecasAcervo = totalImagensPecas + totalVideosAudios + docsLivros;
  const pendentesCount = emRevisao + rascunhos;
  const publicadosPecas = Math.max(0, totalPecasAcervo - pendentesCount);

  const distribuicaoData = [
    { name: 'Documentos e Livros', value: docsLivros, fill: '#8b5cf6' },
    { name: 'Imagens', value: totalImagensPecas, fill: '#0ea5e9' },
    { name: 'Vídeos', value: totalVideosAudios, fill: '#10b981' },
  ].filter((d) => d.value > 0);

  const statusData = [
    { name: 'Em Revisão', value: emRevisao, fill: '#f59e0b' },
    { name: 'Rascunhos', value: rascunhos, fill: '#64748b' },
    { name: 'Publicado', value: publicadosPecas, fill: '#10b981' },
  ].filter((d) => d.value > 0);

  // Crescimento ponderado e Top 5 Coleções ponderadas
  const monthlyCounts = [0, 0, 0, 0, 0, 0];
  const collectionMap: Record<string, { title: string; count: number }> = {};
  let totalWeight = 0;

  allItems.forEach((item) => {
    const weight = item.type === MediaType.IMAGEM && item._count.files > 0 ? item._count.files : 1;
    totalWeight += weight;

    for (let i = 0; i < 6; i++) {
      const { start, end } = monthRanges[i];
      if (item.createdAt >= start && item.createdAt <= end) {
        monthlyCounts[i] += weight;
      }
    }

    item.collections.forEach(({ collection }) => {
      if (!collectionMap[collection.id]) {
        collectionMap[collection.id] = { title: collection.title, count: 0 };
      }
      collectionMap[collection.id].count += weight;
    });
  });

  const crescimentoData = monthRanges.map((m, idx) => ({
    name: m.label,
    value: monthlyCounts[idx],
    sortKey: m.sortKey,
  }));

  const topCollections = Object.values(collectionMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((c) => ({ title: c.title, _count: { items: c.count } }));

  const maxCollectionCount = topCollections.length > 0 ? Math.max(...topCollections.map((c) => c._count.items)) : 1;

  const adminAuthorLabel = config.institution.shortName || config.institution.name || 'Curadoria';
  const topContributors = [
    { name: adminAuthorLabel, count: totalWeight },
  ];
  const maxContributorCount = Math.max(...topContributors.map((c) => c.count), 1);

  const statsData: DashboardStatsData = {
    total: totalPecasAcervo,
    publicados: publicadosPecas,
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
    <div className="container-memo py-10 space-y-8">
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
          <h1 className="text-3xl font-bold tracking-tight text-ink">Visão Geral</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Acompanhe as métricas globais e o status do acervo em tempo real.
          </p>
        </div>
        <ExportMenu stats={statsData} />
      </div>

      {/* Linha 1: Acervo, Coleções, Em Revisão */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <Stat
          label="Acervo"
          value={totalPecasAcervo}
          href="/admin/itens"
          icon={HiArchiveBox}
          iconColor="text-[#E5171E]"
        />
        <Stat
          label="Coleções"
          value={colecoes}
          href="/admin/colecoes"
          icon={HiBookOpen}
          iconColor="text-blue-600"
        />
        <Stat
          label="Em Revisão"
          value={pendentesCount}
          href="/admin/itens?status=EM_REVISAO"
          icon={HiClock}
          iconColor="text-amber-500"
        />
      </div>

      {/* Linha 2: Audiovisual e Mídias */}
      <div className="pt-2">
        <h2 className="mb-4 text-lg font-bold text-ink">Audiovisual e Mídias</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Stat
            label="Imagens"
            value={totalImagensPecas}
            href="/admin/itens?type=IMAGEM"
            icon={HiPhoto}
            iconColor="text-emerald-500"
          />
          <Stat
            label="Vídeos"
            value={totalVideosAudios}
            href="/admin/itens?type=VIDEO"
            icon={HiVideoCamera}
            iconColor="text-purple-600"
          />
          <Stat
            label="Documentos e Livros"
            value={docsLivros}
            href="/admin/itens?type=DOCUMENTO"
            icon={HiDocumentText}
            iconColor="text-rose-500"
          />
        </div>
      </div>

      {/* Gráficos Principais (2x2) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-[#E5171E]" />
              Distribuição por Tipo
            </h2>
            <p className="text-sm text-ink-muted">Volume total quantitativo de mídias cadastradas.</p>
          </div>
          <DistribuicaoTipoChart data={distribuicaoData} />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm font-medium text-ink-muted">
            {distribuicaoData.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.fill }} />
                {d.name} <span className="font-bold text-ink">{d.value.toLocaleString('pt-BR')}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                <span className="h-5 w-1 rounded-full bg-[#E5171E]" />
                Status do Acervo
              </h2>
              <p className="text-sm text-ink-muted">Monitoramento do fluxo de publicação e pendências.</p>
            </div>
            <div className="rounded-full border border-rose-100 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
              {pendentesCount} Itens Pendentes
            </div>
          </div>
          <StatusAcervoChart data={statusData} />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm font-medium text-ink-muted">
            {statusData.map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.fill }} />
                {d.name} <span className="font-bold text-ink">{d.value.toLocaleString('pt-BR')}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-[#E5171E]" />
              Crescimento (Últimos 6 Meses)
            </h2>
          </div>
          <CrescimentoChart data={crescimentoData} />
        </div>

        <div className="min-w-0 rounded-2xl border border-line-subtle bg-raised p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <span className="h-5 w-1 rounded-full bg-[#E5171E]" />
              Top 5 Coleções (Por Volume de Itens)
            </h2>
            <p className="text-sm text-ink-muted">Coleções que concentram a maior quantidade de itens no acervo.</p>
          </div>
          <div className="mt-8 flex flex-col gap-6">
            {topCollections.map((collection, index) => {
              const percentage = maxCollectionCount > 0 ? Math.max((collection._count.items / maxCollectionCount) * 100, 2) : 0;
              return (
                <div key={index} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-sm font-semibold text-ink">
                    <span className="truncate pr-4">{collection.title}</span>
                    <span className="font-bold">{collection._count.items.toLocaleString('pt-BR')}</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-[#0ea5e9] transition-all duration-1000"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Linha Final: Top Colaboradores + Atividade Recente */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line-subtle bg-raised p-6 shadow-sm lg:col-span-1">
          <h3 className="mb-6 flex items-center gap-2 text-lg font-bold text-ink">
            <span className="rounded-lg bg-red-50 p-2 text-[#E5171E] ring-1 ring-red-100">
              <HiUser className="h-5 w-5" />
            </span>
            Top Colaboradores
          </h3>
          <div className="flex flex-col gap-4">
            {topContributors.map((contributor, index) => (
              <div key={index} className="flex flex-col gap-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium text-ink">{contributor.name}</span>
                  <span className="font-bold text-ink-muted">{contributor.count.toLocaleString('pt-BR')}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-[#E5171E]"
                    style={{ width: `${(contributor.count / maxContributorCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-2xl border border-line-subtle bg-raised shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line-subtle p-6">
            <h3 className="text-lg font-bold text-ink">Atividade Recente</h3>
            <Link href="/admin/itens" className="text-sm font-medium text-[#E5171E] hover:underline">
              Ver tudo
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line-subtle bg-surface-2/50 font-medium text-ink-muted">
                <tr>
                  <th className="px-6 py-4">Item</th>
                  <th className="px-6 py-4">Tipo</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Data</th>
                  <th className="px-6 py-4">Usuário</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {recentes.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-surface-2/40">
                    <td className="max-w-[240px] truncate px-6 py-4 font-medium text-ink">
                      <Link href={`/admin/itens/${item.id}`} className="hover:text-[#E5171E]">
                        {item.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-ink-muted">{TYPE_LABEL[item.type] ?? item.type}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.status === PublishStatus.PUBLICADO
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                            : item.status === PublishStatus.EM_REVISAO
                              ? 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20'
                              : 'bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-600/20'
                        }`}
                      >
                        {item.status === PublishStatus.PUBLICADO
                          ? 'Publicado'
                          : item.status === PublishStatus.EM_REVISAO
                            ? 'Em Revisão'
                            : 'Rascunho'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-ink-muted">
                      {item.createdAt.toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-6 py-4 text-ink-muted">{adminAuthorLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  href,
  icon: Icon,
  iconColor = 'text-ink-muted',
}: {
  label: string;
  value: number;
  href: string;
  icon: React.ElementType;
  iconColor?: string;
}) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-2xl border border-line-subtle bg-raised p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-xs font-bold tracking-wider text-ink-muted uppercase">{label}</p>
          <p className="text-4xl font-bold tracking-tight text-ink tabular-nums">
            {value.toLocaleString('pt-BR')}
          </p>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-2/60 ring-1 ring-black/5 transition-all duration-300 group-hover:scale-105 group-hover:bg-white group-hover:shadow-md">
          <Icon className={`h-7 w-7 ${iconColor}`} />
        </div>
      </div>
    </Link>
  );
}
