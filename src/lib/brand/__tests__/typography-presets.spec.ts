import { describe, it, expect } from 'vitest';
import { FONT_PAIRINGS, findMatchingPairing } from '../typography-presets';

describe('typography-presets (Font Pairings Curados)', () => {
  it('contém catálogo com presets tipográficos completos e válidos', () => {
    expect(FONT_PAIRINGS.length).toBeGreaterThanOrEqual(6);

    for (const pairing of FONT_PAIRINGS) {
      expect(pairing.name).toBeTruthy();
      expect(pairing.display).toBeTruthy();
      expect(['sans', 'serif']).toContain(pairing.displayKind);
      expect(pairing.body).toBeTruthy();
      expect(['sans', 'serif']).toContain(pairing.bodyKind);
      expect(['compact', 'default', 'editorial']).toContain(pairing.scale);
      expect([15, 16, 17]).toContain(pairing.baseSize);
      expect(pairing.stylesheet).toMatch(/^https:\/\/fonts\.googleapis\.com\/css2\?family=/);
      expect(pairing.sampleBadge).toBeTruthy();
    }
  });

  it('encontra o pairing correspondente para uma configuração informada', () => {
    const match = findMatchingPairing({ display: 'Playfair Display', body: 'Inter' });
    expect(match).toBeDefined();
    expect(match?.id).toBe('editorial-historico');
    expect(match?.displayKind).toBe('serif');
  });

  it('retorna undefined para combinações desconhecidas', () => {
    const match = findMatchingPairing({ display: 'FonteInexistente', body: 'OutraFonte' });
    expect(match).toBeUndefined();
  });
});
