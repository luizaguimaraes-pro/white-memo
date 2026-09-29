import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/brand/tenant', () => ({
  getTenantConfig: vi.fn().mockResolvedValue({
    institution: { url: 'https://memoria.exemplo.org' },
  }),
}));

import robots from '@/app/robots';

describe('robots', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('retorna regras permitindo rastreamento público e de mídias para robôs do Google', async () => {
    const config = await robots();

    expect(config.sitemap).toBe('https://memoria.exemplo.org/sitemap.xml');
    expect(config.host).toBe('https://memoria.exemplo.org');

    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    expect(rules.length).toBeGreaterThanOrEqual(2);

    const googleRule = rules.find(
      (r) =>
        Array.isArray(r.userAgent) &&
        r.userAgent.includes('Googlebot-Image') &&
        r.userAgent.includes('Googlebot-Video')
    );
    expect(googleRule).toBeDefined();
    expect(googleRule?.allow).toContain('/api/media/');
    expect(googleRule?.allow).toContain('/');
    expect(googleRule?.disallow).toContain('/admin/');
  });
});
