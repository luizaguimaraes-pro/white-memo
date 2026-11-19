import { prisma } from '@/lib/db';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { Role } from '@/generated/prisma';
import { AuditAction } from '@/lib/constants';
import { getTenantConfig } from '@/lib/brand/tenant';
import { AuditLogViewer, type SerializedAuditEntry } from './audit-log-viewer';

export const metadata = { title: 'Histórico de Alterações' };

export default async function HistoryPage() {
  await requireRole(CAN_EDIT, '/admin/historico');
  const [config, entries] = await Promise.all([
    getTenantConfig(),
    prisma.auditLog.findMany({
      where: {
        OR: [
          // 1. Usuários que NÃO são Visitantes (CONSULTA) ou ações do sistema
          { user: { role: { not: Role.CONSULTA } } },
          { userId: null },
          // 2. Registro de criação de usuários (CADASTRO / USUARIO_CRIADO)
          { action: { in: [AuditAction.USUARIO_CRIADO, 'CADASTRO'] } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { user: { select: { name: true, email: true, role: true } } },
    }),
  ]);

  const serialized: SerializedAuditEntry[] = entries.map((entry) => ({
    id: entry.id,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId,
    before: entry.before,
    after: entry.after,
    createdAt: entry.createdAt.toISOString(),
    user: entry.user,
  }));

  return (
    <div className="container-memo py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Histórico de Alterações</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-2">
          Registro imutável de auditoria. Acompanhe todas as mutações no acervo, configurações da Home,
          alterações de usuários e definições de aparência — com histórico completo para auditoria e governança.
        </p>
      </div>

      <AuditLogViewer
        entries={serialized}
        brandColor={config.brand.primary}
        institutionName={config.institution.name}
      />
    </div>
  );
}
