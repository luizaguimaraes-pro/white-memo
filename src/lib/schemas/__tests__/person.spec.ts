import { describe, it, expect } from 'vitest';
import { personFormSchema } from '../person';

describe('personFormSchema', () => {
  it('valida personalidade com dados corretos', () => {
    const res = personFormSchema.safeParse({
      name: 'Carlos Silva',
      slug: 'carlos-silva',
      role: 'Presidente Institucional',
      biography: 'Biografia detalhada da personalidade.',
      status: 'PUBLICADO',
      birthDate: '1960-05-10',
      featured: true,
      showCollections: true,
    });

    expect(res.success).toBe(true);
  });

  it('rejeita nome vazio', () => {
    const res = personFormSchema.safeParse({ name: '' });
    expect(res.success).toBe(false);
  });

  it('valida status padrão como RASCUNHO', () => {
    const res = personFormSchema.safeParse({ name: 'Nome Exemplo' });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.status).toBe('RASCUNHO');
    }
  });

  it('rejeita status inválido', () => {
    const res = personFormSchema.safeParse({ name: 'Nome Exemplo', status: 'INVALIDO' });
    expect(res.success).toBe(false);
  });
});
