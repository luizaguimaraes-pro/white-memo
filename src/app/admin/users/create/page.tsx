import type { Metadata } from 'next';
import { CAN_MANAGE_USERS, requireRole } from '@/lib/auth';
import { CreateUserClient } from './create-user-client';

export const metadata: Metadata = {
  title: 'Novo Usuário | Curadoria White Memo',
  robots: { index: false, follow: false },
};

export default async function CreateUserPage(): Promise<React.JSX.Element> {
  await requireRole(CAN_MANAGE_USERS, '/admin/users/create');
  return <CreateUserClient />;
}
