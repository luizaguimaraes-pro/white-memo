import { describe, it, expect, vi, beforeEach } from 'vitest';

const tenant = vi.hoisted(() => ({
  getTenantTheme: vi.fn().mockResolvedValue({ hash: 'abc123' }),
  getTenantConfig: vi.fn(),
  getTenantVocabulary: vi.fn(),
  getTenantSkin: vi.fn(),
}));
vi.mock('@/lib/brand/tenant', () => tenant);

import { placeholderFor, coverFor } from '@/lib/placeholder';

beforeEach(() => {
  vi.clearAllMocks();
  tenant.getTenantTheme.mockResolvedValue({ hash: 'abc123' });
});

describe('placeholderFor', () => {
  it('monta a URL com título, tipo e impressão digital do tema', async () => {
    const url = new URL(await placeholderFor('Ata da sessão', 'DOCUMENTO'), 'http://local');
    expect(url.pathname).toBe('/api/placeholder');
    expect(url.searchParams.get('t')).toBe('Ata da sessão');
    expect(url.searchParams.get('k')).toBe('DOCUMENTO');
    expect(url.searchParams.get('v')).toBe('abc123');
  });

  it('usa DOCUMENTO como tipo padrão', async () => {
    const url = new URL(await placeholderFor('Sem tipo'), 'http://local');
    expect(url.searchParams.get('k')).toBe('DOCUMENTO');
  });

  it('escapa título com caractere especial em vez de quebrar a URL', async () => {
    const url = await placeholderFor('Relatório 1964 & 1968 / "final"', 'IMAGEM');
    expect(url).not.toMatch(/[ "]/);
    expect(new URL(url, 'http://local').searchParams.get('t')).toBe('Relatório 1964 & 1968 / "final"');
  });

  it('a impressão digital muda com o tema — é o que invalida o cache imutável', async () => {
    const antes = await placeholderFor('Item', 'IMAGEM');
    tenant.getTenantTheme.mockResolvedValue({ hash: 'zzz999' });
    expect(await placeholderFor('Item', 'IMAGEM')).not.toBe(antes);
  });

  it('a URL não é gravável no banco por decisão — depende do tema em tempo de render', async () => {
    // Guarda-chuva: se a assinatura deixar de ser assíncrona, a capa terá
    // virado dado congelado e o rebranding passa a exigir reescrever o acervo.
    expect(placeholderFor('x')).toBeInstanceOf(Promise);
  });
});

describe('coverFor', () => {
  it('usa a capa real quando existe, sem consultar o tema', async () => {
    await expect(coverFor('/api/media/acervos/capa.png', 'Título')).resolves.toBe(
      '/api/media/acervos/capa.png',
    );
    expect(tenant.getTenantTheme).not.toHaveBeenCalled();
  });

  it('gera a arte na marca do cliente quando não há capa', async () => {
    await expect(coverFor(null, 'Título', 'VIDEO')).resolves.toContain('/api/placeholder?');
    await expect(coverFor(undefined, 'Título')).resolves.toContain('/api/placeholder?');
  });

  it('gera a arte na marca do cliente quando a URL é vazia ou aponta para um documento não-imagem', async () => {
    await expect(coverFor('', 'Título')).resolves.toContain('/api/placeholder?');
    await expect(coverFor('/api/media/acervos/documento.pdf', 'Título', 'DOCUMENTO')).resolves.toContain('/api/placeholder?');
    await expect(coverFor('/api/media/acervos/ata.docx', 'Título', 'DOCUMENTO')).resolves.toContain('/api/placeholder?');
  });
});
