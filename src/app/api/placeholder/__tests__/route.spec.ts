import { describe, it, expect, vi, beforeEach } from 'vitest';

const tenant = vi.hoisted(() => ({
  getTenantConfig: vi.fn(),
  getTenantTheme: vi.fn(),
  getTenantVocabulary: vi.fn(),
  getTenantSkin: vi.fn(),
}));
vi.mock('@/lib/brand/tenant', () => tenant);

import { GET, dynamic } from '../route';
import { compileTheme } from '@/lib/brand/compile';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import type { Appearance } from '@/lib/brand/contract';

function prepara(appearance: Appearance = 'light') {
  const config = { ...structuredClone(FALLBACK_CONFIG), appearance };
  tenant.getTenantConfig.mockResolvedValue(config);
  tenant.getTenantTheme.mockResolvedValue(compileTheme(config));
  return config;
}

const chamar = (query = '') =>
  GET(new Request(`http://localhost:3000/api/placeholder${query}`));

beforeEach(() => {
  vi.clearAllMocks();
  prepara();
});

describe('GET /api/placeholder', () => {
  it('não é estática — force-static descartaria a query e o título chegaria vazio', () => {
    expect(dynamic).toBe('force-dynamic');
  });

  it('devolve SVG com o cabeçalho e o cache corretos', async () => {
    const resposta = await chamar('?t=Ata&k=DOCUMENTO&v=abc');
    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('Content-Type')).toBe('image/svg+xml; charset=utf-8');
    expect(resposta.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    await expect(resposta.text()).resolves.toMatch(/^<svg /);
  });

  it('usa o título como rótulo acessível da imagem', async () => {
    const svg = await (await chamar('?t=Ata%20da%20sess%C3%A3o')).text();
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Ata da sessão"');
  });

  it('sem título, cai no nome curto da instituição — nunca um retângulo anônimo', async () => {
    const config = prepara();
    const svg = await (await chamar()).text();
    expect(svg).toContain(`aria-label="${config.institution.shortName}"`);
  });

  it('escapa o título — o parâmetro é entrada de quem monta a URL', async () => {
    const hostil = '"><script>alert(1)</script>';
    const svg = await (await chamar(`?t=${encodeURIComponent(hostil)}`)).text();
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).toContain('&quot;&gt;');
  });

  it('escapa apóstrofo e e-comercial sem quebrar o XML', async () => {
    const svg = await (await chamar(`?t=${encodeURIComponent(`Ata & Ata's`)}`)).text();
    expect(svg).toContain('&amp;');
    expect(svg).toContain('&apos;');
  });

  it.each([
    ['DOCUMENTO', /<rect x="146"/],
    ['LIVRO', /<line x1="200"/],
    ['IMAGEM', /<circle cx="242"/],
    ['VIDEO', /<path d="M184 106/],
    ['AUDIO', /<rect x="104"/],
  ])('desenha o glifo próprio de %s', async (kind, marca) => {
    const svg = await (await chamar(`?k=${kind}`)).text();
    expect(svg).toMatch(marca);
  });

  it('aceita o tipo em caixa baixa', async () => {
    const maiuscula = await (await chamar('?k=VIDEO')).text();
    const minuscula = await (await chamar('?k=video')).text();
    expect(minuscula).toBe(maiuscula);
  });

  it('tipo desconhecido cai no glifo de documento em vez de gerar cartão vazio', async () => {
    const desconhecido = await (await chamar('?k=PARTITURA')).text();
    const documento = await (await chamar('?k=DOCUMENTO')).text();
    expect(desconhecido).toBe(documento);
  });

  it('pinta com a paleta clara quando a instalação é clara', async () => {
    const config = prepara('light');
    const tema = compileTheme(config);
    const svg = await (await chamar('?k=IMAGEM')).text();
    expect(svg).toContain(`--c-top:${tema.neutralScale[50]}`);
    expect(svg).toContain(`--c-brand:${tema.brandScale[600]}`);
    expect(svg).not.toContain('prefers-color-scheme');
  });

  it('pinta com a paleta escura quando a instalação é escura', async () => {
    const config = prepara('dark');
    const tema = compileTheme(config);
    const svg = await (await chamar('?k=IMAGEM')).text();
    // Sem isto, uma página escura exibia cartões luminosos no meio do acervo.
    expect(svg).toContain(`--c-top:${tema.neutralScale[900]}`);
    expect(svg).toContain(`--c-brand:${tema.brandScale[400]}`);
    expect(svg).not.toContain('prefers-color-scheme');
  });

  it('em "system" embute as duas paletas e deixa a escolha para o arquivo', async () => {
    const config = prepara('system');
    const tema = compileTheme(config);
    const svg = await (await chamar('?k=IMAGEM')).text();
    expect(svg).toContain('@media (prefers-color-scheme:dark)');
    expect(svg).toContain(`--c-top:${tema.neutralScale[50]}`);
    expect(svg).toContain(`--c-top:${tema.neutralScale[900]}`);
  });

  it('sem aparência declarada, comporta-se como clara', async () => {
    const config = structuredClone(FALLBACK_CONFIG);
    delete (config as { appearance?: unknown }).appearance;
    tenant.getTenantConfig.mockResolvedValue(config);
    tenant.getTenantTheme.mockResolvedValue(compileTheme(config));
    const svg = await (await chamar()).text();
    expect(svg).not.toContain('prefers-color-scheme');
  });

  it('os glifos apontam para variáveis CSS — a paleta troca sem redesenhar a forma', async () => {
    const svg = await (await chamar('?k=VIDEO')).text();
    expect(svg).toContain('var(--c-brand)');
    expect(svg).toContain('var(--c-accent)');
  });

  it('a arte muda quando a marca do cliente muda', async () => {
    const antes = await (await chamar('?k=IMAGEM')).text();
    const outra = { ...structuredClone(FALLBACK_CONFIG), brand: { primary: '#8B0000' } };
    tenant.getTenantConfig.mockResolvedValue(outra);
    tenant.getTenantTheme.mockResolvedValue(compileTheme(outra));
    expect(await (await chamar('?k=IMAGEM')).text()).not.toBe(antes);
  });

  it('declara dimensões fixas e viewBox — a capa entra em qualquer cartão', async () => {
    const svg = await (await chamar()).text();
    expect(svg).toContain('viewBox="0 0 400 300"');
    expect(svg).toContain('width="400"');
    expect(svg).toContain('height="300"');
  });
});
