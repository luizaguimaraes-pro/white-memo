// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const nav = vi.hoisted(() => {
  const params = new URLSearchParams();
  return {
    push: vi.fn(),
    params,
    useRouter: () => ({ push: nav.push }),
    useSearchParams: () => nav.params,
  };
});
vi.mock('next/navigation', () => ({
  useRouter: nav.useRouter,
  useSearchParams: nav.useSearchParams,
}));

import { SearchBar } from '@/components/search-bar';

beforeEach(() => {
  vi.clearAllMocks();
  nav.params = new URLSearchParams();
});

describe('SearchBar — acessibilidade', () => {
  it('é um formulário de busca com rótulo associado ao campo', () => {
    render(<SearchBar />);
    expect(screen.getByRole('search')).toBeInTheDocument();
    expect(screen.getByLabelText('Buscar no acervo')).toBeInTheDocument();
  });

  it('o ícone é decorativo e fica fora da leitura', () => {
    const { container } = render(<SearchBar />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden');
  });

  it('cada tamanho gera um id próprio — dois campos na mesma página não colidem', () => {
    const { container } = render(
      <>
        <SearchBar size="sm" />
        <SearchBar size="lg" />
      </>,
    );
    const ids = [...container.querySelectorAll('input')].map((i) => i.id);
    expect(new Set(ids).size).toBe(2);
  });

  it('usa o tipo search, para o navegador oferecer o botão de limpar', () => {
    render(<SearchBar />);
    expect(screen.getByLabelText('Buscar no acervo')).toHaveAttribute('type', 'search');
  });
});

describe('SearchBar — estado inicial', () => {
  it('abre vazia quando não há busca na URL', () => {
    render(<SearchBar />);
    expect(screen.getByLabelText('Buscar no acervo')).toHaveValue('');
  });

  it('recupera o termo da URL na página de resultados', () => {
    nav.params = new URLSearchParams('q=institucional');
    render(<SearchBar />);
    expect(screen.getByLabelText('Buscar no acervo')).toHaveValue('institucional');
  });

  it('usa o texto de espera padrão e aceita o da configuração', () => {
    const { unmount } = render(<SearchBar />);
    expect(screen.getByPlaceholderText('Informe o termo para buscar no acervo')).toBeInTheDocument();
    unmount();

    render(<SearchBar placeholder="Informe palavras-chave do documento" />);
    expect(screen.getByPlaceholderText('Informe palavras-chave do documento')).toBeInTheDocument();
  });
});

describe('SearchBar — envio', () => {
  it('leva à página de resultados com o termo escapado', async () => {
    const usuario = userEvent.setup();
    render(<SearchBar />);

    await usuario.type(screen.getByLabelText('Buscar no acervo'), 'atas & ofícios{Enter}');

    expect(nav.push).toHaveBeenCalledWith('/busca?q=atas%20%26%20of%C3%ADcios');
  });

  it('busca vazia leva à página de resultados sem filtro, em vez de q=', async () => {
    const usuario = userEvent.setup();
    render(<SearchBar />);
    await usuario.type(screen.getByLabelText('Buscar no acervo'), '{Enter}');
    expect(nav.push).toHaveBeenCalledWith('/busca');
  });

  it('termo só com espaço conta como busca vazia', async () => {
    const usuario = userEvent.setup();
    render(<SearchBar />);
    await usuario.type(screen.getByLabelText('Buscar no acervo'), '   {Enter}');
    expect(nav.push).toHaveBeenCalledWith('/busca');
  });

  it('recorta espaço em volta do termo digitado', async () => {
    const usuario = userEvent.setup();
    render(<SearchBar />);
    await usuario.type(screen.getByLabelText('Buscar no acervo'), '  ata  {Enter}');
    expect(nav.push).toHaveBeenCalledWith('/busca?q=ata');
  });

  it('não recarrega a página — a navegação é do roteador', async () => {
    const usuario = userEvent.setup();
    const { container } = render(<SearchBar />);
    const formulario = container.querySelector('form')!;
    const enviar = vi.fn();
    formulario.addEventListener('submit', enviar);

    await usuario.type(screen.getByLabelText('Buscar no acervo'), 'ata{Enter}');

    expect(enviar.mock.calls[0][0].defaultPrevented).toBe(true);
  });

  it('o campo reflete o que o usuário digita', async () => {
    const usuario = userEvent.setup();
    render(<SearchBar />);
    const campo = screen.getByLabelText('Buscar no acervo');
    await usuario.type(campo, 'congresso');
    expect(campo).toHaveValue('congresso');
  });
});

describe('SearchBar — escala', () => {
  it.each(['sm', 'md', 'lg'] as const)('o tamanho %s muda a caixa, não a semântica', (size) => {
    const { container, unmount } = render(<SearchBar size={size} />);
    expect(container.querySelector('form')).toHaveAttribute('role', 'search');
    expect(container.querySelector('input')!.className).toMatch(/h-(9|10|11|12)/);
    unmount();
  });
});
