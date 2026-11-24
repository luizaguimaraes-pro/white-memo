// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

// `next/link` fora do App Router precisa de contexto de roteador; a âncora
// simples basta para verificar destino, alvo e rel.
vi.mock('next/link', () => ({
  default: ({ children, ...props }: React.ComponentProps<'a'>) => <a {...props}>{children}</a>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

const tenant = vi.hoisted(() => ({ getTenantConfig: vi.fn(), getTenantSkin: vi.fn() }));
vi.mock('@/lib/brand/tenant', () => tenant);

import { Band, SectionHeader, GRID_COLUMNS } from '@/components/home/band';
import { Intro } from '@/components/home/sections/intro';
import { RichText } from '@/components/home/sections/rich-text';
import { SectionTitle } from '@/components/home/sections/section-title';
import { Banner } from '@/components/home/sections/banner';
import { Hero } from '@/components/home/sections/hero';
import { NavigationBar } from '@/components/home/sections/navigation-bar';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import { SKINS } from '@/lib/brand/skins';

/** Renderiza uma seção assíncrona (server component). */
async function renderAsync(elemento: Promise<React.ReactNode> | React.ReactNode) {
  return render((await elemento) as React.ReactElement);
}

beforeEach(() => {
  vi.clearAllMocks();
  tenant.getTenantConfig.mockResolvedValue(structuredClone(FALLBACK_CONFIG));
  tenant.getTenantSkin.mockResolvedValue(SKINS['institucional-moderno']);
});

/* ══ Band ═════════════════════════════════════════════════════════════ */

describe('Band — casca comum das seções', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const secao = (patch: any = {}): any => ({ type: 'intro', body: 'Descrição', ...patch });

  it('emite a âncora quando a seção declara id — é o que permite item de menu apontar para #videos', () => {
    const { container } = render(<Band section={secao({ id: 'videos' })}>conteúdo</Band>);
    expect(container.querySelector('section')).toHaveAttribute('id', 'videos');
    expect(container.querySelector('section')!.className).toContain('scroll-mt-24');
  });

  it('sem id, não inventa âncora nem compensação de rolagem', () => {
    const { container } = render(<Band section={secao()}>conteúdo</Band>);
    const elemento = container.querySelector('section')!;
    expect(elemento.getAttribute('id')).toBeNull();
    expect(elemento.className).not.toContain('scroll-mt-24');
  });

  it('o tom "muted" usa a superfície rebaixada do tema, não uma cor inventada', () => {
    const { container } = render(<Band section={secao({ tone: 'muted' })}>x</Band>);
    expect(container.querySelector('section')!.className).toContain('bg-sunken');
  });

  it('o tom padrão não pinta fundo', () => {
    const { container } = render(<Band section={secao({ tone: 'page' })}>x</Band>);
    expect(container.querySelector('section')!.className).not.toContain('bg-sunken');
  });

  it('o conteúdo fica dentro do container do produto', () => {
    const { container } = render(<Band section={secao()}><span>dentro</span></Band>);
    expect(container.querySelector('.container-memo')).toHaveTextContent('dentro');
  });

  it('aceita espaçamento próprio da seção', () => {
    const { container } = render(<Band section={secao()} className="py-16">x</Band>);
    expect(container.querySelector('section')!.className).toContain('py-16');
  });
});

describe('SectionHeader', () => {
  it('à esquerda, reaproveita o cabeçalho padrão do acervo', () => {
    render(<SectionHeader title="Destaques" description="<p>Texto</p>" />);
    expect(screen.getByRole('heading', { name: 'Destaques' })).toBeInTheDocument();
    expect(screen.getByText('Texto')).toBeInTheDocument();
  });

  it('centralizado é variante do mesmo elemento, não outro elemento', () => {
    const { container } = render(<SectionHeader title="Destaques" align="center" />);
    expect(container.querySelector('.text-center')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Destaques' })).toBeInTheDocument();
  });

  it('mostra a ação como link quando informada', () => {
    render(<SectionHeader title="Destaques" align="center" action={{ label: 'Ver tudo', href: '/g/acervo' }} />);
    expect(screen.getByRole('link', { name: /Ver tudo/ })).toHaveAttribute('href', '/g/acervo');
  });

  it('sem descrição nem ação, renderiza só o título', () => {
    const { container } = render(<SectionHeader title="Só título" align="center" />);
    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('permite quebra de linha com \\n e aplica whitespace-pre-line no título', () => {
    const { container } = render(
      <SectionHeader title={'Galeria dos Presidentes\nNacionais da Instituição'} align="center" />
    );
    const heading = container.querySelector('h2');
    expect(heading).toHaveClass('whitespace-pre-line');
    expect(heading).toHaveTextContent('Galeria dos Presidentes Nacionais da Instituição');
  });

  it('permite quebra de linha com <br/> no título', () => {
    const { container } = render(
      <SectionHeader title="Galeria dos Presidentes<br/>Nacionais da Instituição" align="center" />
    );
    const heading = container.querySelector('h2');
    expect(heading).toHaveClass('whitespace-pre-line');
    expect(heading?.querySelector('br')).toBeInTheDocument();
  });

  it('renderiza etiqueta (badge) quando informada e respeita showBadge=false', () => {
    const { container, rerender } = render(
      <SectionHeader
        title="Coleções em Destaque"
        badge="Destaque Especial"
        badgeIcon="sparkles"
        badgeVariant="brand"
        badgeHref="/c/destaque"
        align="center"
      />
    );
    const link = screen.getByRole('link', { name: /Destaque Especial/ });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/c/destaque');
    expect(link.querySelector('svg')).toBeInTheDocument();

    rerender(
      <SectionHeader
        title="Coleções em Destaque"
        badge="Destaque Especial"
        showBadge={false}
        align="center"
      />
    );
    expect(screen.queryByText('Destaque Especial')).not.toBeInTheDocument();
    expect(container.querySelector('span.rounded-pill')).toBeTruthy();
  });
});

describe('GRID_COLUMNS', () => {
  it('cobre as quantidades de coluna que o contrato permite', () => {
    for (const colunas of [2, 3, 4, 5]) expect(GRID_COLUMNS[colunas]).toBeTruthy();
  });

  it('toda variante começa no ponto de corte sm, para telefone ficar em coluna única', () => {
    for (const classe of Object.values(GRID_COLUMNS)) {
      expect(classe).toContain('grid-cols-1');
      expect(classe).toContain('sm:grid-cols-');
    }
  });
});

/* ══ Intro / RichText / SectionTitle ══════════════════════════════════ */

describe('Intro', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const secao = (patch = {}): any => ({ type: 'intro', body: '<p>Texto de abertura</p>', ...patch });

  it('renderiza o corpo como HTML — o campo vem do editor de texto rico', () => {
    render(<Intro section={secao()} ctx={{ first: true, repo: {} as never }} />);
    expect(screen.getByText('Texto de abertura')).toBeInTheDocument();
  });

  it('mostra o título só quando há um', () => {
    render(<Intro section={secao({ title: 'Sobre o acervo' })} ctx={{ first: true, repo: {} as never }} />);
    expect(screen.getByRole('heading', { name: 'Sobre o acervo' })).toBeInTheDocument();
  });

  it('sem título, não deixa cabeçalho vazio na página', () => {
    const { container } = render(<Intro section={secao()} ctx={{ first: true, repo: {} as never }} />);
    expect(container.querySelectorAll('h2')).toHaveLength(0);
  });

  it('corpo vazio não quebra a seção', () => {
    expect(() =>
      render(<Intro section={secao({ body: '' })} ctx={{ first: true, repo: {} as never }} />),
    ).not.toThrow();
  });

  it('respeita o alinhamento declarado', () => {
    const { container } = render(
      <Intro section={secao({ align: 'center' })} ctx={{ first: true, repo: {} as never }} />,
    );
    expect(container.querySelector('.text-center')).toBeTruthy();
  });

  it('exibe borda de cartão por padrão ou quando showBorder for true', () => {
    const { container } = render(
      <Intro section={secao({ showBorder: true })} ctx={{ first: true, repo: {} as never }} />,
    );
    expect(container.querySelector('.rounded-card.border')).toBeInTheDocument();
  });

  it('não aplica classe de borda quando showBorder for false', () => {
    const { container } = render(
      <Intro section={secao({ showBorder: false })} ctx={{ first: true, repo: {} as never }} />,
    );
    expect(container.querySelector('.border-line')).toBeNull();
  });

  it('renderiza imagem à direita por padrão quando informada', () => {
    render(
      <Intro
        section={secao({
          image: { src: '/api/media/home/intro/teste.png', alt: 'Foto da instituição' },
          imagePosition: 'right',
        })}
        ctx={{ first: true, repo: {} as never }}
      />,
    );
    const img = screen.getByRole('img', { name: 'Foto da instituição' });
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', '/api/media/home/intro/teste.png');
  });

  it('renderiza imagem à esquerda, no topo e abaixo com as classes corretas', () => {
    const { rerender, container } = render(
      <Intro
        section={secao({
          image: { src: '/api/media/home/intro/teste.png', alt: 'Logo' },
          imagePosition: 'left',
          imageWidth: 'lg',
        })}
        ctx={{ first: true, repo: {} as never }}
      />,
    );
    expect(container.querySelector('.md\\:w-1\\/2')).toBeInTheDocument();

    rerender(
      <Intro
        section={secao({
          image: { src: '/api/media/home/intro/teste.png', alt: 'Logo' },
          imagePosition: 'top',
          imageWidth: 'sm',
        })}
        ctx={{ first: true, repo: {} as never }}
      />,
    );
    expect(container.querySelector('.max-w-xs')).toBeInTheDocument();

    rerender(
      <Intro
        section={secao({
          image: { src: '/api/media/home/intro/teste.png', alt: 'Logo' },
          imagePosition: 'bottom',
        })}
        ctx={{ first: true, repo: {} as never }}
      />,
    );
    expect(screen.getByRole('img', { name: 'Logo' })).toBeInTheDocument();
  });
});

describe('RichText', () => {
  it('renderiza o corpo com a tipografia de prosa do tema', () => {
    const { container } = render(
      <RichText
        section={{ type: 'rich-text', body: '<p>Nota de contexto</p>' } as never}
        ctx={{ first: false, repo: {} as never }}
      />,
    );
    expect(screen.getByText('Nota de contexto')).toBeInTheDocument();
    expect(container.querySelector('.prose-memo')).toBeTruthy();
  });
});

describe('SectionTitle', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const secao = (patch = {}): any => ({ type: 'section-title', title: 'Audiovisual', ...patch });

  it('abre o bloco temático com o título', () => {
    render(<SectionTitle section={secao()} ctx={{ first: false, repo: {} as never }} />);
    expect(screen.getByRole('heading', { name: 'Audiovisual' })).toBeInTheDocument();
  });

  it('mostra o subtítulo quando há', () => {
    render(
      <SectionTitle section={secao({ subtitle: 'Filmes e registros' })} ctx={{ first: false, repo: {} as never }} />,
    );
    expect(screen.getByText('Filmes e registros')).toBeInTheDocument();
  });

  it('sem subtítulo, não deixa parágrafo vazio', () => {
    const { container } = render(<SectionTitle section={secao()} ctx={{ first: false, repo: {} as never }} />);
    expect(container.querySelectorAll('p')).toHaveLength(0);
  });
});

/* ══ Banner ═══════════════════════════════════════════════════════════ */

describe('Banner', () => {
  const imagem = { src: '/api/media/marca/campanha.png', alt: 'Campanha de 2026' };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const secao = (patch = {}): any => ({ type: 'banner', image: imagem, ...patch });

  it('exibe a arte com o texto alternativo da configuração', () => {
    render(<Banner section={secao()} ctx={{ first: false, repo: {} as never }} />);
    const img = screen.getByAltText('Campanha de 2026');
    expect(img).toHaveAttribute('src', imagem.src);
  });

  it('não recorta a arte aprovada — altura automática, sem proporção fixa', () => {
    render(<Banner section={secao()} ctx={{ first: false, repo: {} as never }} />);
    expect(screen.getByAltText('Campanha de 2026').className).toContain('h-auto');
  });

  it('sem destino, a arte não vira link', () => {
    const { container } = render(<Banner section={secao()} ctx={{ first: false, repo: {} as never }} />);
    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('com destino interno, envolve em link sem abrir nova aba', () => {
    render(<Banner section={secao({ href: '/c/campanhas' })} ctx={{ first: false, repo: {} as never }} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/c/campanhas');
    expect(link).not.toHaveAttribute('target');
  });

  it('destino externo abre em nova aba com rel de segurança', () => {
    render(
      <Banner
        section={secao({ href: 'https://exemplo.org', external: true })}
        ctx={{ first: false, repo: {} as never }}
      />,
    );
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('repassa as dimensões declaradas, para o navegador reservar o espaço', () => {
    render(
      <Banner
        section={secao({ image: { ...imagem, width: 1440, height: 400 } })}
        ctx={{ first: false, repo: {} as never }}
      />,
    );
    const img = screen.getByAltText('Campanha de 2026');
    expect(img).toHaveAttribute('width', '1440');
    expect(img).toHaveAttribute('height', '400');
  });
});

/* ══ Hero ═════════════════════════════════════════════════════════════ */

describe('Hero', () => {
  const ctx = { first: true, repo: {} as never };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const secao = (patch = {}): any => ({ type: 'hero', ...patch });

  it('quando em branco, não renderiza títulos ou subtítulos artificiais', async () => {
    const { container } = await renderAsync(Hero({ section: secao(), ctx }));
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(container.querySelector('p')).toBeNull();
  });

  it('o texto da seção é renderizado quando informado', async () => {
    await renderAsync(Hero({ section: secao({ title: 'Arquivo Público', subtitle: 'Memória do estado' }), ctx }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Arquivo Público');
    expect(screen.getByText('Memória do estado')).toBeInTheDocument();
  });

  it('mostra o badge quando declarado', async () => {
    await renderAsync(Hero({ section: secao({ badge: 'Centenário 1926-2026' }), ctx }));
    expect(screen.getByText('Centenário 1926-2026')).toBeInTheDocument();
  });

  it('a estrutura vem da skin: full-bleed ocupa a tela', async () => {
    tenant.getTenantSkin.mockResolvedValue(SKINS['museu-contemporaneo']);
    const { container } = await renderAsync(Hero({ section: secao(), ctx }));
    expect(container.querySelector('section')!.className).toContain('min-h-[60vh]');
  });

  it('a skin compacta cede espaço à busca', async () => {
    tenant.getTenantSkin.mockResolvedValue(SKINS['arquivo-publico']);
    const { container } = await renderAsync(Hero({ section: secao(), ctx }));
    const classe = container.querySelector('section')!.className;
    expect(classe).toContain('py-12');
    expect(classe).not.toContain('min-h-[60vh]');
  });

  it('a imagem de fundo é decorativa — fica fora da árvore de acessibilidade', async () => {
    const { container } = await renderAsync(
      Hero({ section: secao({ image: { src: '/fundo.jpg', alt: '' } }), ctx }),
    );
    const img = container.querySelector('img')!;
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('aria-hidden');
  });

  it('com imagem de fundo, o texto vira branco sobre véu escuro via variável de superfície', async () => {
    const { container } = await renderAsync(
      Hero({ section: secao({ title: 'Título no Banner', image: { src: '/fundo.jpg', alt: '' } }), ctx }),
    );
    const sectionEl = container.querySelector('section')!;
    expect(sectionEl.style.getPropertyValue('--surface-ink')).toBe('#ffffff');
    expect(screen.getByRole('heading', { level: 1 }).className).toContain('text-[color:var(--surface-ink)]');
  });

  it('com fundo sólido escuro sem foto, define tinta clara e fundo configurado', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero Vinho',
          background: { style: 'solid', color: '#8B1E24' },
          text: { textMode: 'auto' },
        }),
        ctx,
      }),
    );
    const sectionEl = container.querySelector('section')!;
    expect(sectionEl.style.getPropertyValue('--surface-ink')).toBe('#ffffff');
    expect(sectionEl.style.background).toMatch(/(#8B1E24|rgb\(139,\s*30,\s*36\))/i);
  });

  it('com fundo sólido claro sem foto, define tinta escura e fundo configurado', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero Creme',
          background: { style: 'solid', color: '#F0E0B0' },
          text: { textMode: 'auto' },
        }),
        ctx,
      }),
    );
    const sectionEl = container.querySelector('section')!;
    expect(sectionEl.style.getPropertyValue('--surface-ink')).toBe('#111827');
    expect(sectionEl.style.background).toMatch(/(#F0E0B0|rgb\(240,\s*224,\s*176\))/i);
  });

  it('com fundo ausente, renderiza o degradê de marca retrocompatível', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({ title: 'Hero Padrão' }),
        ctx,
      }),
    );
    const sectionEl = container.querySelector('section')!;
    expect(sectionEl.style.getPropertyValue('--surface-ink')).toBe('#111827');
    expect(sectionEl.style.background).toContain('linear-gradient');
  });

  it('sem imagem, não desenha véu nenhum', async () => {
    const { container } = await renderAsync(Hero({ section: secao(), ctx }));
    expect(container.querySelector('img')).toBeNull();
  });

  it('renderiza a chamada para ação quando declarada', async () => {
    await renderAsync(
      Hero({ section: secao({ cta: { label: 'Explorar o acervo', href: '/busca' } }), ctx }),
    );
    expect(screen.getByRole('link', { name: 'Explorar o acervo' })).toHaveAttribute('href', '/busca');
  });

  it('sem chamada declarada, não inventa botão', async () => {
    const { container } = await renderAsync(Hero({ section: secao(), ctx }));
    expect(container.querySelectorAll('a')).toHaveLength(0);
  });

  it('respeita a âncora declarada na seção', async () => {
    const { container } = await renderAsync(Hero({ section: secao({ id: 'topo' }), ctx }));
    expect(container.querySelector('section')).toHaveAttribute('id', 'topo');
  });

  it('alinhamento à esquerda vence o padrão centralizado da skin full-bleed', async () => {
    tenant.getTenantSkin.mockResolvedValue(SKINS['museu-contemporaneo']);
    const { container } = await renderAsync(Hero({ section: secao({ align: 'left' }), ctx }));
    expect(container.querySelector('.container-memo')!.className).not.toContain('text-center');
  });

  it('mantém as linhas do subtítulo alinhadas à esquerda mesmo quando o Hero está centralizado', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          align: 'center',
          title: 'TV Institucional',
          subtitle: '<p>A TV Institucional foi criada em 2013 para ampliar a atuação da instituição.</p>',
        }),
        ctx,
      }),
    );
    const subtitleEl = screen.getByText(/A TV Institucional/).closest('div.prose');
    expect(subtitleEl).toHaveClass('text-left');
  });

  it('renderiza badge customizado quando informado', async () => {
    await renderAsync(Hero({ section: secao({ badge: 'Centenário 1926-2026' }), ctx }));
    expect(screen.getByText('Centenário 1926-2026')).toBeInTheDocument();
  });

  it('oculta o badge quando showBadge for false', async () => {
    await renderAsync(Hero({ section: secao({ showBadge: false }), ctx }));
    expect(screen.queryByText(FALLBACK_CONFIG.institution.organization)).toBeNull();
  });

  it('renderiza botão secundário e botão primário simultaneamente', async () => {
    await renderAsync(
      Hero({
        section: secao({
          cta: { label: 'Explorar', href: '/busca' },
          secondaryCta: { label: 'Coleções', href: '/colecoes' },
        }),
        ctx,
      }),
    );
    expect(screen.getByRole('link', { name: /Explorar/ })).toHaveAttribute('href', '/busca');
    expect(screen.getByRole('link', { name: /Coleções/ })).toHaveAttribute('href', '/colecoes');
  });

  it('renderiza link externo no CTA com target _blank e rel', async () => {
    await renderAsync(
      Hero({
        section: secao({
          cta: { label: 'Portal Externo', href: 'https://exemplo.org', external: true },
        }),
        ctx,
      }),
    );
    const link = screen.getByRole('link', { name: /Portal Externo/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('renderiza barra de busca embutida quando showSearch for true', async () => {
    await renderAsync(
      Hero({
        section: secao({ showSearch: true, searchPlaceholder: 'Buscar documentos históricos...' }),
        ctx,
      }),
    );
    expect(screen.getByPlaceholderText('Buscar documentos históricos...')).toBeInTheDocument();
  });

  it('renderiza estatísticas em destaque quando informadas', async () => {
    await renderAsync(
      Hero({
        section: secao({
          stats: [
            { value: '50.000+', label: 'Itens Catalogados' },
            { value: '100 Anos', label: 'História' },
          ],
        }),
        ctx,
      }),
    );
    expect(screen.getByText('50.000+')).toBeInTheDocument();
    expect(screen.getByText('Itens Catalogados')).toBeInTheDocument();
    expect(screen.getByText('100 Anos')).toBeInTheDocument();
    expect(screen.getByText('História')).toBeInTheDocument();
  });

  it('renderiza imagem ao lado direito com classes de split layout e opacidade customizada', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'História Viva',
          image: { src: '/foto-split.jpg', alt: 'Fachada histórica' },
          imagePlacement: 'right',
          imageOpacity: 75,
          imageAspect: 'video',
          imageRadius: 'lg',
        }),
        ctx,
      }),
    );
    const img = screen.getByRole('img', { name: 'Fachada histórica' });
    expect(img).toHaveAttribute('src', '/foto-split.jpg');
    expect(container.querySelector('.grid')).toBeInTheDocument();
    const imgWrapper = img.closest('.backdrop-blur-xs');
    expect(imgWrapper).toHaveStyle({ opacity: '0.75' });
  });

  it('renderiza imagem ao lado esquerdo com ordenação de split correspondente', async () => {
    await renderAsync(
      Hero({
        section: secao({
          title: 'Arquivo Central',
          image: { src: '/foto-esquerda.jpg', alt: 'Arquivo' },
          imagePlacement: 'left',
          imageOpacity: 90,
        }),
        ctx,
      }),
    );
    const img = screen.getByRole('img', { name: 'Arquivo' });
    expect(img).toBeInTheDocument();
    const imgCol = img.closest('[class*="order-2 md:order-1"]');
    expect(imgCol).toBeInTheDocument();
    expect(imgCol).toHaveClass('hidden');
    expect(imgCol).toHaveClass('md:block');
  });

  it('aplica opacidade customizada na imagem de fundo', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero com Fundo',
          image: { src: '/fundo-custom.jpg', alt: '' },
          imagePlacement: 'background',
          imageOpacity: 40,
        }),
        ctx,
      }),
    );
    const img = container.querySelector('img')!;
    expect(img).toHaveStyle({ opacity: '0.4' });
  });

  it('por padrão não renderiza brilho aurora glow no hero', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero sem Glow',
          background: { style: 'auto' },
        }),
        ctx,
      }),
    );
    // Não deve conter a div com blur-3xl do glow
    const glowDiv = container.querySelector('.blur-3xl');
    expect(glowDiv).toBeNull();
  });

  it('renderiza brilho aurora glow quando explicitamente configurado com glow: true', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero com Glow',
          background: { style: 'auto', glow: true },
        }),
        ctx,
      }),
    );
    const glowDiv = container.querySelector('.blur-3xl');
    expect(glowDiv).toBeInTheDocument();
  });

  it('renderiza imagem ao lado sem moldura quando imageFrame for none', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero Ilustrado',
          image: { src: '/icon.svg', alt: 'Ícone' },
          imagePlacement: 'right',
          imageFrame: 'none',
        }),
        ctx,
      }),
    );
    const img = container.querySelector('img[alt="Ícone"]');
    expect(img).toBeInTheDocument();
    const imgWrapper = img?.parentElement;
    expect(imgWrapper?.className).not.toContain('border-[color:var(--surface-line)]');
    expect(imgWrapper?.className).not.toContain('shadow-2xl');
  });

  it('mantém o degradê de fundo mesmo quando possui imagem ao lado', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero com Degradê e Imagem ao Lado',
          image: { src: '/foto.png', alt: 'Foto lateral' },
          imagePlacement: 'right',
          background: {
            style: 'gradient',
            color: '#ffe28a',
            colorTo: '#d7c284',
            direction: 'to-br',
          },
        }),
        ctx,
      }),
    );
    const sectionEl = container.querySelector('section');
    expect(sectionEl?.style.background).toContain('linear-gradient');
    expect(sectionEl?.style.background).toContain('255, 226, 138');
    expect(container.querySelector('img[alt="Foto lateral"]')).toBeInTheDocument();
  });

  it('mantém o degradê de fundo mesmo quando possui imagem no fundo', async () => {
    const { container } = await renderAsync(
      Hero({
        section: secao({
          title: 'Hero com Degradê e Imagem de Fundo',
          image: { src: '/fundo.png', alt: 'Foto de fundo' },
          imagePlacement: 'background',
          imageOpacity: 50,
          background: {
            style: 'gradient',
            color: '#ffe28a',
            colorTo: '#d7c284',
            direction: 'to-b',
          },
        }),
        ctx,
      }),
    );
    const sectionEl = container.querySelector('section');
    expect(sectionEl?.style.background).toContain('linear-gradient');
    expect(sectionEl?.style.background).toContain('255, 226, 138');
    const img = container.querySelector('img[alt="Foto de fundo"]') as HTMLElement;
    expect(img).toBeInTheDocument();
    expect(img.style.opacity).toBe('0.5');
  });
});

