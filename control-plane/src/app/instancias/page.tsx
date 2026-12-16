import { db } from '@/lib/db';
import { env } from '@/env';
import { HiOutlineServerStack, HiOutlineSignal, HiOutlineCircleStack, HiOutlineClock } from 'react-icons/hi2';
import { Card, Badge } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

interface InstanceRowData {
  readonly id: string;
  readonly hostname: string | null;
  readonly ipAddress: string | null;
  readonly appVersion: string;
  readonly lastHeartbeatAt: Date | null;
  readonly status: string;
  readonly client: { readonly name: string; readonly slug: string };
  readonly license: { readonly plan: string; readonly status: string; readonly licenseKey: string };
  readonly telemetrySnapshots: ReadonlyArray<{
    readonly itemCount: number;
    readonly storageBytes: bigint;
    readonly dbHealthy: boolean;
    readonly storageHealthy: boolean;
    readonly systemUptimeSeconds: number;
  }>;
}

async function fetchInstancesData(): Promise<ReadonlyArray<InstanceRowData>> {
  try {
    return await db.instance.findMany({
      orderBy: { lastHeartbeatAt: 'desc' },
      include: {
        client: { select: { name: true, slug: true } },
        license: { select: { plan: true, status: true, licenseKey: true } },
        telemetrySnapshots: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  } catch {
    return [];
  }
}

function currentTimeMs(): number {
  return Date.now();
}

export default async function InstanciasPage() {
  const instances = await fetchInstancesData();
  const nowMs = currentTimeMs();

  const heartbeatWindowMs = env.HEARTBEAT_WINDOW_MINUTES * 60 * 1000;
  const onlineCount = instances.filter(
    (i) =>
      i.lastHeartbeatAt &&
      nowMs - new Date(i.lastHeartbeatAt).getTime() < heartbeatWindowMs
  ).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-widest mb-1">
            <HiOutlineServerStack className="size-4" />
            <span>Infraestrutura Distribuída & Telemetria</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
            Instâncias & Nós Ativos
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Monitoramento de saúde, carga e volumetria de dados dos nós White Memo em produção.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="success">
            <span className="size-2 rounded-full bg-emerald-400 animate-pulse mr-1" />
            {onlineCount} de {instances.length} Instâncias Online
          </Badge>
        </div>
      </div>

      {/* Tabela de Instâncias */}
      <Card
        title="Nós Registrados na Rede"
        hint="Estado em tempo real da infraestrutura e snapshots de métricas de telemetria."
        icon={<HiOutlineServerStack className="size-5 text-emerald-400" />}
        badge={<Badge variant="default">{instances.length} Instâncias Totais</Badge>}
      >
        <div className="overflow-x-auto -mx-6 -mb-6">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-y border-white/[0.06]">
              <tr>
                <th className="px-6 py-3.5">Instituição / Nó</th>
                <th className="px-6 py-3.5">Domínio & IP</th>
                <th className="px-6 py-3.5">Versão do Software</th>
                <th className="px-6 py-3.5">Volumetria de Dados</th>
                <th className="px-6 py-3.5">Saúde dos Serviços</th>
                <th className="px-6 py-3.5">Último Heartbeat</th>
                <th className="px-6 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {instances.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    <HiOutlineServerStack className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma instância comunicou dados ainda.
                  </td>
                </tr>
              ) : (
                instances.map((inst) => {
                  const isOnline =
                    inst.lastHeartbeatAt &&
                    nowMs - new Date(inst.lastHeartbeatAt).getTime() < 15 * 60 * 1000;
                  const latestTelemetry = inst.telemetrySnapshots[0];
                  const storageGb = latestTelemetry
                    ? (Number(latestTelemetry.storageBytes) / (1024 * 1024 * 1024)).toFixed(2)
                    : '0.00';

                  return (
                    <tr key={inst.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-100">{inst.client.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{inst.client.slug}</div>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-blue-400">
                        <div>{inst.hostname || 'Ambiente Local'}</div>
                        <div className="text-slate-500 text-[11px]">{inst.ipAddress || '—'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-slate-200 bg-slate-800/80 px-2 py-1 rounded border border-white/[0.06]">
                          {inst.appVersion}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        <div>{latestTelemetry?.itemCount.toLocaleString('pt-BR') || 0} itens</div>
                        <div className="text-slate-400 text-[11px]">{storageGb} GB Armazenados</div>
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`size-2 rounded-full ${
                              latestTelemetry?.dbHealthy ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                            title="Banco de Dados"
                          />
                          <span className="text-slate-400 text-[11px]">PostgreSQL</span>
                          <span
                            className={`size-2 rounded-full ${
                              latestTelemetry?.storageHealthy ? 'bg-emerald-400' : 'bg-rose-400'
                            }`}
                            title="Storage S3"
                          />
                          <span className="text-slate-400 text-[11px]">Storage</span>
                        </div>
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
