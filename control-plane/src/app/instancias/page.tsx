import { prisma } from '../../lib/db';
import { HiOutlineServerStack, HiOutlineSignal, HiOutlineCpuChip } from 'react-icons/hi2';

export const dynamic = 'force-dynamic';

export default async function InstanciasPage() {
  let instances: Array<{
    id: string;
    hostname: string | null;
    ipAddress: string | null;
    appVersion: string;
    lastHeartbeatAt: Date | null;
    status: string;
    createdAt: Date;
    client: { name: string; slug: string };
    license: { plan: string; licenseKey: string };
    telemetrySnapshots: Array<{
      itemCount: number;
      storageBytes: bigint;
      dbHealthy: boolean;
      storageHealthy: boolean;
      systemUptimeSeconds: number;
    }>;
  }> = [];

  try {
    instances = await prisma.instance.findMany({
      orderBy: { lastHeartbeatAt: 'desc' },
      include: {
        client: { select: { name: true, slug: true } },
        license: { select: { plan: true, licenseKey: true } },
        telemetrySnapshots: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  } catch {
    // Database fallback
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight">Instâncias do White Memo</h2>
          <p className="text-sm text-slate-400">
            Saúde dos servidores, volume de acervo local, versões implantadas e heartbeat em tempo real.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {instances.length === 0 ? (
          <div className="col-span-full rounded-xl bg-slate-900/80 border border-slate-800 p-12 text-center text-slate-500">
            <HiOutlineServerStack className="size-10 mx-auto text-slate-600 mb-2" />
            Nenhuma instância se comunicou via telemetria até o momento.
          </div>
        ) : (
          instances.map((inst) => {
            const isOnline =
              inst.lastHeartbeatAt &&
              Date.now() - new Date(inst.lastHeartbeatAt).getTime() < 15 * 60 * 1000;
            const snapshot = inst.telemetrySnapshots[0];
            const storageMb = snapshot ? (Number(snapshot.storageBytes) / (1024 * 1024)).toFixed(1) : '0';

            return (
              <div
                key={inst.id}
                className="rounded-xl bg-slate-900/90 border border-slate-800 p-5 space-y-4 hover:border-slate-700 transition-colors shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-100">{inst.client.name}</h3>
                    <p className="font-mono text-xs text-blue-400 mt-0.5">{inst.hostname || 'Sem hostname fixo'}</p>
                  </div>
                  {isOnline ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                      <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      ONLINE
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400">
                      OFFLINE
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs py-3 border-y border-slate-800/60">
                  <div>
                    <span className="text-slate-500 block">Versão:</span>
                    <span className="font-mono font-medium text-slate-200">v{inst.appVersion}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Itens no Acervo:</span>
                    <span className="font-bold text-slate-200">{snapshot?.itemCount || 0}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Storage Local:</span>
                    <span className="font-medium text-slate-200">{storageMb} MB</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">IP Registrado:</span>
                    <span className="font-mono text-slate-400">{inst.ipAddress || '—'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Licença: <strong className="text-slate-400">{inst.license.plan}</strong></span>
                  <span>
                    {inst.lastHeartbeatAt
                      ? `Sinal: ${new Date(inst.lastHeartbeatAt).toLocaleTimeString('pt-BR')}`
                      : 'Sem sinal'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
