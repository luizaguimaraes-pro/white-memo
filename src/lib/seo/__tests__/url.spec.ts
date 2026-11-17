// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

const headersMock = vi.fn();

vi.mock('next/headers', () => ({
  headers: () => headersMock(),
}));

import {
  isPublicHttpUrl,
  resolvePublicBaseUrl,
  toAbsoluteUrl,
  buildCleanRedirectQuery,
} from '../url';

describe('SEO URL Core (url.ts)', () => {
  beforeEach(() => {
    headersMock.mockReset();
  });

  it('rejeita IPs crus e localhost como URL pública canônica', () => {
    expect(isPublicHttpUrl('http://84.247.172.245:3010')).toBe(false);
    expect(isPublicHttpUrl('http://localhost:3000')).toBe(false);
    expect(isPublicHttpUrl('http://127.0.0.1:3010')).toBe(false);
    expect(isPublicHttpUrl('https://memoria.fjmangabeira.org.br')).toBe(true);
    expect(isPublicHttpUrl('https://memo.prolab.inf.br/')).toBe(true);
  });

  it('prioriza domínio público real da requisição quando institution.url é um IP:porta', async () => {
    headersMock.mockResolvedValue(
      new Headers({
        'x-forwarded-host': 'memo.prolab.inf.br',
        'x-forwarded-proto': 'https',
      }),
    );

    const resolved = await resolvePublicBaseUrl('http://84.247.172.245:3010');
    expect(resolved).toBe('https://memo.prolab.inf.br');
  });

  it('força https em domínio público padrão mesmo quando proxy interno repassa x-forwarded-proto=http', async () => {
    headersMock.mockResolvedValue(
      new Headers({
        host: 'memo.prolab.inf.br',
        'x-forwarded-proto': 'http',
      }),
    );

    const resolved = await resolvePublicBaseUrl('http://84.247.172.245:3010');
    expect(resolved).toBe('https://memo.prolab.inf.br');
  });

  it('usa institution.url quando ela já aponta para um domínio público válido', async () => {
    headersMock.mockResolvedValue(
      new Headers({
        host: 'memo.prolab.inf.br',
      }),
    );

    const resolved = await resolvePublicBaseUrl('https://memoria.fjmangabeira.org.br/');
    expect(resolved).toBe('https://memoria.fjmangabeira.org.br');
  });

  it('converte caminhos relativos em URLs absolutas com toAbsoluteUrl', () => {
    expect(toAbsoluteUrl('/api/uploads/foto.jpg', 'https://memo.prolab.inf.br/')).toBe(
      'https://memo.prolab.inf.br/api/uploads/foto.jpg',
    );
    expect(toAbsoluteUrl('https://cdn.exemplo.org/img.png', 'https://memo.prolab.inf.br')).toBe(
      'https://cdn.exemplo.org/img.png',
    );
  });

  it('remove parâmetros legados de rastreamento V1 durante redirects 308', () => {
    const qs = buildCleanRedirectQuery(
      {
        personalityId: 'cmlayez6q001bd98fllhfhlwr',
        from: 'collection_123',
        groupId: 'cms4yzllx003g01mkf729rmgu',
        utm_source: 'google',
        fileId: 'file-1',
        pagina: '2',
      },
      new Set(['fileId', 'pagina']),
    );
    expect(qs).toBe('fileId=file-1&pagina=2');

    const emptyQs = buildCleanRedirectQuery(
      {
        personalityId: 'cmlayez6q001bd98fllhfhlwr',
        from: 'gallery_psb',
      },
      new Set(['fileId', 'pagina']),
    );
    expect(emptyQs).toBe('');
  });
});
