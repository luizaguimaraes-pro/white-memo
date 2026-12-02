// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GroupForm } from '../group-form';

vi.mock('@/app/admin/actions', () => ({
  saveGroup: vi.fn().mockResolvedValue({}),
  reorderGroupCollections: vi.fn().mockResolvedValue(undefined),
  reorderGroupItems: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('GroupForm (React Hook Form + Zod + SlugField)', () => {
  it('mantém o slug desabilitado por padrão e gera automaticamente a partir do nome', async () => {
    render(
      <GroupForm
        group={{ name: '', slug: '' }}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    expect(manualCheckbox.checked).toBe(false);

    fireEvent.change(nameInput, { target: { value: 'Comissões & Grupos Especiais' } });

    await waitFor(() => {
      expect(nameInput.value).toBe('Comissões & Grupos Especiais');
      expect(slugInput.value).toBe('comissoes-grupos-especiais');
    });
  });

  it('permite habilitar o slug pelo checkbox, customizá-lo e redefini-lo se desmarcado', async () => {
    render(
      <GroupForm
        group={{ name: '', slug: '' }}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: 'Grupo Original' } });
    await waitFor(() => {
      expect(slugInput.value).toBe('grupo-original');
      expect(slugInput.disabled).toBe(true);
    });

    // Marca o checkbox para habilitar edição manual
    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'grupo-custom' } });
    fireEvent.change(nameInput, { target: { value: 'Grupo Alterado' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('grupo-custom');
    });

    // Desmarca o checkbox -> volta a sincronizar e desabilita
    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(true);
      expect(slugInput.value).toBe('grupo-alterado');
    });
  });

  it('exibe erro de validação do Zod ao submeter com nome vazio', async () => {
    render(
      <GroupForm
        group={{ name: '', slug: '' }}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Criar grupo/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O nome é obrigatório.')).toBeDefined();
    });
  });

  it('exibe reordenação inline de coleções e itens diretos com capas e salva a nova ordem', async () => {
    const { reorderGroupCollections, reorderGroupItems } = await import('@/app/admin/actions');

    render(
      <GroupForm
        group={{ id: 'grp-1', name: 'Congressos', slug: 'congressos' }}
        groupCollections={[
          {
            id: 'col-1',
            title: 'X Congresso',
            status: 'PUBLICADO',
            type: 'COLECAO',
            subtitle: '4 itens',
            coverUrl: '/api/media/col-1.jpg',
          },
          {
            id: 'col-2',
            title: 'XI Congresso',
            status: 'PUBLICADO',
            type: 'COLECAO',
            subtitle: '8 itens',
            coverUrl: '/api/media/col-2.jpg',
          },
        ]}
        groupItems={[
          {
            id: 'item-1',
            title: 'Vídeo de Abertura',
            status: 'PUBLICADO',
            type: 'VIDEO',
            coverUrl: '/api/media/item-1.jpg',
          },
          {
            id: 'item-2',
            title: 'Discurso de Encerramento',
            status: 'PUBLICADO',
            type: 'VIDEO',
            coverUrl: '/api/media/item-2.jpg',
          },
        ]}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    expect(screen.getByText('Reordenar Coleções do Agrupamento')).toBeInTheDocument();
    expect(screen.getByText('Reordenar Itens do Acervo no Agrupamento')).toBeInTheDocument();

    expect((screen.getByAltText('X Congresso') as HTMLImageElement).getAttribute('src')).toBe('/api/media/col-1.jpg');
    expect((screen.getByAltText('Vídeo de Abertura') as HTMLImageElement).getAttribute('src')).toBe('/api/media/item-1.jpg');

    fireEvent.click(screen.getByRole('button', { name: /Mover XI Congresso para cima/i }));
    fireEvent.click(screen.getByRole('button', { name: /Mover Discurso de Encerramento para cima/i }));

    const saveButtons = screen.getAllByRole('button', { name: /Salvar ordem/i });
    fireEvent.click(saveButtons[0]);
    fireEvent.click(saveButtons[1]);

    await waitFor(() => {
      expect(reorderGroupCollections).toHaveBeenCalledWith('grp-1', ['col-2', 'col-1']);
      expect(reorderGroupItems).toHaveBeenCalledWith('grp-1', ['item-2', 'item-1']);
    });
  });
});
