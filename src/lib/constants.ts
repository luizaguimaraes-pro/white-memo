import { Role } from '@/generated/prisma';

export const ROLE_LABEL = {
  [Role.ADMIN]: 'Administrador',
  [Role.CURADOR]: 'Curador',
  [Role.REVISOR]: 'Revisor',
  [Role.COLABORADOR]: 'Colaborador',
  [Role.CONSULTA]: 'Consulta',
} as const satisfies Record<Role, string>;

export const ROLE_MAP = {
  [Role.ADMIN]: 'Administrador',
  [Role.CURADOR]: 'Aprovador',
  APPROVER: 'Aprovador',
  [Role.REVISOR]: 'Revisor',
  REVIEWER: 'Revisor',
  [Role.COLABORADOR]: 'Editor',
  EDITOR: 'Editor',
  [Role.CONSULTA]: 'Visitante',
  VISITOR: 'Visitante',
} as const satisfies Record<string, string>;

const ALIAS_TO_PRISMA: Readonly<Record<string, Role>> = {
  [Role.ADMIN]: Role.ADMIN,
  [Role.CURADOR]: Role.CURADOR,
  APPROVER: Role.CURADOR,
  [Role.REVISOR]: Role.REVISOR,
  REVIEWER: Role.REVISOR,
  [Role.COLABORADOR]: Role.COLABORADOR,
  EDITOR: Role.COLABORADOR,
  [Role.CONSULTA]: Role.CONSULTA,
  VISITOR: Role.CONSULTA,
} as const satisfies Record<string, Role>;

export function normalizeRole(roleInput: string): Role | null {
  if (!roleInput) return null;
  const upper = roleInput.toUpperCase();
  return ALIAS_TO_PRISMA[upper] ?? null;
}

/* ── Auditoria ────────────────────────────────────────────────────────── */

export const AuditAction = {
  // Autenticação & Usuários
  LOGIN: 'LOGIN',
  LOGIN_FALHOU: 'LOGIN_FALHOU',
  REGISTER: 'REGISTER',
  USUARIO_CRIADO: 'USUARIO_CRIADO',
  USUARIO_ATUALIZADO: 'USUARIO_ATUALIZADO',
  USUARIO_EXCLUIDO: 'USUARIO_EXCLUIDO',
  STATUS_USUARIO_ALTERADO: 'STATUS_USUARIO_ALTERADO',
  CONTA_BLOQUEADA: 'CONTA_BLOQUEADA',
  CONTA_DESBLOQUEADA: 'CONTA_DESBLOQUEADA',
  CONTA_CONFIRMADA: 'CONTA_CONFIRMADA',
  CONFIRMACAO_REENVIADA: 'CONFIRMACAO_REENVIADA',
  RECUPERACAO_SENHA_SOLICITADA: 'RECUPERACAO_SENHA_SOLICITADA',
  SENHA_REDEFINIDA: 'SENHA_REDEFINIDA',

  // Itens de Acervo
  ITEM_CRIADO: 'ITEM_CRIADO',
  ITEM_ATUALIZADO: 'ITEM_ATUALIZADO',
  ITEM_EXCLUIDO: 'ITEM_EXCLUIDO',

  // Coleções
  COLECAO_CRIADA: 'COLECAO_CRIADA',
  COLECAO_ATUALIZADA: 'COLECAO_ATUALIZADA',
  COLECAO_EXCLUIDA: 'COLECAO_EXCLUIDA',
  COLECAO_ITENS_REORDENADOS: 'COLECAO_ITENS_REORDENADOS',

  // Grupos
  GRUPO_CRIADO: 'GRUPO_CRIADO',
  GRUPO_ATUALIZADO: 'GRUPO_ATUALIZADO',
  GRUPO_EXCLUIDO: 'GRUPO_EXCLUIDO',
  GRUPO_COLECOES_REORDENADAS: 'GRUPO_COLECOES_REORDENADAS',
  GRUPO_ITENS_REORDENADOS: 'GRUPO_ITENS_REORDENADOS',

  // Personalidades
  PESSOA_CRIADA: 'PESSOA_CRIADA',
  PESSOA_EDITADA: 'PESSOA_EDITADA',
  PESSOA_EXCLUIDA: 'PESSOA_EXCLUIDA',

  // Páginas Personalizáveis
  PAGINA_CRIADA: 'PAGINA_CRIADA',
  PAGINA_ATUALIZADA: 'PAGINA_ATUALIZADA',
  PAGINA_REMOVIDA: 'PAGINA_REMOVIDA',
  PAGINA_PUBLICADA: 'PAGINA_PUBLICADA',

  // Configuração da Home & Sistema
  HOME_ATUALIZADA: 'HOME_ATUALIZADA',
  HOME_RESTAURADA: 'HOME_RESTAURADA',
  HOME_IMAGEM_ENVIADA: 'HOME_IMAGEM_ENVIADA',
  HOME_IMAGEM_REMOVIDA: 'HOME_IMAGEM_REMOVIDA',
  CONFIGURACAO_EMAIL_ATUALIZADA: 'CONFIGURACAO_EMAIL_ATUALIZADA',
  EMAIL_TESTE_ENVIADO: 'EMAIL_TESTE_ENVIADO',
  CONFIGURACAO_AMBIENTE_ATUALIZADA: 'CONFIGURACAO_AMBIENTE_ATUALIZADA',
  HIGIENIZACAO_STORAGE_EXECUTADA: 'HIGIENIZACAO_STORAGE_EXECUTADA',

  // Histórico & Restaurações
  RESTAURACAO_EXECUTADA: 'RESTAURACAO_EXECUTADA',
} as const;