/* ══ Highlights & CollectionDeck ═════════════════════════════════════ */

import { Highlights } from '@/components/home/sections/highlights';
import { CollectionDeck } from '@/components/home/collection-deck';

describe('Highlights — destaques com destino livre', () => {
  const cards = [
    {
      title: 'Parceiro A',
      description: 'Descrição do parceiro',
      href: 'https://exemplo.org/a',
      image: { src: '/logos/a.png', alt: 'Parceiro A' },
    },
    {
      title: 'Parceiro B',
      href: '/c/colecao-b',
      image: { src: '/logos/b.png', alt: 'Parceiro B' },
    },
  ];

  it('renderiza no modo padrão de cartão com artigos, títulos e botão Acessar', () => {
    render(
      <Highlights
        section={{
          type: 'highlights',
          title: 'Nossos Destaques',
          cards,
          cardStyle: 'card',
        }}
        ctx={{ first: false, repo: {} as never }}
      />,
    );

    expect(screen.getByText('Nossos Destaques')).toBeInTheDocument();
    expect(screen.getByText('Parceiro A')).toBeInTheDocument();
    expect(screen.getByText('Descrição do parceiro')).toBeInTheDocument();
    expect(screen.getAllByText('Acessar →')).toHaveLength(2);
  });

  it('renderiza no modo cover-only (Apenas Capa) sem botões "Acessar →" nem artigos de card', () => {
    const { container } = render(
      <Highlights
        section={{
          type: 'highlights',
          title: 'Marcas e Parceiros',
          cards,
          cardStyle: 'cover-only',
          columns: 6,
        }}
        ctx={{ first: false, repo: {} as never }}
      />,
    );

    expect(screen.getByText('Marcas e Parceiros')).toBeInTheDocument();
    expect(screen.queryByText('Acessar →')).toBeNull();
    // Não renderiza <article> de card
    expect(container.querySelectorAll('article')).toHaveLength(0);
    // Renderiza links diretos com aria-label
    const links = screen.getAllByRole('link');
    expect(links[0]).toHaveAttribute('href', 'https://exemplo.org/a');
    expect(links[0]).toHaveAttribute('aria-label', 'Parceiro A');
  });
});

