import { describe, it, expect } from 'vitest';
import { loginSchema, registerSchema } from '../auth';

describe('loginSchema', () => {
  it('valida dados corretos de login', () => {
    const result = loginSchema.safeParse({
      email: 'usuario@exemplo.com',
      senha: 'minhasenhasupersafada',
      proximo: '/admin/itens',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('usuario@exemplo.com');
      expect(result.data.proximo).toBe('/admin/itens');
    }
  });

  it('normaliza o email removendo espaços e colocando em lowercase', () => {
    const result = loginSchema.safeParse({
      email: '  Usuario@Exemplo.COM  ',
      senha: '123',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('usuario@exemplo.com');
    }
  });

  it('rejeita quando falta email ou senha', () => {
    const resVazio = loginSchema.safeParse({ email: '', senha: '' });
    expect(resVazio.success).toBe(false);

    const resSemSenha = loginSchema.safeParse({ email: 'a@b.com', senha: '' });
    expect(resSemSenha.success).toBe(false);
  });

  it('sanitiza proximo contra open redirect no schema de login', () => {
    const external = loginSchema.safeParse({
      email: 'usuario@exemplo.com',
      senha: '123',
      proximo: 'https://evil.com/phish',
    });
    expect(external.success).toBe(true);
    if (external.success) {
      expect(external.data.proximo).toBe('/admin');
    }

    const protoRel = loginSchema.safeParse({
      email: 'usuario@exemplo.com',
      senha: '123',
      proximo: '//evil.com',
    });
    expect(protoRel.success).toBe(true);
    if (protoRel.success) {
      expect(protoRel.data.proximo).toBe('/admin');
    }
  });
});

describe('registerSchema', () => {
  it('valida cadastro com sucesso quando a senha atende à política forte', () => {
    const result = registerSchema.safeParse({
      nome: 'Ana Silva',
      email: 'ana@exemplo.com',
      senha: 'SenhaForte!2026',
      confirmar: 'SenhaForte!2026',
    });
    expect(result.success).toBe(true);
  });

  it('rejeita senhas divergentes', () => {
    const result = registerSchema.safeParse({
      nome: 'Ana Silva',
      email: 'ana@exemplo.com',
      senha: 'SenhaForte!2026',
      confirmar: 'OutraSenha!2026',
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('As senhas não coincidem.');
    }
  });

  it('rejeita quando campos obrigatórios estão vazios', () => {
    const resVazio = registerSchema.safeParse({
      nome: '',
      email: '',
      senha: '',
      confirmar: '',
    });
    expect(resVazio.success).toBe(false);
    if (!resVazio.success) {
      expect(resVazio.error.issues[0]?.message).toBe('Campo obrigatório.');
    }
  });

  it('rejeita nome curto e senha fraca ou curta', () => {
    const resNome = registerSchema.safeParse({
      nome: 'A',
      email: 'a@b.com',
      senha: 'SenhaForte!2026',
      confirmar: 'SenhaForte!2026',
    });
    expect(resNome.success).toBe(false);
    if (!resNome.success) {
      expect(resNome.error.issues[0]?.message).toBe('O nome deve ter pelo menos 2 caracteres.');
    }

    const resSenha = registerSchema.safeParse({
      nome: 'Ana',
      email: 'a@b.com',
      senha: '123',
      confirmar: '123',
    });
    expect(resSenha.success).toBe(false);
    if (!resSenha.success) {
      expect(resSenha.error.issues[0]?.message).toBe('A senha deve conter no mínimo 8 caracteres.');
    }
  });
});