export const EMAIL_CONFIG_KEY = 'email_config';
export const ENVIRONMENT_CONFIG_KEY = 'environment_config';

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AuditEntity = {
  User: 'User',
  Item: 'Item',
  Collection: 'Collection',
  Group: 'Group',
  Person: 'Person',
  Page: 'Page',
  SystemSetting: 'SystemSetting',
  AuditLog: 'AuditLog',
  Storage: 'Storage',
} as const;

export type AuditEntity = (typeof AuditEntity)[keyof typeof AuditEntity];

/**
 * Slugs (ou fragmentos de slugs) de coleções que ativam o leitor de
 * documentos no estilo livro (flipbook). A verificação é feita via
 * `slug.includes(fragment)`, permitindo correspondências parciais.
 */
export const BOOK_READER_COLLECTION_SLUGS: readonly string[] = [
  'livro',
  'memorial',
  'anais',
  'anai',
  'praxi',
  'relatorio-praxis',
  'publicacao',
  'publicacoes',
  'autorreforma',
];

/**
 * Determina se um item de acervo é elegível para exibição em Modo Livro
 * com base no tipo de mídia, título ou coleções a que pertence.
 */
export function isBookReadableAsset(item: {
  readonly title?: string | null;
  readonly type?: string | null;
  readonly collections?: readonly { readonly collection?: { readonly slug?: string | null } | null }[] | null;
  readonly files?: readonly { readonly mimeType?: string | null; readonly fileName?: string | null; readonly url?: string | null }[] | null;
}): boolean {
  if (item.type === 'LIVRO') return true;
  if (item.type !== 'DOCUMENTO') return false;

  const files = item.files ?? [];
  if (files.length > 0) {
    const hasPdf = files.some(
      (f) =>
        Boolean(f.mimeType?.toLowerCase().includes('pdf')) ||
        Boolean(f.fileName?.toLowerCase().endsWith('.pdf')) ||
        Boolean(f.url?.toLowerCase().split(/[?#]/)[0].endsWith('.pdf')),
    );
    if (!hasPdf) return false;
  }

  const titleLower = (item.title ?? '').toLowerCase();
  if (
    titleLower.includes('praxis') ||
    titleLower.includes('práxis') ||
    titleLower.includes('memorial') ||
    titleLower.includes('anais') ||
    titleLower.includes('livro')
  ) {
    return true;
  }

  const collections = item.collections ?? [];
  const hasEligibleCollection = collections.some((colLink) => {
    const slug = (colLink.collection?.slug ?? '').toLowerCase();
    return BOOK_READER_COLLECTION_SLUGS.some((fragment) => slug.includes(fragment.toLowerCase()));
  });
  if (hasEligibleCollection) return true;

  return false;
}
