// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { PersonForm } from '../person-form';

vi.mock('@/app/admin/actions', () => ({
  savePerson: vi.fn().mockResolvedValue({}),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('PersonForm (React Hook Form + Zod + SlugField)', () => {
  it('mantém o slug desabilitado por padrão e gera slug automaticamente a partir do nome', async () => {
    render(
      <PersonForm
        person={{ name: '', slug: '' }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/^Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    expect(slugInput.disabled).toBe(true);
    expect(manualCheckbox.checked).toBe(false);

    fireEvent.change(nameInput, { target: { value: 'Dra. Maria das Graças' } });

    await waitFor(() => {
      expect(nameInput.value).toBe('Dra. Maria das Graças');
      expect(slugInput.value).toBe('dra-maria-das-gracas');
    });
  });

  it('permite habilitar a edição manual do slug pelo checkbox', async () => {
    render(
      <PersonForm
        person={{ name: '', slug: '' }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const nameInput = screen.getByLabelText(/^Nome/i) as HTMLInputElement;
    const slugInput = screen.getByLabelText(/Endereço \(slug\)/i) as HTMLInputElement;
    const manualCheckbox = screen.getByLabelText(/Definir manualmente o slug/i) as HTMLInputElement;

    fireEvent.change(nameInput, { target: { value: 'Carlos Alberto Silva' } });
    await waitFor(() => {
      expect(slugInput.value).toBe('carlos-alberto-silva');
      expect(slugInput.disabled).toBe(true);
    });

    fireEvent.click(manualCheckbox);
    await waitFor(() => {
      expect(slugInput.disabled).toBe(false);
    });

    fireEvent.change(slugInput, { target: { value: 'diretor-carlos-alberto' } });
    fireEvent.change(nameInput, { target: { value: 'Carlos Alberto Silva (Diretor)' } });

    await waitFor(() => {
      expect(slugInput.value).toBe('diretor-carlos-alberto');
    });
  });

  it('exibe erro de validação Zod quando o nome for deixado vazio', async () => {
    render(
      <PersonForm
        person={{ name: '', slug: '' }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Criar personalidade/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('O nome é obrigatório.')).toBeDefined();
    });
  });

  it('preenche corretamente as datas de nascimento e falecimento ao editar uma personalidade', () => {
    render(
      <PersonForm
        person={{
          id: 'p1',
          name: 'Personalidade Exemplo',
          slug: 'personalidade-exemplo',
          birthDate: '1940-05-12',
          deathDate: '2015-10-20',
        }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const hiddenBirth = document.querySelector('input[type="hidden"][name="birthDate"]') as HTMLInputElement;
    const hiddenDeath = document.querySelector('input[type="hidden"][name="deathDate"]') as HTMLInputElement;
    expect(hiddenBirth.value).toBe('1940-05-12');
    expect(hiddenDeath.value).toBe('2015-10-20');

    // Verifica que os inputs visíveis têm a data formatada
    const birthInput = screen.getByPlaceholderText('Informe a data de nascimento') as HTMLInputElement;
    const deathInput = screen.getByPlaceholderText('Informe a data de falecimento') as HTMLInputElement;
    expect(birthInput.value).toBe('12/05/1940');
    expect(deathInput.value).toBe('20/10/2015');
  });

  it('exibe opção de ocultar/desocultar Itens no Acervo e respeita o estado da personalidade', () => {
    const { unmount } = render(
      <PersonForm
        person={{
          id: 'p1',
          name: 'Personalidade Exemplo',
          slug: 'personalidade-exemplo',
          showItems: false,
        }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const checkboxHidden = screen.getByRole('checkbox', { name: /Exibir Itens no Acervo\?/i });
    expect(checkboxHidden.getAttribute('data-state')).toBe('unchecked');

    unmount();

    render(
      <PersonForm
        person={{
          id: 'p2',
          name: 'Personalidade Com Itens',
          slug: 'com-itens',
          showItems: true,
        }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const checkboxVisible = screen.getByRole('checkbox', { name: /Exibir Itens no Acervo\?/i });
    expect(checkboxVisible.getAttribute('data-state')).toBe('checked');
  });

  it('permite personalizar a cor da etiqueta de cargos/períodos e reflete no rolesJson', async () => {
    render(
      <PersonForm
        person={{
          id: 'p1',
          name: 'Personalidade Exemplo',
          slug: 'personalidade-exemplo',
          roles: [
            { title: 'Presidente Nacional', period: '2014 - 2025', color: '#800020' },
          ],
        }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    // Verifica que o input de cor e o texto do HEX foram inicializados
    const hexInput = screen.getByPlaceholderText('#HEX') as HTMLInputElement;
    expect(hexInput.value).toBe('#800020');

    // Verifica o hidden input rolesJson
    const hiddenRolesJson = document.querySelector('input[type="hidden"][name="rolesJson"]') as HTMLInputElement;
    expect(JSON.parse(hiddenRolesJson.value)).toEqual([
      { title: 'Presidente Nacional', period: '2014 - 2025', color: '#800020' },
    ]);

    // Clica em um preset de cor (ex: Azul #2563EB)
    const bluePresetBtn = screen.getByTitle('Azul');
    fireEvent.click(bluePresetBtn);

    await waitFor(() => {
      expect(hexInput.value).toBe('#2563EB');
      expect(JSON.parse(hiddenRolesJson.value)[0].color).toBe('#2563EB');
    });

    // Digita uma nova cor HEX customizada
    fireEvent.change(hexInput, { target: { value: '#10b981' } });

    await waitFor(() => {
      expect(JSON.parse(hiddenRolesJson.value)[0].color).toBe('#10b981');
    });

    // Clica no botão de remover cor personalizada
    const removeColorBtn = screen.getByTitle('Remover cor personalizada');
    fireEvent.click(removeColorBtn);

    await waitFor(() => {
      expect(hexInput.value).toBe('');
      expect(JSON.parse(hiddenRolesJson.value)[0].color).toBeNull();
    });
  });

  it('inicializa o campo de biografia com HTML rico e mantém sincronizado no hidden input', () => {
    render(
      <PersonForm
        person={{
          id: 'p1',
          name: 'Personalidade Exemplo',
          slug: 'personalidade-exemplo',
          biography: '<p style="text-align: center;"><strong>Biografia em negrito centralizada</strong></p>',
        }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const hiddenBio = document.querySelector('input[type="hidden"][name="biography"]') as HTMLInputElement;
    expect(hiddenBio).toBeDefined();
    expect(hiddenBio.value).toBe(
      '<p style="text-align: center;"><strong>Biografia em negrito centralizada</strong></p>'
    );
  });

  it('posiciona a área de inserção de mídia (FileDrop) no início do card de Álbum Pessoal, antes da lista de fotos', () => {
    const { container } = render(
      <PersonForm
        person={{
          id: 'p1',
          name: 'Personalidade Exemplo',
          slug: 'personalidade-exemplo',
          albumImages: [
            {
              id: 'img-1',
              url: 'https://example.com/foto1.jpg',
              caption: 'Foto 1',
            },
          ],
        }}
        canPublish={true}
        accept="image/*"
        maxBytes={10485760}
      />
    );

    const albumFileInput = container.querySelector('input[type="file"][name="albumFiles"]');
    expect(albumFileInput).toBeDefined();

    const mediaOrderInput = container.querySelector('input[type="hidden"][name="ordemAlbum"]');
    expect(mediaOrderInput).toBeDefined();

    if (albumFileInput && mediaOrderInput) {
      expect(
        albumFileInput.compareDocumentPosition(mediaOrderInput) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    }
  });
});


