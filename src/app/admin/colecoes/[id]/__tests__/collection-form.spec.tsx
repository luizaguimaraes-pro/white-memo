// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CollectionForm } from '../collection-form';

vi.mock('@/app/admin/actions', () => ({
  saveCollection: vi.fn().mockResolvedValue({}),
  reorderCollectionItems: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('CollectionForm (React Hook Form + Zod + SlugField)', () => {
  it('mantém o slug desabilitado por padrão e gera automaticamente a partir do título', async () => {
    render(
      <CollectionForm
        collection={{ title: '', slug: '' }}
        groups={[]}
        people={[]}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const titleInput = screen.getByLabelText(/^Título/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    expect(manualCheckbox.checked).toBe(false);

    fireEvent.change(titleInput, { target: { value: 'Atas e Resoluções 2024' } });

    await waitFor(() => {
      expect(titleInput.value).toBe('Atas e Resoluções 2024');
      expect(slugInput.value).toBe('atas-e-resolucoes-2024');
    });
  });

  it('permite customizar o slug habilitando a edição manual pelo checkbox', async () => {
    render(
      <CollectionForm
        collection={{ title: '', slug: '' }}
        groups={[]}
        people={[]}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const titleInput = screen.getByLabelText(/^Título/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    fireEvent.change(titleInput, { target: { value: 'Coleção Antiga' } });
    await waitFor(() => {
      expect(slugInput.value).toBe('colecao-antiga');
      expect(slugInput.disabled).toBe(true);
    });

    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'slug-especifico' } });
    fireEvent.change(titleInput, { target: { value: 'Coleção Antiga e Rara' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('slug-especifico');
    });
  });

  it('exibe a seção inline de reordenação abaixo de Personalidades Relacionadas com capas e salva a nova ordem', async () => {
    const { reorderCollectionItems } = await import('@/app/admin/actions');

    render(
      <CollectionForm
        collection={{ id: 'col-1', title: 'XI Congresso', slug: 'xi-congresso' }}
        groups={[]}
        people={[]}
        collectionItems={[
          {
            id: 'item-1',
            title: 'Caderno de Teses',
            status: 'PUBLICADO',
            type: 'LIVRO',
            coverUrl: '/api/media/capa-1.jpg',
          },
          {
            id: 'item-2',
            title: 'Memorial do Congresso',
            status: 'PUBLICADO',
            type: 'DOCUMENTO',
            coverUrl: '/api/media/capa-2.jpg',
          },
        ]}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const personalidadesHeading = screen.getByText('Personalidades Relacionadas');
    const reorderHeading = screen.getByText('Reordenar Itens do Acervo');
    expect(
      personalidadesHeading.compareDocumentPosition(reorderHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const cover1 = screen.getByAltText('Caderno de Teses') as HTMLImageElement;
    const cover2 = screen.getByAltText('Memorial do Congresso') as HTMLImageElement;
    expect(cover1.getAttribute('src')).toBe('/api/media/capa-1.jpg');
    expect(cover2.getAttribute('src')).toBe('/api/media/capa-2.jpg');

    const moveUpBtn = screen.getByRole('button', { name: /Mover Memorial do Congresso para cima/i });
    fireEvent.click(moveUpBtn);

    const saveOrderBtn = screen.getByRole('button', { name: /Salvar ordem/i });
    fireEvent.click(saveOrderBtn);

    await waitFor(() => {
      expect(reorderCollectionItems).toHaveBeenCalledWith('col-1', ['item-2', 'item-1']);
    });
  });
});
