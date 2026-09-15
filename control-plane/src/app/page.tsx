import { prisma } from '../lib/db';
import Link from 'next/link';
import {
  HiOutlineBuildingOffice2,
  HiOutlineKey,
  HiOutlineServerStack,
  HiOutlineCircleStack,
  HiOutlineDocumentDuplicate,
  HiOutlineSignal,
} from 'react-icons/hi2';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  let clientCount = 0;
  let licenseCount = 0;
  let instanceCount = 0;
  let onlineInstances = 0;
  let totalItems = 0;
  let totalStorageBytes = BigInt(0);
  let recentInstances: Array<{
    id: string;
    hostname: string | null;
    appVersion: string;
    lastHeartbeatAt: Date | null;
    status: string;
    client: { name: string; slug: string };
    license: { plan: string; status: string; licenseKey: string };
  }> = [];

  try {
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);

    const [clients, licenses, instances, online, aggregates, latest] = await Promise.all([
      prisma.client.count(),
      prisma.license.count({ where: { status: 'ACTIVE' } }),
      prisma.instance.count(),
      prisma.instance.count({ where: { lastHeartbeatAt: { gte: fifteenMinutesAgo } } }),
      prisma.telemetrySnapshot.aggregate({
        _sum: {
          itemCount: true,
          storageBytes: true,
        },
      }),
      prisma.instance.findMany({
        take: 10,
        orderBy: { lastHeartbeatAt: 'desc' },
        include: {
          client: { select: { name: true, slug: true } },
          license: { select: { plan: true, status: true, licenseKey: true } },
        },
      }),
    ]);

    clientCount = clients;
    licenseCount = licenses;
    instanceCount = instances;
    onlineInstances = online;
    totalItems = aggregates._sum.itemCount || 0;
    totalStorageBytes = aggregates._sum.storageBytes || BigInt(0);
    recentInstances = latest;
  } catch {
    // Database fallback em caso de primeira inicialização
  }

  const totalStorageGb = (Number(totalStorageBytes) / (1024 * 1024 * 1024)).toFixed(2);

  return (
    <div className="space-y-8">
      {/* Header Executivo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight">Painel de Controle Central</h2>
          <p className="text-sm text-slate-400">
            Monitoramento de instâncias, telemetria em tempo real e licenciamento criptográfico.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/licencas"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
          >
            <HiOutlineKey className="size-4" />
            <span>Emitir Nova Licença</span>
          </Link>
        </div>
      </div>

      {/* Grid de Métricas Principais (KPIs) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Instituições</span>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <HiOutlineBuildingOffice2 className="size-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-black text-slate-100">{clientCount}</span>
            <p className="text-xs text-slate-400 mt-1">Clientes cadastrados na rede</p>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Licenças Ativas</span>
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
              <HiOutlineKey className="size-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-black text-slate-100">{licenseCount}</span>
            <p className="text-xs text-amber-400/90 mt-1">Assinadas via Ed25519</p>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Instâncias Online</span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <HiOutlineSignal className="size-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-400">{onlineInstances}</span>
            <span className="text-xs text-slate-400">/ {instanceCount} registradas</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Comunicação nos últimos 15 min</p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Storage Agregado</span>
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
              <HiOutlineCircleStack className="size-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-black text-slate-100">{totalStorageGb} GB</span>
            <p className="text-xs text-slate-400 mt-1">Total em arquivos e acervos</p>
          </div>
        </div>
      </div>

      {/* Tabela de Instâncias e Telemetria em Tempo Real */}
      <div className="rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HiOutlineServerStack className="size-5 text-blue-400" />
            <h3 className="text-base font-bold text-slate-100">Instâncias e Últimos Heartbeats</h3>
          </div>
          <span className="text-xs text-slate-400">Atualização automática a cada 15m</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Instituição</th>
                <th className="px-5 py-3.5">Domínio / Host</th>
                <th className="px-5 py-3.5">Plano</th>
                <th className="px-5 py-3.5">Versão App</th>
                <th className="px-5 py-3.5">Último Sinal</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recentInstances.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Nenhuma instância comunicou telemetria até o momento.
                  </td>
                </tr>
              ) : (
                recentInstances.map((inst) => {
                  const isOnline =
                    inst.lastHeartbeatAt &&
                    Date.now() - new Date(inst.lastHeartbeatAt).getTime() < 15 * 60 * 1000;

                  return (
                    <tr key={inst.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-5 py-4 font-semibold text-slate-100">
                        {inst.client.name}
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-300">
                        {inst.hostname || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-950/80 text-blue-300 border border-blue-800/50">
                          {inst.license.plan}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-400">
                        v{inst.appVersion}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        {inst.lastHeartbeatAt
                          ? new Date(inst.lastHeartbeatAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })
                          : 'Nunca'}
                      </td>
                      <td className="px-5 py-4">
                        {isOnline ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            ONLINE
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400">
                            <span className="size-1.5 rounded-full bg-slate-500" />
                            OFFLINE
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
