import { prisma } from '@/lib/db';

export const metadata = { title: 'Histórico' };

/* Ações registradas, com rótulo legível. */
const ACTION_LABEL: Record<string, string> = {
  LOGIN: 'Entrou no sistema',
  ITEM_CRIADO: 'Criou item',
  ITEM_ATUALIZADO: 'Alterou item',
  ITEM_EXCLUIDO: 'Excluiu item',
  COLECAO_CRIADA: 'Criou coleção',
  COLECAO_ATUALIZADA: 'Alterou coleção',
  GRUPO_CRIADO: 'Criou grupo',
  GRUPO_ATUALIZADO: 'Alterou grupo',
};

export default async function HistoryPage() {
  const entries = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    include: { user: { select: { name: true, email: true } } },
  });

  return (
    <div className="container-memo py-10">
      <h1 className="text-2xl font-bold tracking-tight">Histórico</h1>
      <p className="mt-1 max-w-2xl text-sm text-ink-muted">
        Tudo que foi alterado no acervo, por quem e quando. Em instituição de memória este registro
        costuma ser requisito contratual, não conveniência — por isso a exclusão de um item guarda o
        estado anterior em vez de simplesmente apagá-lo.
      </p>

      {entries.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line bg-raised p-12 text-center text-sm text-ink-muted">
          Nenhum registro ainda.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-line-subtle rounded-card border border-line-subtle bg-raised">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-3">
              <time
                className="w-40 shrink-0 text-xs text-ink-muted tabular-nums"
                dateTime={entry.createdAt.toISOString()}
              >
                {entry.createdAt.toLocaleString('pt-BR')}
              </time>
              <span className="text-sm font-semibold">
                {ACTION_LABEL[entry.action] ?? entry.action}
              </span>
              <span className="text-sm text-ink-muted">
                {entry.user?.name ?? 'Usuário removido'}
              </span>
              <code className="ml-auto text-xs text-ink-muted">
                {entry.entity}:{entry.entityId.slice(0, 8)}
              </code>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