describe('CollectionDeck — grade e carrossel de coleções', () => {
  const collections = [
    {
      id: '1',
      slug: 'colecao-1',
      title: 'Coleção Fotográfica',
      description: 'Acervo de fotos históricas',
      coverUrl: '/covers/foto.png',
      itemCount: 42,
      eyebrow: null,
    },
  ];

  it('renderiza no modo cover-only (Apenas Capa) com link limpo para a coleção', () => {
    const { container } = render(
      <CollectionDeck
        collections={collections}
        cardStyle="cover-only"
        label="Coleções em Destaque"
      />
    );

    expect(container.querySelectorAll('article')).toHaveLength(0);
    const link = screen.getByRole('link', { name: 'Coleção Fotográfica' });
    expect(link).toHaveAttribute('href', '/c/colecao-1');
  });
});

/* ══ PartnerGallery ═══════════════════════════════════════════════════ */

import { PartnerGallery } from '@/components/home/sections/partner-gallery';

describe('PartnerGallery — patrocinadores e clientes', () => {
  const logos = [
    {
      label: 'Empresa Alfa',
      href: 'https://empresaalfa.com.br',
      image: { src: '/logos/alfa.png', alt: 'Logo Empresa Alfa' },
    },
    {
      label: 'Empresa Beta',
      image: { src: '/logos/beta.png', alt: 'Logo Empresa Beta' },
    },
  ];

  it('renderiza os logos com link externo quando informado', () => {
    render(
      <PartnerGallery
        section={{
          type: 'partner-gallery',
          title: 'Nossos Patrocinadores',
          logos,
          itemStyle: 'clean',
        }}
        ctx={{ first: false, repo: {} as never }}
      />
    );

    expect(screen.getByText('Nossos Patrocinadores')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Empresa Alfa/i });
    expect(link).toHaveAttribute('href', 'https://empresaalfa.com.br');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('renderiza no modo monocromático (grayscale)', () => {
    const { container } = render(
      <PartnerGallery
        section={{
          type: 'partner-gallery',
          title: 'Clientes',
          logos,
          grayscale: true,
        }}
        ctx={{ first: false, repo: {} as never }}
      />
    );

    const img = container.querySelector('img')!;
    expect(img.className).toContain('grayscale');
  });
});

/* ══ ThemeCards ═══════════════════════════════════════════════════════ */

import { ThemeCards } from '@/components/home/sections/theme-cards';

describe('ThemeCards — cartões temáticos', () => {
  it('sem cartões, não renderiza nada', () => {
    const { container } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [],
        }}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renderiza selo, título serifado, descrição, ilustração decorativa e botão com seta', () => {
    const { container } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          title: 'Eixos Temáticos',
          cards: [
            {
              badge: 'Eixo 1',
              title: 'Memória e Sociedade',
              description: 'Histórico da participação social.',
              illustration: { src: '/illu/history.svg', alt: 'História' },
              button: { label: 'Conhecer acervo', href: '/busca' },
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Eixos Temáticos')).toBeInTheDocument();
    expect(screen.getByText('Eixo 1')).toBeInTheDocument();
    expect(screen.getByText('Memória e Sociedade')).toBeInTheDocument();
    expect(screen.getByText('Histórico da participação social.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Conhecer acervo/i })).toHaveAttribute('href', '/busca');

    // Ilustração decorativa é aria-hidden
    const illuWrapper = container.querySelector('[aria-hidden="true"] img');
    expect(illuWrapper).toBeInTheDocument();
  });

  it('com fundo sólido escuro, calcula tinta clara automaticamente', () => {
    const { container } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Escuro',
              background: { style: 'solid', color: '#8B1E24' },
              text: { textMode: 'auto' },
              button: { label: 'Ir', href: '/x' },
            },
          ],
        }}
      />
    );

    const article = container.querySelector('article')!;
    const styleAttr = (article.getAttribute('style') ?? '').toLowerCase();
    expect(styleAttr).toContain('--surface-ink: #ffffff');
    // Fundo sólido aplica gradiente suave
    expect(styleAttr).toMatch(/(#8b1e24|rgb\(139,\s*30,\s*36\))/i);
  });

  it('com fundo sólido claro, calcula tinta escura automaticamente', () => {
    const { container } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Claro',
              background: { style: 'solid', color: '#F8FAFC' },
              text: { textMode: 'auto' },
              button: { label: 'Ir', href: '/x' },
            },
          ],
        }}
      />
    );

    const article = container.querySelector('article')!;
    const styleAttr = article.getAttribute('style') ?? '';
    expect(styleAttr).toContain('--surface-ink: #111827');
  });

  it('com clickable: true (padrão), botão tem overlay que expande o clique para o cartão', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Clicável',
              button: { label: 'Acessar', href: '/destino' },
              clickable: true,
            },
          ],
        }}
      />
    );

    const link = screen.getByRole('link', { name: /Acessar/i });
    expect(link.className).toContain('after:absolute after:inset-0');
  });

  it('com clickable: false, botão não expande sobre o cartão todo', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Não Clicável Total',
              button: { label: 'Apenas Botão', href: '/destino' },
              clickable: false,
            },
          ],
        }}
      />
    );

    const link = screen.getByRole('link', { name: /Apenas Botão/i });
    expect(link.className).not.toContain('after:absolute after:inset-0');
  });

  it('com link externo no botão, adiciona target _blank e rel', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Externo',
              button: { label: 'Visitar Site', href: 'https://exemplo.org', external: true },
            },
          ],
        }}
      />
    );

    const link = screen.getByRole('link', { name: /Visitar Site/i });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });

  it('com imageLayout: side, posiciona imagem ao lado do texto sem sobreposição', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              badge: 'Eixo 2',
              title: 'Fundação Memória',
              description: 'Fotografias, depoimentos e marcos da construção democrática.',
              illustration: { src: '/images/logo-institucional.png', alt: 'Logo Institucional' },
              imageLayout: 'side',
              illustrationPosition: 'right',
              imageWidth: 'md',
              imageAlign: 'center',
              illustrationOpacity: 85,
              button: { label: 'Acessar registros', href: '/busca' },
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Fundação Memória')).toBeInTheDocument();
    expect(screen.getByText('Fotografias, depoimentos e marcos da construção democrática.')).toBeInTheDocument();

    const img = screen.getByRole('img', { hidden: true });
    expect(img).toHaveAttribute('src', '/images/logo-institucional.png');

    // Imagem está dentro de um container shrink-0 ao lado do texto
    const imgContainer = img.closest('.shrink-0');
    expect(imgContainer).toBeInTheDocument();
    expect(imgContainer).toHaveStyle({ opacity: '0.85' });

    // Coluna de texto é flex-1 min-w-0
    const textColumn = screen.getByText('Fundação Memória').closest('.flex-1');
    expect(textColumn).toHaveClass('min-w-0');
  });

  it('com imageLayout: side e illustrationPosition: left, inverte a ordem das colunas', () => {
    const { container } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Esquerda',
              illustration: { src: '/images/icon.png', alt: '' },
              imageLayout: 'side',
              illustrationPosition: 'left',
              imageAlign: 'start',
            },
          ],
        }}
      />
    );

    const row = container.querySelector('.flex-row-reverse');
    expect(row).toBeInTheDocument();
    expect(row).toHaveClass('items-start');
  });

  it('com imageLayout: top, posiciona a ilustração no topo acima do título e descrição', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              badge: 'Eixo Destaque',
              title: 'Card com Arte no Topo',
              description: 'Descrição completa abaixo da arte.',
              illustration: { src: '/images/top-art.png', alt: 'Arte Topo' },
              imageLayout: 'top',
              button: { label: 'Acessar', href: '/busca' },
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Card com Arte no Topo')).toBeInTheDocument();
    const img = screen.getByRole('img', { hidden: true });
    expect(img).toHaveAttribute('src', '/images/top-art.png');
    expect(img.className).toContain('max-h-[100px]');
  });

  it('com imageLayout: bottom, posiciona a ilustração no rodapé antes do botão', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card com Arte no Rodapé',
              illustration: { src: '/images/bottom-art.png', alt: 'Arte Rodapé' },
              imageLayout: 'bottom',
              button: { label: 'Acessar', href: '/busca' },
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Card com Arte no Rodapé')).toBeInTheDocument();
    const img = screen.getByRole('img', { hidden: true });
    expect(img).toHaveAttribute('src', '/images/bottom-art.png');
  });

  it('com imageWidth: lg e xl, aplica classes de largura e altura ampliadas', () => {
    const { rerender } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card com Arte Larga',
              illustration: { src: '/images/art.png', alt: 'Arte Larga' },
              imageLayout: 'side',
              imageWidth: 'lg',
            },
          ],
        }}
      />
    );

    let img = screen.getByRole('img', { hidden: true });
    expect(img.className).toContain('max-h-[135px]');
    expect(img.closest('.shrink-0')?.className).toContain('w-[40%]');

    rerender(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card com Arte Extra Grande',
              illustration: { src: '/images/art.png', alt: 'Arte Extra Grande' },
              imageLayout: 'side',
              imageWidth: 'xl',
            },
          ],
        }}
      />
    );

    img = screen.getByRole('img', { hidden: true });
    expect(img.className).toContain('max-h-[160px]');
    expect(img.closest('.shrink-0')?.className).toContain('w-[46%]');
  });

  it('com imageLayout: top e imageWidth: lg, aplica proporção ampliada no topo', () => {
    render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Card Topo Grande',
              illustration: { src: '/images/top-lg.png', alt: 'Topo Grande' },
              imageLayout: 'top',
              imageWidth: 'lg',
            },
          ],
        }}
      />
    );

    const img = screen.getByRole('img', { hidden: true });
    expect(img.className).toContain('max-h-[130px]');
  });
});

