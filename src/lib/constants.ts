import type { Role } from '@/generated/prisma';

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Administrador',
  CURADOR: 'Curador',
  REVISOR: 'Revisor',
  COLABORADOR: 'Colaborador',
  CONSULTA: 'Consulta',
};

export const ROLE_MAP: Record<string, string> = {
  ADMIN: 'Administrador',
  CURADOR: 'Aprovador',
  APPROVER: 'Aprovador',
  REVISOR: 'Revisor',
  REVIEWER: 'Revisor',
  COLABORADOR: 'Editor',
  EDITOR: 'Editor',
  CONSULTA: 'Visitante',
  VISITOR: 'Visitante',
};

const ALIAS_TO_PRISMA: Record<string, Role> = {
  ADMIN: 'ADMIN',
  CURADOR: 'CURADOR',
  APPROVER: 'CURADOR',
  REVISOR: 'REVISOR',
  REVIEWER: 'REVISOR',
  COLABORADOR: 'COLABORADOR',
  EDITOR: 'COLABORADOR',
  CONSULTA: 'CONSULTA',
  VISITOR: 'CONSULTA',
};

export function normalizeRole(roleInput: string): Role | null {
  if (!roleInput) return null;
  const upper = roleInput.toUpperCase();
  return ALIAS_TO_PRISMA[upper] ?? null;
}

/* ── Auditoria ────────────────────────────────────────────────────────── */

export const AuditAction = {
  // Autenticação & Usuários
  LOGIN: 'LOGIN',
  REGISTER: 'REGISTER',
  USUARIO_CRIADO: 'USUARIO_CRIADO',
  USUARIO_ATUALIZADO: 'USUARIO_ATUALIZADO',
  USUARIO_EXCLUIDO: 'USUARIO_EXCLUIDO',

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

  // Personalidades
  PESSOA_CRIADA: 'PESSOA_CRIADA',
  PESSOA_EDITADA: 'PESSOA_EDITADA',
  PESSOA_EXCLUIDA: 'PESSOA_EXCLUIDA',

  // Configuração da Home & Sistema
  HOME_ATUALIZADA: 'HOME_ATUALIZADA',
  HOME_RESTAURADA: 'HOME_RESTAURADA',
  HOME_IMAGEM_ENVIADA: 'HOME_IMAGEM_ENVIADA',
  HOME_IMAGEM_REMOVIDA: 'HOME_IMAGEM_REMOVIDA',

  // Histórico & Restaurações
  RESTAURACAO_EXECUTADA: 'RESTAURACAO_EXECUTADA',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

export const AuditEntity = {
  User: 'User',
  Item: 'Item',
  Collection: 'Collection',
  Group: 'Group',
  Person: 'Person',
  SystemSetting: 'SystemSetting',
  AuditLog: 'AuditLog',
} as const;

export type AuditEntity = (typeof AuditEntity)[keyof typeof AuditEntity];

