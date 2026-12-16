import { db } from '@/lib/db';
import { HiOutlineKey, HiOutlineShieldCheck, HiOutlineCheckBadge } from 'react-icons/hi2';
import { Card, Badge } from '@/components/ui/card';
import { DashboardClientActions } from '@/components/dashboard-client-actions';
import { LicenseActions } from '@/components/license-actions';

export const dynamic = 'force-dynamic';

interface LicenseRowData {
  readonly id: string;
  readonly licenseKey: string;
  readonly plan: string;
  readonly status: string;
  readonly validFrom: Date;
  readonly validUntil: Date;
  readonly maxItems: number;
  readonly maxStorageGb: number;
  readonly maxUsers: number;
  readonly createdAt: Date;
  readonly client: { readonly name: string; readonly slug: string };
  readonly _count: { readonly instances: number };
}

interface ClientSummaryData {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
}

async function fetchLicensesData(): Promise<{
  readonly licenses: ReadonlyArray<LicenseRowData>;
  readonly clientsList: ReadonlyArray<ClientSummaryData>;
}> {
  try {
    const [allLicenses, allClients] = await Promise.all([
      db.license.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { name: true, slug: true } },
          _count: { select: { instances: true } },
        },
      }),
      db.client.findMany({
        select: { id: true, name: true, slug: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      licenses: allLicenses,
      clientsList: allClients,
    };
  } catch {
    return {
      licenses: [],
      clientsList: [],
    };
  }
}

function currentTimeMs(): number {
  return Date.now();
}

export default async function LicencasPage() {
  const { licenses, clientsList } = await fetchLicensesData();

  return (
    <div className="space-y-8">
      {/* Header com Ação de Emissão */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-widest mb-1">
            <HiOutlineKey className="size-4" />
            <span>Gestão Criptográfica & Conformidade</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
            Gestão de Licenças Digitais
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Emissão, verificação de integridade e controle de vigência de chaves institucionais.
          </p>
        </div>

        <DashboardClientActions
          clients={clientsList}
          showIssueLicense={true}
          showCreateClient={false}
        />
      </div>

      {/* Tabela de Licenças */}
      <Card
        title="Chaves de Licença Emitidas"
        hint="Relação de chaves assinadas digitalmente com seus respectivos limites contratuais e status de vigência."
        icon={<HiOutlineKey className="size-5 text-amber-400" />}
        badge={<Badge variant="warning">{licenses.length} Licenças Registradas</Badge>}
      >
        <div className="overflow-x-auto -mx-6 -mb-6">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-y border-white/[0.06]">
              <tr>
                <th className="px-6 py-3.5">Chave da Licença</th>
                <th className="px-6 py-3.5">Instituição / Cliente</th>
                <th className="px-6 py-3.5">Plano</th>
                <th className="px-6 py-3.5">Limites Contratuais</th>
                <th className="px-6 py-3.5">Vigência</th>
                <th className="px-6 py-3.5">Autenticidade</th>
                <th className="px-6 py-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {licenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    <HiOutlineKey className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma licença emitida ainda.
                  </td>
                </tr>
              ) : (
                licenses.map((lic) => {
                  const storageGb = lic.maxStorageGb;
                  const isExpired = new Date(lic.validUntil).getTime() < currentTimeMs();
                  const isActive = lic.status === 'ACTIVE' && !isExpired;

                  return (
                    <tr key={lic.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-bold text-amber-300">
                        {lic.licenseKey}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-100">{lic.client.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{lic.client.slug}</div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="purple">{lic.plan}</Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        <div>{lic.maxItems.toLocaleString('pt-BR')} itens máx.</div>
                        <div className="text-slate-400 text-[11px]">{storageGb} GB Storage</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        <div>Até {new Date(lic.validUntil).toLocaleDateString('pt-BR')}</div>
                        <div className="text-slate-400 text-[11px]">
                          Emitida em {new Date(lic.validFrom).toLocaleDateString('pt-BR')}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                          <HiOutlineShieldCheck className="size-4" />
                          <span className="font-medium">Certificada</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isActive ? (
                            <Badge variant="success">Ativa</Badge>
                          ) : isExpired ? (
                            <Badge variant="danger">Expirada</Badge>
                          ) : (
                            <Badge variant="default">Revogada</Badge>
                          )}

                          <LicenseActions
                            licenseId={lic.id}
                            licenseKey={lic.licenseKey}
                            isActive={isActive}
                          />
                        </div>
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