/* ══ PersonCard & PeopleGrid ══════════════════════════════════════════ */

import { PersonCard } from '@/components/acervo/person-card';
import { PeopleGrid } from '@/components/home/sections/people-grid';

describe('PersonCard — cartão de personalidade', () => {
  it('sem foto, renderiza monograma com iniciais', () => {
    render(
      <PersonCard
        person={{
          id: '1',
          slug: 'francisco-sa',
          name: 'Francisco Sá Carneiro',
        }}
      />
    );

    expect(screen.getByText('FC')).toBeInTheDocument();
    expect(screen.getByText('Francisco Sá Carneiro')).toBeInTheDocument();
  });

  it('com foto, renderiza a imagem com enquadramento', () => {
    const { container } = render(
      <PersonCard
        person={{
          id: '2',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          coverUrl: '/fotos/personalidade.jpg',
        }}
      />
    );

    const img = container.querySelector('img')!;
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('alt', 'Personalidade Histórica');
  });

  it('renderiza cargo com cor customizada e período do mandato', () => {
    render(
      <PersonCard
        person={{
          id: '3',
          slug: 'tancredo-neves',
          name: 'Tancredo Neves',
          roles: [
            {
              id: 'r1',
              title: 'Presidente',
              period: '1985',
              color: '#8B1E24',
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Presidente')).toBeInTheDocument();
    expect(screen.getByText('1985')).toBeInTheDocument();
  });

  it('renderiza nos estilos portrait e minimal', () => {
    const person = {
      id: '4',
      slug: 'luiz-carlos-prestes',
      name: 'Luiz Carlos Prestes',
      role: 'Secretário Geral',
    };

    const { rerender } = render(<PersonCard person={person} cardStyle="portrait" />);
    expect(screen.getByText('Luiz Carlos Prestes')).toBeInTheDocument();

    rerender(<PersonCard person={person} cardStyle="minimal" />);
    expect(screen.getByText('Secretário Geral')).toBeInTheDocument();
  });

  it('limpa tags HTML da biografia para exibir texto limpo', () => {
    render(
      <PersonCard
        person={{
          id: '5',
          slug: 'carlos-siqueira',
          name: 'Carlos Siqueira',
          biography: '<p>Carlos Roberto Siqueira de Barros, <strong>advogado</strong> com especialização.</p>',
        }}
      />
    );

    expect(screen.queryByText(/<p>/)).not.toBeInTheDocument();
    expect(screen.getByText('Carlos Roberto Siqueira de Barros, advogado com especialização.')).toBeInTheDocument();
  });

  it('exibe apenas os cargos especificados em visibleRoleTitles, ocultando os demais', () => {
    render(
      <PersonCard
        person={{
          id: '6',
          slug: 'figura-historica',
          name: 'Figura Histórica',
          roles: [
            { id: 'r1', title: 'Diretor Geral', period: 'desde 2025' },
            { id: 'r2', title: 'Presidente Nacional', period: '2014 a 2025' },
            { id: 'r3', title: 'Diretor Geral', period: '2007 a 2014' },
          ],
        }}
        visibleRoleTitles={['Presidente Nacional']}
      />
    );

    expect(screen.getByText('Presidente Nacional')).toBeInTheDocument();
    expect(screen.getByText('2014 a 2025')).toBeInTheDocument();
    expect(screen.queryByText('Diretor Geral')).not.toBeInTheDocument();
    expect(screen.queryByText('desde 2025')).not.toBeInTheDocument();
  });

  it('aplica line-clamp-4 por padrão e customizado via descriptionLines', () => {
    const { container, rerender } = render(
      <PersonCard
        person={{
          id: '7',
          slug: 'carlos-siqueira',
          name: 'Carlos Siqueira',
          biography: 'Biografia longa com várias linhas de detalhes históricos e políticos.',
        }}
      />
    );

    const pDefault = container.querySelector('p.line-clamp-4');
    expect(pDefault).toBeInTheDocument();

    rerender(
      <PersonCard
        person={{
          id: '7',
          slug: 'carlos-siqueira',
          name: 'Carlos Siqueira',
          biography: 'Biografia longa com várias linhas de detalhes históricos e políticos.',
        }}
        descriptionLines={6}
      />
    );

    const p6 = container.querySelector('p.line-clamp-6');
    expect(p6).toBeInTheDocument();
  });
});

describe('PeopleGrid — grade de pessoas', () => {
  it('sem pessoas devolvidas pelo repositório, não renderiza nada', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([]),
    };

    const el = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria',
      },
      ctx: { first: false, repo: repo as never },
    });

    expect(el).toBeNull();
  });

  it('em modo rascunho sem pessoas selecionadas, renderiza título e aviso de rascunho', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria dos Presidentes Nacionais da Instituição',
        description: 'Conheça os líderes da nossa história',
      },
      ctx: { first: false, repo: repo as never, isDraft: true },
    });

    render(result as React.ReactElement);

    expect(screen.getByText('Galeria dos Presidentes Nacionais da Instituição')).toBeInTheDocument();
    expect(screen.getByText('Conheça os líderes da nossa história')).toBeInTheDocument();
    expect(screen.getByText('Grade de pessoas (em rascunho)')).toBeInTheDocument();
  });

  it('renderiza título, descrição e os cartões consultados no repositório', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: '1',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [{ id: 'r1', title: 'Governador', period: '1963-1964', color: '#1E293B', position: 1 }],
          itemCount: 42,
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Lideranças Históricas',
        description: 'Exposição de presidentes e governadores',
        roleTitles: ['Governador'],
      },
      ctx: { first: false, repo: repo as never },
    });

    render(result as React.ReactElement);

    expect(screen.getByText('Lideranças Históricas')).toBeInTheDocument();
    expect(screen.getByText('Exposição de presidentes e governadores')).toBeInTheDocument();
    expect(screen.getByText('Personalidade Histórica')).toBeInTheDocument();
    expect(screen.getByText('Governador')).toBeInTheDocument();
    expect(screen.getByText('1963-1964')).toBeInTheDocument();
    expect(screen.getByText('42 itens no acervo')).toBeInTheDocument();
    expect(repo.people).toHaveBeenCalledWith({
      roleTitles: ['Governador'],
      slugs: undefined,
      order: undefined,
      limit: undefined,
    });
  });

  it('renderiza título com quebra de linha por \\n ou <br/>', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: '1',
          slug: 'carlos-siqueira',
          name: 'Carlos Siqueira',
          roles: [{ id: 'r1', title: 'Presidente Nacional', period: '2014-atual', position: 1 }],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria dos Presidentes<br/>Nacionais da Instituição',
        slugs: ['carlos-siqueira'],
        align: 'center',
      },
      ctx: { first: false, repo: repo as never },
    });

    const { container } = render(result as React.ReactElement);
    const heading = container.querySelector('h2');
    expect(heading).toHaveClass('whitespace-pre-line');
    expect(heading?.querySelector('br')).toBeInTheDocument();
  });

  it('renderiza etiqueta (badge) no início quando informada e showBadge não for false', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: '1',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria',
        badge: 'Personalidades Notáveis',
        showBadge: true,
        slugs: ['personalidade-historica'],
      },
      ctx: { first: false, repo: repo as never },
    });

    render(result as React.ReactElement);
    expect(screen.getByText('Personalidades Notáveis')).toBeInTheDocument();
  });

  it('oculta a etiqueta quando showBadge for false mesmo com texto preenchido', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: '1',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria',
        badge: 'Personalidades Ocultas',
        showBadge: false,
        slugs: ['personalidade-historica'],
      },
      ctx: { first: false, repo: repo as never },
    });

    render(result as React.ReactElement);
    expect(screen.queryByText('Personalidades Ocultas')).not.toBeInTheDocument();
  });

  it('renderiza etiqueta centralizada quando align for center', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: '1',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria Central',
        badge: 'Equipe Histórica',
        align: 'center',
        slugs: ['personalidade-historica'],
      },
      ctx: { first: false, repo: repo as never },
    });

    const { container } = render(result as React.ReactElement);
    expect(screen.getByText('Equipe Histórica')).toBeInTheDocument();
    expect(container.querySelector('.text-center')).toBeTruthy();
  });

  it('em modo rascunho sem pessoas selecionadas, renderiza a etiqueta no início quando ativa', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria Vazia',
        badge: 'Em Construção',
        showBadge: true,
      },
      ctx: { first: false, repo: repo as never, isDraft: true },
    });

    render(result as React.ReactElement);
    expect(screen.getByText('Em Construção')).toBeInTheDocument();
    expect(screen.getByText('Grade de pessoas (em rascunho)')).toBeInTheDocument();
  });

  it('renderiza etiqueta como link quando badgeHref é informado', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: '1',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Galeria',
        badge: 'Ver Biografias',
        badgeHref: '/p',
        badgeIcon: 'users',
        badgeVariant: 'brand',
        showBadge: true,
        slugs: ['personalidade-historica'],
      },
      ctx: { first: false, repo: repo as never },
    });

    render(result as React.ReactElement);
    const link = screen.getByRole('link', { name: /Ver Biografias/ });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/p');
  });

  it('renderiza cartões no estilo horizontal ("deitado") com foto, nome e caixa de cargo/mandato', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: 'p-ronaldo',
          slug: 'ronaldo-lessa',
          name: 'Ronaldo Lessa',
          coverUrl: '/uploads/ronaldo.jpg',
          roles: [
            {
              id: 'r1',
              title: 'Governador',
              period: '1999 a 2006',
              color: '#DC2626',
            },
          ],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        title: 'Governadores',
        cardStyle: 'horizontal',
        showRole: true,
        showPeriod: true,
        slugs: ['ronaldo-lessa'],
      },
      ctx: { first: false, repo: repo as never },
    });

    const { container } = render(result as React.ReactElement);
    expect(screen.getByText('Ronaldo Lessa')).toBeInTheDocument();
    expect(screen.getByText('Governador')).toBeInTheDocument();
    expect(screen.getByText('1999 a 2006')).toBeInTheDocument();

    const link = container.querySelector('a[href="/p/ronaldo-lessa"]');
    expect(link).toHaveClass('flex-col', 'sm:flex-row');

    // Colunas padrão para horizontal é 2 (sm:grid-cols-2)
    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('sm:grid-cols-2');
  });

  it('permite configurar 1 coluna na grade de pessoas com estilo horizontal', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: 'p-ronaldo',
          slug: 'ronaldo-lessa',
          name: 'Ronaldo Lessa',
          roles: [{ id: 'r1', title: 'Governador', period: '1999 a 2006' }],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        cardStyle: 'horizontal',
        columns: 1,
        slugs: ['ronaldo-lessa'],
      },
      ctx: { first: false, repo: repo as never },
    });

    const { container } = render(result as React.ReactElement);
    const grid = container.querySelector('.grid');
    expect(grid).toHaveClass('grid-cols-1');
  });

  it('no estilo horizontal com rolesDisplay="primary", exibe apenas o mandato principal e indicador de extras', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: 'p-personalidade',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [
            { id: 'r1', title: 'Presidente Institucional', period: 'desde 2025' },
            { id: 'r2', title: 'Membro do Conselho', period: '2014 a 2025' },
            { id: 'r3', title: 'Presidente Institucional', period: '2007 a 2014' },
          ],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        cardStyle: 'horizontal',
        cardSize: 'compact',
        photoWidth: 'wide',
        rolesDisplay: 'primary',
        slugs: ['personalidade-historica'],
      },
      ctx: { first: false, repo: repo as never },
    });

    render(result as React.ReactElement);
    expect(screen.getByText('Presidente Institucional')).toBeInTheDocument();
    expect(screen.getByText('desde 2025')).toBeInTheDocument();
    expect(screen.getByText('+ 2 outros mandatos')).toBeInTheDocument();
  });

  it('no estilo horizontal com rolesDisplay="all", exibe todos os mandatos em grade compacta', async () => {
    const repo = {
      people: vi.fn().mockResolvedValue([
        {
          id: 'p-personalidade',
          slug: 'personalidade-historica',
          name: 'Personalidade Histórica',
          roles: [
            { id: 'r1', title: 'Presidente Institucional', period: 'desde 2025' },
            { id: 'r2', title: 'Membro do Conselho', period: '2014 a 2025' },
          ],
        },
      ]),
    };

    const result = await PeopleGrid({
      section: {
        type: 'people-grid',
        cardStyle: 'horizontal',
        rolesDisplay: 'all',
        slugs: ['personalidade-historica'],
      },
      ctx: { first: false, repo: repo as never },
    });

    render(result as React.ReactElement);
    expect(screen.getByText('Presidente Institucional')).toBeInTheDocument();
    expect(screen.getByText('Membro do Conselho')).toBeInTheDocument();
  });
});

