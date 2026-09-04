import { describe, it, expect } from 'vitest';
import { createContributionSchema } from '../contribution';

describe('Contribution Schemas', () => {
  it('deve validar com sucesso contribuição válida de usuário autenticado', () => {
    const schema = createContributionSchema(false);
    const result = schema.safeParse({
      content: 'Identifiquei o participante da esquerda como sendo o diretor da fundação em 1982.',
    });

    expect(result.success).toBe(true);
  });

  it('deve falhar se o conteúdo tiver menos de 5 caracteres', () => {
    const schema = createContributionSchema(false);
    const result = schema.safeParse({
      content: '1234',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes('no mínimo 5 caracteres'))).toBe(true);
    }
  });

  it('deve falhar se o conteúdo exceder 600 caracteres', () => {
    const schema = createContributionSchema(false);
    const result = schema.safeParse({
      content: 'a'.repeat(601),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes('não pode exceder 600 caracteres'))).toBe(true);
    }
  });

  it('deve exigir nome e e-mail válidos quando anônimo', () => {
    const schema = createContributionSchema(true);
    const resultSemDados = schema.safeParse({
      content: 'Minha contribuição histórica relevante.',
      authorName: '',
      authorEmail: '',
    });

    expect(resultSemDados.success).toBe(false);
    if (!resultSemDados.success) {
      const messages = resultSemDados.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes('informe seu nome'))).toBe(true);
      expect(messages.some((m) => m.includes('informe um endereço de e-mail válido'))).toBe(true);
    }
  });

  it('deve rejeitar e-mail inválido sem arroba ou domínio para anônimo', () => {
    const schema = createContributionSchema(true);
    const result = schema.safeParse({
      content: 'Minha contribuição histórica relevante.',
      authorName: 'João da Silva',
      authorEmail: 'sadas',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((i) => i.message);
      expect(messages.some((m) => m.includes('e-mail válido'))).toBe(true);
    }
  });

  it('deve aceitar dados completos válidos para visitante anônimo', () => {
    const schema = createContributionSchema(true);
    const result = schema.safeParse({
      content: 'Fotografia tirada durante a conferência estadual de previdência.',
      authorName: 'Maria Antônia',
      authorEmail: 'maria.antonia@instituto.org.br',
    });

    expect(result.success).toBe(true);
  });
});
