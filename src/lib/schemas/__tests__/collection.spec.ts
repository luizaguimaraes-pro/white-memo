import { describe, it, expect } from 'vitest';
import { collectionFormSchema } from '../collection';

describe('collectionFormSchema', () => {
  it('valida coleção com dados completos', () => {
    const res = collectionFormSchema.safeParse({
      title: 'Atas Oficiais 1960',
      slug: 'atas-oficiais-1960',
      eyebrow: 'SÉRIE',
      description: 'Descrição da coleção',
      kind: 'PADRAO',
      status: 'PUBLICADO',
      groupId: 'grp-1',
      referenceDate: '1960-01-01',
      position: 2,
      featured: true,
      personIds: ['p-1', 'p-2'],
    });

    expect(res.success).toBe(true);
  });

  it('rejeita título vazio', () => {
    const res = collectionFormSchema.safeParse({ title: '' });
    expect(res.success).toBe(false);
  });

  it('assume valores padrão seguros para kind e status', () => {
    const res = collectionFormSchema.safeParse({ title: 'Coleção Teste' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.kind).toBe('PADRAO');
      expect(res.data.status).toBe('RASCUNHO');
      expect(res.data.personIds).toEqual([]);
    }
  });
});
