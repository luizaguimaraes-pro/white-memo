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
      showItems: false,
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.showItems).toBe(false);
    }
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

  it('valida cor hexadecimal personalizada nos cargos da personalidade', () => {
    const res = personFormSchema.safeParse({
      name: 'Personalidade Exemplo',
      roles: [
        { title: 'Presidente', period: '2014 a 2025', color: '#E11D48' },
        { title: 'Primeiro Secretário', period: '1995 a 2014', color: '#2563EB' },
        { title: 'Sem cor personalizada', period: null, color: null },
      ],
    });

    expect(res.success).toBe(true);
    if (res.success && res.data.roles) {
      expect(res.data.roles[0].color).toBe('#E11D48');
      expect(res.data.roles[1].color).toBe('#2563EB');
      expect(res.data.roles[2].color).toBeNull();
    }
  });

  it('rejeita cor em formato inválido no cargo', () => {
    const res = personFormSchema.safeParse({
      name: 'Personalidade Exemplo',
      roles: [{ title: 'Presidente', color: 'cor-invalida' }],
    });

    expect(res.success).toBe(false);
  });
});
