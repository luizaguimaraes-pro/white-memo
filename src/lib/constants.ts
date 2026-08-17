import type { Role } from '@/generated/prisma';

export const ROLE_MAP: Record<string, string> = {
  ADMIN: 'Administrador',
  CURADOR: 'Curador',
  APPROVER: 'Curador',
  REVISOR: 'Revisor',
  REVIEWER: 'Revisor',
  COLABORADOR: 'Colaborador',
  EDITOR: 'Colaborador',
  CONSULTA: 'Consulta (Visitante)',
  VISITOR: 'Consulta (Visitante)',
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