/* ══ NavigationBar ═══════════════════════════════════════════════════ */

describe('NavigationBar — barra de navegação customizada', () => {
  it('renderiza logo customizada enviada pelo usuário quando logoUrl é informada', async () => {
    const result = await NavigationBar({
      section: {
        type: 'navigation-bar',
        showLogo: true,
        logoUrl: '/api/media/home/logos/minha-logo.webp',
        items: [{ label: 'Início', href: '/' }, { label: 'Acervo', href: '/busca' }],
      },
      ctx: { first: false, repo: {} as never },
    });

    const { container } = render(result as React.ReactElement);
    const customImgs = container.querySelectorAll('img[src="/api/media/home/logos/minha-logo.webp"]');
    expect(customImgs.length).toBeGreaterThan(0);
    expect(screen.getByText('Início')).toBeInTheDocument();
    expect(screen.getByText('Acervo')).toBeInTheDocument();
  });

  it('usa o fallback da logo institucional quando logoUrl não é informada', async () => {
    const result = await NavigationBar({
      section: {
        type: 'navigation-bar',
        showLogo: true,
        items: [{ label: 'Início', href: '/' }],
      },
      ctx: { first: false, repo: {} as never },
    });

    const { container } = render(result as React.ReactElement);
    expect(container.querySelector('img[src*="minha-logo"]')).toBeNull();
    expect(screen.getByText('Início')).toBeInTheDocument();
  });

  it('não renderiza nenhuma logo quando showLogo for false', async () => {
    const { container } = render(
      (await NavigationBar({
        section: {
          type: 'navigation-bar',
          showLogo: false,
          logoUrl: '/api/media/home/logos/minha-logo.webp',
          items: [{ label: 'Início', href: '/' }],
        },
        ctx: { first: false, repo: {} as never },
      })) as React.ReactElement,
    );

    const customImgs = container.querySelectorAll('img[src="/api/media/home/logos/minha-logo.webp"]');
    expect(customImgs.length).toBe(0);
  });
});

describe('ThemeCards — responsividade mobile', () => {
  it('mantém flex-col no celular quando mobileLayout="stack" mesmo com illustrationPosition="left"', () => {
    const { container } = render(
      <ThemeCards
        section={{
          type: 'theme-cards',
          cards: [
            {
              title: 'Memória Regional',
              imageLayout: 'side',
              mobileLayout: 'stack',
              illustrationPosition: 'left',
              illustration: { src: '/api/media/mapa.png', alt: 'Mapa' },
              button: { label: 'Explorar', href: '/g/regional' },
            },
          ],
        }}
      />,
    );

    const card = container.querySelector('[data-testid="theme-card"]');
    const flexLayout = card?.querySelector('.sm\\:flex-row-reverse');
    expect(flexLayout).toBeTruthy();
    expect(flexLayout?.className).toContain('flex-col');
    expect(flexLayout?.className).not.toMatch(/(?<![:\w-])flex-row-reverse/);
  });
});






