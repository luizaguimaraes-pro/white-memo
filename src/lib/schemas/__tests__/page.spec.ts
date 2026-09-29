import { describe, it, expect } from 'vitest';
import { pageFormSchema } from '../page';
import { PublishStatus } from '@/generated/prisma';

describe('pageFormSchema', () => {
  it('valida página com dados completos e slug permitido', () => {
    const res = pageFormSchema.safeParse({
      title: 'Galeria dos Presidentes',
      slug: 'galeria-dos-presidentes',
      description: 'Galeria histórica dos presidentes da instituição.',
      status: PublishStatus.PUBLICADO,
      showInNav: true,
      position: 1,
      hideSiteChrome: false,
    });

    expect(res.success).toBe(true);
  });

  it('rejeita título vazio', () => {
    const res = pageFormSchema.safeParse({
      title: '  ',
      slug: 'valido',
    });
    expect(res.success).toBe(false);
  });

  it('rejeita slugs com maiúsculas ou caracteres inválidos', () => {
    const res = pageFormSchema.safeParse({
      title: 'Título',
      slug: 'Slug Com Espaco',
    });
    expect(res.success).toBe(false);
  });

  it('recusa slugs reservados pelo sistema', () => {
    const res = pageFormSchema.safeParse({
      title: 'Busca Customizada',
      slug: 'busca',
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0].message).toContain('reservado pelo sistema');
    }
  });

  it('assume valores padrão seguros para status, showInNav e hideSiteChrome', () => {
    const res = pageFormSchema.safeParse({
      title: 'Página Teste',
      slug: 'pagina-teste',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.status).toBe(PublishStatus.RASCUNHO);
      expect(res.data.showInNav).toBe(false);
      expect(res.data.hideSiteChrome).toBe(false);
      expect(res.data.position).toBe(0);
    }
  });
});
