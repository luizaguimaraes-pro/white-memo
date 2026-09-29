// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('next/image', () => ({
  default: ({ priority: _priority, ...props }: Record<string, unknown>) =>
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img {...(props as React.ComponentProps<'img'>)} />,
}));

const tenant = vi.hoisted(() => ({ getTenantConfig: vi.fn() }));
vi.mock('@/lib/brand/tenant', () => tenant);

import { Logo } from '@/components/logo';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import type { MemoriaConfig } from '@/lib/brand/contract';

function configura(patch: Partial<MemoriaConfig> = {}) {
  const config = { ...structuredClone(FALLBACK_CONFIG), ...patch };
  tenant.getTenantConfig.mockResolvedValue(config);
  return config;
}

async function renderLogo(props: Parameters<typeof Logo>[0] = {}) {
  return render((await Logo(props)) as React.ReactElement);
}

beforeEach(() => {
  vi.clearAllMocks();
  configura();
});

describe('Logo — sem arquivo configurado', () => {
  it('compõe um lockup tipográfico, nunca um espaço vazio', async () => {
    const config = configura();
    await renderLogo();
    expect(screen.getByText(config.institution.name)).toBeInTheDocument();
    expect(screen.getByText(config.institution.organization)).toBeInTheDocument();
  });

  it('desenha as iniciais da instituição no símbolo', async () => {
    configura({
      institution: { ...FALLBACK_CONFIG.institution, name: 'Arquivo Público Estadual' },
    });
    await renderLogo();
    expect(screen.getByText('AP')).toBeInTheDocument();
  });

  it('as iniciais ignoram preposições — "Centro de Memória" vira CM, não CD', async () => {
    configura({ institution: { ...FALLBACK_CONFIG.institution, name: 'Centro de Memória' } });
    await renderLogo();
    expect(screen.getByText('CM')).toBeInTheDocument();
  });

  it('nome de uma palavra só rende uma inicial', async () => {
    configura({ institution: { ...FALLBACK_CONFIG.institution, name: 'Memorial' } });
    await renderLogo();
    expect(screen.getByText('M')).toBeInTheDocument();
  });

  it('no modo compacto usa o nome curto e esconde a mantenedora', async () => {
    const config = configura({
      institution: { ...FALLBACK_CONFIG.institution, name: 'Nome longo', shortName: 'Curto' },
    });
    await renderLogo({ compact: true });
    expect(screen.getByText('Curto')).toBeInTheDocument();
    expect(screen.queryByText(config.institution.organization)).not.toBeInTheDocument();
  });

  it('o texto trunca — nome comprido não empurra o cabeçalho para fora da tela', async () => {
    const { container } = await renderLogo();
    expect(container.querySelector('.truncate')).toBeTruthy();
    expect(container.querySelector('.min-w-0')).toBeTruthy();
  });

  it('sobre a cor de marca, o texto usa o token de contraste da ação', async () => {
    const { container } = await renderLogo({ tone: 'on-action' });
    expect(container.innerHTML).toContain('text-on-action');
  });
});

describe('Logo — com símbolo configurado', () => {
  it('exibe o símbolo em vez das iniciais', async () => {
    configura({
      brand: { ...FALLBACK_CONFIG.brand, logo: { mark: { src: '/api/media/marca/mark.png', alt: 'Símbolo' } } },
    });
    await renderLogo();
    expect(screen.getByAltText('Símbolo')).toHaveAttribute('src', '/api/media/marca/mark.png');
  });

  it('símbolo sem texto alternativo cai no nome da instituição', async () => {
    const config = configura({
      brand: { ...FALLBACK_CONFIG.brand, logo: { mark: { src: '/mark.png', alt: '' } } },
    });
    await renderLogo();
    expect(screen.getByAltText(config.institution.name)).toBeInTheDocument();
  });
});

describe('Logo — com logotipo completo', () => {
  it('usa o arquivo do cabeçalho, com as dimensões declaradas', async () => {
    configura({
      brand: {
        ...FALLBACK_CONFIG.brand,
        logo: { header: { src: '/logo.svg', alt: 'Arquivo Público', width: 240, height: 60 } },
      },
    });
    await renderLogo();
    const img = screen.getByAltText('Arquivo Público');
    expect(img).toHaveAttribute('width', '240');
    expect(img).toHaveAttribute('height', '60');
  });

  it('sem dimensões declaradas, aplica um padrão em vez de deixar a imagem sem reserva', async () => {
    configura({
      brand: { ...FALLBACK_CONFIG.brand, logo: { header: { src: '/logo.svg', alt: 'Marca' } } },
    });
    await renderLogo();
    const img = screen.getByAltText('Marca');
    expect(img).toHaveAttribute('width', '600');
    expect(img).toHaveAttribute('height', '160');
  });

  it('sobre fundo escuro, prefere a versão para fundo escuro', async () => {
    configura({
      brand: {
        ...FALLBACK_CONFIG.brand,
        logo: {
          header: { src: '/logo-claro.svg', alt: 'Marca clara' },
          headerDark: { src: '/logo-escuro.svg', alt: 'Marca escura' },
        },
      },
    });
    await renderLogo({ tone: 'on-action' });
    expect(screen.getByAltText('Marca escura')).toHaveAttribute('src', '/logo-escuro.svg');
  });

  it('sem versão para fundo escuro, reaproveita a do cabeçalho', async () => {
    configura({
      brand: { ...FALLBACK_CONFIG.brand, logo: { header: { src: '/logo.svg', alt: 'Marca' } } },
    });
    await renderLogo({ tone: 'on-action' });
    expect(screen.getByAltText('Marca')).toHaveAttribute('src', '/logo.svg');
  });

  it('o texto alternativo é obrigatório no contrato e chega ao HTML', async () => {
    configura({
      brand: { ...FALLBACK_CONFIG.brand, logo: { header: { src: '/logo.svg', alt: 'Centro de Memória' } } },
    });
    await renderLogo();
    expect(screen.getByRole('img', { name: 'Centro de Memória' })).toBeInTheDocument();
  });
});
