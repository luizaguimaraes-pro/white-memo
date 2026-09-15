import { prisma } from '../../lib/db';
import { HiOutlineArrowPathRoundedSquare, HiOutlineShieldExclamation, HiOutlineCheckCircle } from 'react-icons/hi2';

export const dynamic = 'force-dynamic';

export default async function ReleasesPage() {
  let releases: Array<{
    id: string;
    version: string;
    channel: string;
    criticality: string;
    releaseNotes: string;
    downloadUrl: string | null;
    publishedAt: Date;
  }> = [];

  try {
    releases = await prisma.release.findMany({
      orderBy: { publishedAt: 'desc' },
    });
  } catch {
    // Database fallback
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-100 tracking-tight">Releases & Canal de Atualizações</h2>
          <p className="text-sm text-slate-400">
            Catálogo de versões do White Memo distribuídas para as instâncias dos clientes.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {releases.length === 0 ? (
          <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-12 text-center text-slate-500">
            <HiOutlineArrowPathRoundedSquare className="size-10 mx-auto text-slate-600 mb-2" />
            Nenhuma release de software cadastrada até o momento.
          </div>
        ) : (
          releases.map((rel) => (
            <div
              key={rel.id}
              className="rounded-xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 space-y-3 hover:border-slate-700 transition-colors"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xl font-black text-slate-100">v{rel.version}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-800/60">
                    Canal: {rel.channel}
                  </span>
                  {rel.criticality === 'CRITICAL_SECURITY' && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-950/80 text-rose-400 border border-rose-800/60">
                      <HiOutlineShieldExclamation className="size-3.5" />
                      Correção de Segurança
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">
                  Publicado em: {new Date(rel.publishedAt).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <div className="bg-slate-950/60 rounded-lg p-4 text-xs text-slate-300 font-mono whitespace-pre-wrap border border-slate-800/60">
                {rel.releaseNotes}
              </div>

              {rel.downloadUrl && (
                <div className="pt-2 text-xs text-slate-400">
                  Pacote / Imagem: <code className="text-blue-400">{rel.downloadUrl}</code>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
