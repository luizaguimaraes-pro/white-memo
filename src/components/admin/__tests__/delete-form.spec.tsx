// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('@/hooks/use-body-scroll-lock', () => ({
  useBodyScrollLock: () => {},
}));

const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: toastMock }));

vi.mock('next/link', () => ({
  default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) =>
    React.createElement('a', { href, ...rest }, children),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin/itens',
}));

vi.mock('@/generated/prisma', () => ({}));
vi.mock('@/lib/acervo', () => ({
  STATUS_LABEL: {
    RASCUNHO: 'Rascunho',
    EM_REVISAO: 'Em revisão',
    APROVADO: 'Aprovado',
    PUBLICADO: 'Publicado',
    ARQUIVADO: 'Arquivado',
  },
  STATUS_TOKEN: {
    RASCUNHO: 'rascunho',
    EM_REVISAO: 'revisao',
    APROVADO: 'aprovado',
    PUBLICADO: 'publicado',
    ARQUIVADO: 'arquivado',
  },
}));

vi.mock('@/lib/brand/vocabulary', () => ({
  itemsOfArchive: () => 'Itens do acervo',
}));

vi.mock('@/components/ui/date-picker', () => ({ DatePicker: () => null }));
vi.mock('@/components/ui/smart-select', () => ({ SmartSelect: () => null }));
vi.mock('@/components/ui/checkbox', () => ({ Checkbox: () => null }));
vi.mock('@/components/ui/number-input', () => ({ NumberInput: () => null }));

import { DeleteForm } from '../ui';

/** Botão vermelho "Excluir" dentro do dialog — o submit do form. */
function confirmButton() {
  return screen.getByRole('button', { name: 'Excluir' });
}

/** Botão ícone de lixeira na listagem. */
function triggerButton() {
  return screen.getByTitle('Excluir');
}

/**
 * Abre o dialog e retorna o botão de submit.
 * A contagem de botões "Excluir" muda entre 1 (dialog fechado) e 2 (aberto),
 * então isolamos o submit pelo tipo `submit`.
 */
function openDialogAndGetSubmit() {
  fireEvent.click(triggerButton());
  // Com o dialog aberto há dois botões com label "Excluir":
  // [0] = trigger (type=button), [1] = submit (type=submit)
  const all = screen.getAllByRole('button', { name: 'Excluir' });
  return all.find((btn) => btn.getAttribute('type') === 'submit')!;
}

describe('DeleteForm', () => {
  const mockAction = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza o botão de excluir', () => {
    render(<DeleteForm action={mockAction} id="item-1" itemName="o documento ABC" />);
    expect(triggerButton()).toBeInTheDocument();
  });

  it('não mostra o dialog de confirmação inicialmente', () => {
    render(<DeleteForm action={mockAction} id="item-1" itemName="o documento ABC" />);
    expect(screen.queryByText('Confirmar exclusão')).not.toBeInTheDocument();
  });

  it('abre o dialog de confirmação ao clicar no botão de excluir', () => {
    render(<DeleteForm action={mockAction} id="item-1" itemName="o documento ABC" />);

    fireEvent.click(triggerButton());

    expect(screen.getByText('Confirmar exclusão')).toBeInTheDocument();
    expect(screen.getByText(/Tem certeza que deseja excluir o documento ABC\?/)).toBeInTheDocument();
    expect(screen.getByText('Cancelar')).toBeInTheDocument();
  });

  it('fecha o dialog ao clicar em Cancelar', () => {
    render(<DeleteForm action={mockAction} id="item-1" itemName="o documento ABC" />);

    fireEvent.click(triggerButton());
    expect(screen.getByText('Confirmar exclusão')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Cancelar'));
    expect(screen.queryByText('Confirmar exclusão')).not.toBeInTheDocument();
  });

  it('dispara toast.success ao confirmar a exclusão', () => {
    render(<DeleteForm action={mockAction} id="item-1" itemName="o documento ABC" />);

    const submit = openDialogAndGetSubmit();
    fireEvent.click(submit);

    expect(toastMock.success).toHaveBeenCalledWith('o documento ABC excluído com sucesso.');
  });

  it('usa fallback "Item" no toast quando itemName não é fornecido', () => {
    render(<DeleteForm action={mockAction} id="item-1" />);

    const submit = openDialogAndGetSubmit();
    fireEvent.click(submit);

    expect(toastMock.success).toHaveBeenCalledWith('Item excluído com sucesso.');
  });

  it('envia o id correto via campo hidden do formulário', () => {
    render(<DeleteForm action={mockAction} id="item-42" itemName="o item 42" />);

    fireEvent.click(triggerButton());

    const hiddenInput = document.querySelector('input[name="id"]') as HTMLInputElement;
    expect(hiddenInput).toBeTruthy();
    expect(hiddenInput.value).toBe('item-42');
  });

  it('fecha o modal ao confirmar a exclusão', () => {
    render(<DeleteForm action={mockAction} id="item-1" itemName="o documento ABC" />);

    const submit = openDialogAndGetSubmit();
    expect(screen.getByText('Confirmar exclusão')).toBeInTheDocument();

    fireEvent.click(submit);
    expect(screen.queryByText('Confirmar exclusão')).not.toBeInTheDocument();
  });

  it('exibe o texto padrão quando itemName não é fornecido', () => {
    render(<DeleteForm action={mockAction} id="item-1" />);

    fireEvent.click(triggerButton());
    expect(screen.getByText(/Tem certeza que deseja excluir este item\?/)).toBeInTheDocument();
  });
});
