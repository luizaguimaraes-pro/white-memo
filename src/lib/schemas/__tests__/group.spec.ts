import { describe, it, expect } from 'vitest';
import { groupFormSchema } from '../group';

describe('groupFormSchema', () => {
  it('valida grupo com dados corretos', () => {
    const res = groupFormSchema.safeParse({
      name: 'Comissões Permanentes',
      slug: 'comissoes-permanentes',
      eyebrow: 'FUNDO',
      description: 'Documentos das comissões.',
      position: 1,
      featured: true,
    });

    expect(res.success).toBe(true);
  });

  it('rejeita nome vazio ou com menos de 2 caracteres', () => {
    const empty = groupFormSchema.safeParse({ name: '' });
    expect(empty.success).toBe(false);

    const singleChar = groupFormSchema.safeParse({ name: 'A' });
    expect(singleChar.success).toBe(false);
  });

  it('valida slug vazio ou nulo como opcional', () => {
    const res = groupFormSchema.safeParse({ name: 'Nome Válido', slug: '' });
    expect(res.success).toBe(true);
  });

  it('rejeita slug com caracteres inválidos', () => {
    const res = groupFormSchema.safeParse({ name: 'Nome Válido', slug: 'Slug_Inválido!' });
    expect(res.success).toBe(false);
  });
});
