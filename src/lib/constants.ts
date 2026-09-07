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

  // Personalidades
  PESSOA_CRIADA: 'PESSOA_CRIADA',
  PESSOA_EDITADA: 'PESSOA_EDITADA',
  PESSOA_EXCLUIDA: 'PESSOA_EXCLUIDA',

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
  SystemSetting: 'SystemSetting',
  AuditLog: 'AuditLog',
  Storage: 'Storage',
} as const;

export type AuditEntity = (typeof AuditEntity)[keyof typeof AuditEntity];

