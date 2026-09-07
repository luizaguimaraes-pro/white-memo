// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { UserManagementView } from '../user-management-view';
import { Role } from '@/generated/prisma';
import type { UserSummary } from '@/app/admin/actions/users';

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: vi.fn(),
  }),
  usePathname: () => '/admin/users',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const mockUsers: UserSummary[] = [
  {
    id: 'user-1',
    name: 'Dra. Luiza Guimarães',
    email: 'luiza@memo.local',
    role: Role.ADMIN,
    active: true,
    title: 'Curadora Chefe',
    department: 'Acervo Histórico',
    phone: '(11) 98765-4321',
    emailVerifiedAt: new Date('2026-01-01T10:00:00Z'),
    failedLoginAttempts: 0,
    lockedUntil: null,
    lastLoginAt: new Date('2026-09-01T10:00:00Z'),
    forcePasswordChange: false,
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
  },
  {
    id: 'user-2',
    name: 'Carlos Arquivista',
    email: 'carlos@memo.local',
    role: Role.COLABORADOR,
    active: false,
    title: 'Catalogador',
    department: 'Digitalização',
    phone: null,
    emailVerifiedAt: null,
    failedLoginAttempts: 3,
    lockedUntil: null,
    lastLoginAt: null,
    forcePasswordChange: true,
    createdAt: new Date('2026-02-01T10:00:00Z'),
    updatedAt: new Date('2026-02-01T10:00:00Z'),
  },
];

describe('UserManagementView URL State', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockSearchParams = new URLSearchParams();
  });

  it('inicializa com os filtros padrões quando a URL não possui parâmetros', () => {
    render(
      <UserManagementView
        initialUsers={mockUsers}
        currentUserId="user-1"
      />
    );

    expect(screen.getByText('Dra. Luiza Guimarães')).toBeInTheDocument();
    expect(screen.getByText('Carlos Arquivista')).toBeInTheDocument();
    expect(screen.getByText('2 usuários encontrados')).toBeInTheDocument();
  });

  it('inicializa filtrado a partir dos parâmetros da URL', () => {
    mockSearchParams = new URLSearchParams('role=ADMIN&status=ACTIVE');

    render(
      <UserManagementView
        initialUsers={mockUsers}
        currentUserId="user-1"
      />
    );

    expect(screen.getByText('Dra. Luiza Guimarães')).toBeInTheDocument();
    expect(screen.queryByText('Carlos Arquivista')).not.toBeInTheDocument();
    expect(screen.getByText('1 usuário encontrado')).toBeInTheDocument();
  });

  it('sincroniza a busca de texto com a URL com debounce de 300ms', () => {
    render(
      <UserManagementView
        initialUsers={mockUsers}
        currentUserId="user-1"
      />
    );

    const searchInput = screen.getByPlaceholderText(
      'Buscar por nome, e-mail, cargo, departamento ou telefone...'
    );

    fireEvent.change(searchInput, { target: { value: 'Carlos' } });

    // Imediato: lista filtra instantaneamente no componente
    expect(screen.queryByText('Dra. Luiza Guimarães')).not.toBeInTheDocument();
    expect(screen.getByText('Carlos Arquivista')).toBeInTheDocument();

    // Antes dos 300ms a URL ainda não foi atualizada
    expect(mockReplace).not.toHaveBeenCalled();

    // Avança o timer
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(mockReplace).toHaveBeenCalledWith('/admin/users?q=Carlos', { scroll: false });
  });

  it('atualiza a URL imediatamente ao clicar em uma aba de papel', () => {
    render(
      <UserManagementView
        initialUsers={mockUsers}
        currentUserId="user-1"
      />
    );

    // Clica na aba Curador
    const curadorButton = screen.getByText('Curador').closest('button');
    expect(curadorButton).toBeInTheDocument();

    fireEvent.click(curadorButton!);

    expect(mockReplace).toHaveBeenCalledWith('/admin/users?role=CURADOR', { scroll: false });
  });

  it('atualiza a URL ao alternar status pelo card KPI', () => {
    render(
      <UserManagementView
        initialUsers={mockUsers}
        currentUserId="user-1"
      />
    );

    const activeKpi = screen.getByText('Contas Ativas').closest('button');
    expect(activeKpi).toBeInTheDocument();

    fireEvent.click(activeKpi!);

    expect(mockReplace).toHaveBeenCalledWith('/admin/users?status=ACTIVE', { scroll: false });
  });

  it('limpa os filtros e reseta a URL ao clicar no botão de limpar filtros', () => {
    mockSearchParams = new URLSearchParams('role=ADMIN&q=teste');

    render(
      <UserManagementView
        initialUsers={mockUsers}
        currentUserId="user-1"
      />
    );

    const clearButton = screen.getByText('Limpar filtros');
    expect(clearButton).toBeInTheDocument();

    fireEvent.click(clearButton);

    expect(mockReplace).toHaveBeenCalledWith('/admin/users', { scroll: false });
  });
});
