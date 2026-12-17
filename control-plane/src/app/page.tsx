import { db } from '@/lib/db';
import { env } from '@/env';
import {
  HiOutlineBuildingOffice2,
  HiOutlineKey,
  HiOutlineServerStack,
  HiOutlineCircleStack,
  HiOutlineSignal,
  HiOutlineShieldCheck,
} from 'react-icons/hi2';
import { KpiCard, Card, Badge } from '@/components/ui/card';
import { DashboardClientActions } from '@/components/dashboard-client-actions';

export const dynamic = 'force-dynamic';

interface DashboardMetricsData {
  readonly clientCount: number;
  readonly licenseCount: number;
  readonly instanceCount: number;
  readonly onlineInstances: number;
  readonly totalItems: number;
  readonly totalStorageBytes: bigint;
  readonly clientsList: Array<{ id: string; name: string; slug: string }>;
  readonly recentInstances: Array<{
    id: string;
    hostname: string | null;
    appVersion: string;
    lastHeartbeatAt: Date | null;
    status: string;
    client: { name: string; slug: string };
    license: { plan: string; status: string; licenseKey: string };
  }>;
}

const EMPTY_DASHBOARD_DATA: DashboardMetricsData = {
  clientCount: 0,
  licenseCount: 0,
  instanceCount: 0,
  onlineInstances: 0,
  totalItems: 0,
  totalStorageBytes: BigInt(0),
  clientsList: [],
  recentInstances: [],
};

async function fetchDashboardMetrics(): Promise<DashboardMetricsData> {
  try {
    const heartbeatWindowMs = env.HEARTBEAT_WINDOW_MINUTES * 60 * 1000;
    const windowStart = new Date(Date.now() - heartbeatWindowMs);

    const [clients, licenses, instances, online, aggregates, latest, allClients] =
      await Promise.all([
        db.client.count(),
        db.license.count({ where: { status: 'ACTIVE' } }),
        db.instance.count(),
        db.instance.count({ where: { lastHeartbeatAt: { gte: windowStart } } }),
        db.telemetrySnapshot.aggregate({
          _sum: {
            itemCount: true,
            storageBytes: true,
          },
        }),
        db.instance.findMany({
          take: 10,
          orderBy: { lastHeartbeatAt: 'desc' },
          include: {
            client: { select: { name: true, slug: true } },
            license: { select: { plan: true, status: true, licenseKey: true } },
          },
        }),
        db.client.findMany({
          select: { id: true, name: true, slug: true },
          orderBy: { name: 'asc' },
        }),
      ]);

    return {
      clientCount: clients,
      licenseCount: licenses,
      instanceCount: instances,
      onlineInstances: online,
      totalItems: aggregates._sum.itemCount || 0,
      totalStorageBytes: aggregates._sum.storageBytes || BigInt(0),
      recentInstances: latest,
      clientsList: allClients,
    };
  } catch {
    return EMPTY_DASHBOARD_DATA;
  }
}

function currentTimeMs(): number {
  return Date.now();
}

export default async function DashboardPage() {
  const {
    clientCount,
    licenseCount,
    instanceCount,
    onlineInstances,
    totalItems,
    totalStorageBytes,
    clientsList,
    recentInstances,
  } = await fetchDashboardMetrics();

  const totalStorageGb = (Number(totalStorageBytes) / (1024 * 1024 * 1024)).toFixed(2);

  return (
    <div className="space-y-8">
      {/* Header Executivo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-widest mb-1">
            <HiOutlineShieldCheck className="size-4" />
            <span>Painel de Governança & Licenciamento</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
            Painel de Controle Central
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Monitoramento de instâncias remotas, telemetria em tempo real e emissão de licenças digitais.
          </p>
        </div>

        <DashboardClientActions clients={clientsList} showIssueLicense={true} />
      </div>

      {/* Grid de Métricas Principais (KPIs) com design no padrão White Memo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <KpiCard
          title="Instituições Ativas"
          value={clientCount}
          description="Órgãos e instituições integrados à rede"
          icon={<HiOutlineBuildingOffice2 className="size-5" />}
          iconColorClass="text-indigo-400"
          iconBgClass="bg-indigo-500/10 border-indigo-500/20"
        />

        <KpiCard
          title="Licenças Certificadas"
          value={licenseCount}
          description="Chaves criptográficas em plena vigência"
          icon={<HiOutlineKey className="size-5" />}
          iconColorClass="text-amber-400"
          iconBgClass="bg-amber-500/10 border-amber-500/20"
        />

        <KpiCard
          title="Nós em Operação"
          value={onlineInstances}
          subtitle={`/ ${instanceCount} nós`}
          description="Comunicação ativa nos últimos 15 min"
          icon={<HiOutlineSignal className="size-5" />}
          iconColorClass="text-emerald-400"
          iconBgClass="bg-emerald-500/10 border-emerald-500/20"
        />

        <KpiCard
          title="Storage Consolidado"
          value={`${totalStorageGb} GB`}
          description={`${totalItems.toLocaleString('pt-BR')} itens e acervos catalogados`}
          icon={<HiOutlineCircleStack className="size-5" />}
          iconColorClass="text-sky-400"
          iconBgClass="bg-sky-500/10 border-sky-500/20"
        />
      </div>

      {/* Tabela de Instâncias e Telemetria em Tempo Real */}
      <Card
        title="Instâncias & Monitoramento em Tempo Real"
        hint="Registro de comunicação periódica (heartbeat) e estado operacional de cada ambiente."
        icon={<HiOutlineServerStack className="size-5" />}
        badge={
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Sincronismo Ativo</span>
          </div>
        }
      >
        <div className="overflow-x-auto -mx-6 -mb-6">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-y border-white/[0.06]">
              <tr>
                <th className="px-6 py-3.5">Instituição / Cliente</th>
                <th className="px-6 py-3.5">Host / Domínio</th>
                <th className="px-6 py-3.5">Plano Contratado</th>
                <th className="px-6 py-3.5">Versão do Core</th>
                <th className="px-6 py-3.5">Último Sinal</th>
                <th className="px-6 py-3.5 text-right">Status do Nó</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {recentInstances.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <HiOutlineServerStack className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma instância comunicou telemetria ainda.
                  </td>
                </tr>
              ) : (
                recentInstances.map((inst) => {
                  const isOnline =
                    inst.lastHeartbeatAt &&
                    currentTimeMs() - new Date(inst.lastHeartbeatAt).getTime() < 15 * 60 * 1000;

                  return (
                    <tr key={inst.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-100">{inst.client.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{inst.client.slug}</div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-blue-400">
                        {inst.hostname || 'Ambiente Local / Dev'}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="purple">{inst.license.plan}</Badge>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-300">
                        {inst.appVersion}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400">
                        {inst.lastHeartbeatAt
                          ? new Date(inst.lastHeartbeatAt).toLocaleTimeString('pt-BR')
                          : 'Nunca'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isOnline ? (
                          <Badge variant="success">Online</Badge>
                        ) : (
                          <Badge variant="danger">Offline</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
