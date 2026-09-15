import { prisma } from '../../lib/db';
import { HiOutlineKey, HiOutlineShieldCheck, HiOutlineDocumentText } from 'react-icons/hi2';

export const dynamic = 'force-dynamic';

export default async function LicencasPage() {
  let licenses: Array<{
    id: string;
    licenseKey: string;
    token: string;
    plan: string;
    status: string;
    validFrom: Date;
    validUntil: Date;
    gracePeriodDays: number;
    maxItems: number;
    maxStorageGb: number;
    maxUsers: number;
    client: { name: string; slug: string };
    _count: { instances: number };
  }> = [];

  try {
    licenses = await prisma.license.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { name: true, slug: true } },
        _count: { select: { instances: true } },
      },
    });
  } catch {
    // Database fallback
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight">Licenças Criptográficas Ed25519</h2>
          <p className="text-sm text-slate-400">
            Controle de chaves contratuais, cotas de armazenamento, features autorizadas e tokens assinados.
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Chave da Licença</th>
                <th className="px-5 py-3.5">Cliente</th>
                <th className="px-5 py-3.5">Plano</th>
                <th className="px-5 py-3.5">Cotas (Itens / Storage)</th>
                <th className="px-5 py-3.5">Vigência</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {licenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    <HiOutlineKey className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma licença emitida até o momento.
                  </td>
                </tr>
              ) : (
                licenses.map((lic) => {
                  const isExpired = new Date(lic.validUntil).getTime() < Date.now();

                  return (
                    <tr key={lic.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-mono font-bold text-sm text-amber-400">{lic.licenseKey}</div>
                        <div className="text-[11px] text-slate-500 truncate max-w-xs font-mono">
                          Token: {lic.token.slice(0, 20)}...{lic.token.slice(-10)}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-100">{lic.client.name}</td>
                      <td className="px-5 py-4">
                        <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-950/60 text-amber-300 border border-amber-800/50">
                          {lic.plan}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        <div>{lic.maxItems.toLocaleString('pt-BR')} itens máx.</div>
                        <div className="text-slate-400">{lic.maxStorageGb} GB storage</div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        <div>Até {new Date(lic.validUntil).toLocaleDateString('pt-BR')}</div>
                        <div className="text-slate-500 text-[11px]">Tolerância: {lic.gracePeriodDays} dias</div>
                      </td>
                      <td className="px-5 py-4">
                        {lic.status === 'REVOKED' ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950/80 text-rose-400 border border-rose-800/60">
                            REVOGADA
                          </span>
                        ) : isExpired ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/80 text-amber-400 border border-amber-800/60">
                            EXPIRADA
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                            ATIVA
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
