import { describe, it, expect } from 'vitest';
import { userFormSchema } from '../user';

describe('userFormSchema', () => {
  it('valida usuário com dados válidos', () => {
    const res = userFormSchema.safeParse({
      name: 'Maria Curadora',
      email: 'maria@instituicao.org.br',
      role: 'CURADOR',
    });

    expect(res.success).toBe(true);
  });

  it('rejeita e-mail inválido', () => {
    const res = userFormSchema.safeParse({
      name: 'Maria Curadora',
      email: 'email-invalido',
      role: 'CURADOR',
    });

    expect(res.success).toBe(false);
  });

  it('rejeita função inválida', () => {
    const res = userFormSchema.safeParse({
      name: 'Maria Curadora',
      email: 'maria@instituicao.org.br',
      role: 'INVALIDO',
    });

    expect(res.success).toBe(false);
  });
});
