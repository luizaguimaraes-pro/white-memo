import type { Role } from '@/generated/prisma';

export const ROLE_MAP: Record<string, string> = {
  ADMIN: 'Administrador',
  CURADOR: 'Curador',
  APPROVER: 'Aprovador',
  REVISOR: 'Revisor',
  REVIEWER: 'Revisor',
  COLABORADOR: 'Colaborador',
  EDITOR: 'Editor',
  CONSULTA: 'Consulta',
  VISITOR: 'Visitante',
};
