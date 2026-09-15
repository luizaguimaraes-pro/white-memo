import { prisma } from '../../lib/db';
import { HiOutlineBuildingOffice2, HiOutlinePlus, HiOutlineCheckCircle, HiOutlineNoSymbol } from 'react-icons/hi2';

export const dynamic = 'force-dynamic';

export default async function ClientesPage() {
  let clients: Array<{
    id: string;
    name: string;
    slug: string;
    document: string | null;
    contactName: string | null;
    contactEmail: string | null;
    plan: string;
    status: string;
    createdAt: Date;
    _count: { licenses: number; instances: number };
  }> = [];

  try {
    clients = await prisma.client.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { licenses: true, instances: true },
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
          <h2 className="text-2xl font-black text-slate-100 tracking-tight">Instituições & Clientes</h2>
          <p className="text-sm text-slate-400">
            Cadastro de instituições contratantes do White Memo e seus respectivos planos.
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Nome / Instituição</th>
                <th className="px-5 py-3.5">Slug Canônico</th>
                <th className="px-5 py-3.5">Documento</th>
                <th className="px-5 py-3.5">Contato</th>
                <th className="px-5 py-3.5">Plano</th>
                <th className="px-5 py-3.5">Instâncias / Licenças</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    <HiOutlineBuildingOffice2 className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma instituição cadastrada ainda.
                  </td>
                </tr>
              ) : (
                clients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4 font-bold text-slate-100">{client.name}</td>
                    <td className="px-5 py-4 font-mono text-xs text-blue-400">{client.slug}</td>
                    <td className="px-5 py-4 text-xs text-slate-400">{client.document || '—'}</td>
                    <td className="px-5 py-4 text-xs text-slate-300">
                      <div>{client.contactName || '—'}</div>
                      <div className="text-slate-500 text-[11px]">{client.contactEmail || ''}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-950/80 text-indigo-300 border border-indigo-800/50">
                        {client.plan}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-300">
                      {client._count.instances} instâncias / {client._count.licenses} licenças
                    </td>
                    <td className="px-5 py-4">
                      {client.status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">
                          <HiOutlineCheckCircle className="size-3.5" />
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-950/60 text-rose-400 border border-rose-800/50">
                          <HiOutlineNoSymbol className="size-3.5" />
                          Bloqueado
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
