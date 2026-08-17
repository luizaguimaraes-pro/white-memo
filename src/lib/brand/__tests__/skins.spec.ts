import { describe, it, expect } from 'vitest';
import { SKINS, skinOf } from '@/lib/brand/skins';
import type { SkinId } from '@/lib/brand/contract';

const IDS = Object.keys(SKINS) as SkinId[];

describe('catálogo de skins', () => {
  it('oferece as seis skins arquetípicas', () => {
    expect(IDS).toHaveLength(6);
  });

  it('cada skin tem a chave igual ao próprio id — o registro não desalinha', () => {
    for (const id of IDS) expect(SKINS[id].id).toBe(id);
  });

  it('cada skin declara rótulo e público-alvo para o material comercial', () => {
    for (const skin of Object.values(SKINS)) {
      expect(skin.label).toBeTruthy();
      expect(skin.audience.length).toBeGreaterThan(10);
    }
  });

  it('cada skin declara tipografia completa', () => {
    for (const skin of Object.values(SKINS)) {
      expect(skin.typography.display).toBeTruthy();
      expect(skin.typography.body).toBeTruthy();
      expect(['sans', 'serif']).toContain(skin.typography.displayKind);
      expect(['sans', 'serif']).toContain(skin.typography.bodyKind);
      expect(['compact', 'default', 'editorial']).toContain(skin.typography.scale);
      expect([15, 16, 17]).toContain(skin.typography.baseSize);
    }
  });

  it('nenhuma skin embute folha de estilo — isso é decisão do cliente', () => {
    for (const skin of Object.values(SKINS)) {
      expect(skin.typography).not.toHaveProperty('stylesheet');
    }
  });

  it('cada skin declara forma e movimento válidos', () => {
    for (const skin of Object.values(SKINS)) {
      expect(['sharp', 'soft', 'round']).toContain(skin.form.radius);
      expect(['comfortable', 'compact']).toContain(skin.form.density);
      expect(['flat', 'layered']).toContain(skin.form.elevation);
      expect(['hairline', 'defined']).toContain(skin.form.borderWeight);
      expect(['none', 'subtle', 'expressive']).toContain(skin.motion);
    }
  });

  it('cada skin declara layout válido e largura de leitura razoável', () => {
    for (const skin of Object.values(SKINS)) {
      expect(['full-bleed', 'banner', 'compact', 'none']).toContain(skin.layout.hero);
      expect(['grid', 'list', 'masonry']).toContain(skin.layout.itemDisplay);
      expect(['band', 'clean']).toContain(skin.layout.header);
      expect(['sticky', 'static']).toContain(skin.layout.headerBehavior);
      expect(['timeline', 'table', 'gallery', 'citation', 'milestones']).toContain(skin.layout.signature);
      expect(skin.layout.proseWidth).toBeGreaterThanOrEqual(55);
      expect(skin.layout.proseWidth).toBeLessThanOrEqual(85);
    }
  });

  it('as skins são distinguíveis por estrutura, não só por cor', () => {
    // O risco reputacional do white label é "o mesmo site com outra cor".
    const assinaturas = new Set(
      Object.values(SKINS).map((skin) =>
        [skin.layout.hero, skin.layout.itemDisplay, skin.layout.header, skin.form.radius, skin.typography.scale].join('|'),
      ),
    );
    expect(assinaturas.size).toBe(IDS.length);
  });

  it('o arquivo público é o preset denso, sem movimento e com cabeçalho em faixa', () => {
    const arquivo = SKINS['arquivo-publico'];
    expect(arquivo.motion).toBe('none');
    expect(arquivo.form.density).toBe('compact');
    expect(arquivo.layout.header).toBe('band');
    expect(arquivo.layout.itemDisplay).toBe('list');
  });
});

describe('skinOf', () => {
  it.each(IDS)('devolve o preset de %s', (id) => {
    expect(skinOf(id)).toBe(SKINS[id]);
  });
});
