import { db } from '@/lib/db';
import {
  HiOutlineArrowPathRoundedSquare,
  HiOutlineShieldExclamation,
  HiOutlineDocumentArrowDown,
} from 'react-icons/hi2';
import { Card, Badge } from '@/components/ui/card';
import { DashboardClientActions } from '@/components/dashboard-client-actions';

export const dynamic = 'force-dynamic';

interface ReleaseRowData {
  readonly id: string;
  readonly version: string;
  readonly channel: string;
  readonly criticality: string;
  readonly releaseNotes: string;
  readonly minDbVersion: string | null;
  readonly downloadUrl: string | null;
  readonly checksumSha256: string | null;
  readonly publishedAt: Date;
}

async function fetchReleasesData(): Promise<ReadonlyArray<ReleaseRowData>> {
  try {
    return await db.release.findMany({
      orderBy: { publishedAt: 'desc' },
    });
  } catch {
    return [];
  }
}

export default async function ReleasesPage() {
  const releases = await fetchReleasesData();

  const criticalityVariant = (crit: string): 'danger' | 'warning' | 'info' => {
    switch (crit) {
      case 'CRITICAL_SECURITY':
        return 'danger';
      case 'RECOMMENDED':
        return 'info';
      default:
        return 'warning';
    }
  };

  const channelVariant = (chan: string): 'success' | 'purple' | 'info' | 'default' => {
    switch (chan) {
      case 'STABLE':
        return 'success';
      case 'BETA':
        return 'purple';
      case 'LTS':
        return 'info';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-widest mb-1">
            <HiOutlineArrowPathRoundedSquare className="size-4" />
            <span>Distribuição de Versões & Patches</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
            Releases & Atualizações
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Gerenciamento de canais de distribuição de software (Stable, Beta, LTS) e correções de segurança.
          </p>
        </div>

        <DashboardClientActions
          clients={[]}
          showIssueLicense={false}
          showCreateClient={false}
          showPublishRelease={true}
        />
      </div>

      {/* Tabela de Versões */}
      <Card
        title="Histórico de Pacotes e Patches Publicados"
        hint="Controle de integridade via checksum SHA-256 e notas de versão para implantação automática."
        icon={<HiOutlineArrowPathRoundedSquare className="size-5 text-cyan-400" />}
        badge={<Badge variant="info">{releases.length} Releases Registradas</Badge>}
      >
        <div className="overflow-x-auto -mx-6 -mb-6">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase tracking-wider border-y border-white/[0.06]">
              <tr>
                <th className="px-6 py-3.5">Versão (SemVer)</th>
                <th className="px-6 py-3.5">Canal</th>
                <th className="px-6 py-3.5">Criticidade</th>
                <th className="px-6 py-3.5">Notas de Versão / Changelog</th>
                <th className="px-6 py-3.5">Checksum SHA-256</th>
                <th className="px-6 py-3.5">Data de Publicação</th>
                <th className="px-6 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {releases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    <HiOutlineArrowPathRoundedSquare className="size-10 mx-auto text-slate-600 mb-2" />
                    Nenhuma release publicada ainda.
                  </td>
                </tr>
              ) : (
                releases.map((rel) => (
                  <tr key={rel.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-sm text-cyan-300">
                      {rel.version}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={channelVariant(rel.channel)}>{rel.channel}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={criticalityVariant(rel.criticality)}>
                        {rel.criticality === 'CRITICAL_SECURITY'
                          ? 'Correção Crítica'
                          : rel.criticality === 'RECOMMENDED'
                          ? 'Recomendada'
                          : 'Baixa'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300 max-w-xs">
                      <p className="line-clamp-2 leading-relaxed whitespace-pre-line">
                        {rel.releaseNotes}
                      </p>
                    </td>
                    <td className="px-6 py-4 font-mono text-[11px] text-slate-400 max-w-[140px] truncate">
                      {rel.checksumSha256 || '—'}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(rel.publishedAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Badge variant="success">Disponível</Badge>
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
