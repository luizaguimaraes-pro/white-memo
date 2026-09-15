import { db } from '@/lib/db';
import { HiOutlineBuildingOffice2, HiOutlineKey, HiOutlineServerStack } from 'react-icons/hi2';
import { Card, Badge } from '@/components/ui/card';
import { DashboardClientActions } from '@/components/dashboard-client-actions';

export const dynamic = 'force-dynamic';

interface ClientRowData {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly document: string | null;
  readonly contactName: string | null;
  readonly contactEmail: string | null;
  readonly plan: string;
  readonly status: string;
  readonly createdAt: Date;
  readonly _count: { readonly licenses: number; readonly instances: number };
}

async function fetchClientsData(): Promise<ReadonlyArray<ClientRowData>> {
  try {
    return await db.client.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { licenses: true, instances: true },
        },
      },
    });
  } catch {
    return [];
  }
}

export default async function ClientesPage() {
  const clients = await fetchClientsData();

  const clientListSummary = clients.map((c) => ({ id: c.id, name: c.name, slug: c.slug }));

  return (
    <div className="space-y-8">
      {/* Header com Ação de Cadastro */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">
            <HiOutlineBuildingOffice2 className="size-4" />
            <span>Gestão Institucional & Entidades</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
            Instituições & Clientes
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Cadastro de órgãos governamentais, fundações e centros de memória contratantes.
          </p>
        </div>

        <DashboardClientActions
          clients={clientListSummary}
          showIssueLicense={false}
          showCreateClient={true}
        />
      </div>

      {/* Listagem em Card Estruturado */}
      <Card
        title="Instituições Cadastradas na Rede"
        hint="Relação completa de clientes com contatos e volumetria de licenças alocadas."
        icon={<HiOutlineBuildingOffice2 className="size-5 text-indigo-400" />}
        badge={<Badge variant="purple">{clients.length} Instituições</Badge>}
      >
        <div className="overflow-x-auto -mx-6 -mb-6">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-y border-white/[0.06]">
              <tr>
                <th className="px-6 py-3.5">Nome / Órgão</th>
                <th className="px-6 py-3.5">Slug Canônico</th>
                <th className="px-6 py-3.5">CNPJ / Documento</th>
                <th className="px-6 py-3.5">Gestor / Contato</th>
                <th className="px-6 py-3.5">Plano</th>
                <th className="px-6 py-3.5">Alocação</th>
                <th className="px-6 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    <HiOutlineBuildingOffice2 className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma instituição cadastrada ainda.
                  </td>
                </tr>
              ) : (
                clients.map((client) => (
                  <tr key={client.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-100">{client.name}</td>
                    <td className="px-6 py-4 font-mono text-xs text-blue-400">{client.slug}</td>
                    <td className="px-6 py-4 text-xs text-slate-400 font-mono">
                      {client.document || '—'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300">
                      <div className="font-medium">{client.contactName || '—'}</div>
                      <div className="text-slate-400 text-[11px] font-mono">
                        {client.contactEmail || ''}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="purple">{client.plan}</Badge>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1">
                          <HiOutlineServerStack className="size-3.5 text-emerald-400" />
                          {client._count.instances}
                        </span>
                        <span className="flex items-center gap-1">
                          <HiOutlineKey className="size-3.5 text-amber-400" />
                          {client._count.licenses}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {client.status === 'ACTIVE' ? (
                        <Badge variant="success">Ativo</Badge>
                      ) : (
                        <Badge variant="danger">Bloqueado</Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
