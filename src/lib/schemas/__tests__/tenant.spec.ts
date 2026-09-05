import { describe, it, expect } from 'vitest';
import { tenantFormSchema, safeUrlSchema, hexColorSchema } from '../tenant';

describe('tenantFormSchema & Security Validation', () => {
  const validTenantData = {
    institution: {
      name: 'Centro de Memória Histórica',
      shortName: 'CMH',
      organization: 'Fundação Cultural',
      legalName: 'Fundação Cultural de Memória Digital',
      tagline: 'Preservando memórias e patrimônios',
      description: 'Acervo institucional com documentos e fotografias históricas.',
      url: 'https://memoria.exemplo.org.br',
      locale: 'pt-BR' as const,
    },
    brand: {
      primary: '#004E91',
      secondary: '#6366F1',
      neutralTint: 'cool' as const,
      headerStyle: 'band' as const,
    },
    skin: 'institucional-moderno' as const,
    appearance: 'light' as const,
    form: {
      radius: 'soft' as const,
      elevation: 'layered' as const,
    },
    motion: 'subtle' as const,
    typography: {
      stylesheet: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap',
    },
    vocabulary: {
      group: { one: 'Fundo', many: 'Fundos', gender: 'm' as const },
      collection: { one: 'Série', many: 'Séries', gender: 'f' as const },
    },
    features: {
      publicRegistration: true,
      downloads: true,
      semanticSearch: false,
      poweredBy: true,
    },
  };

  it('valida com sucesso uma configuração completa e válida de tenant', () => {
    const result = tenantFormSchema.safeParse(validTenantData);
    expect(result.success).toBe(true);
  });

  it('rejeita nome da instituição vazio ou contendo apenas espaços', () => {
    const invalidData = {
      ...validTenantData,
      institution: {
        ...validTenantData.institution,
        name: '   ',
      },
    };

    const result = tenantFormSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('obrigatório');
    }
  });

  it('rejeita injeção de tags HTML ou scripts em campos textuais', () => {
    const attackData = {
      ...validTenantData,
      institution: {
        ...validTenantData.institution,
        name: 'Centro <script>alert("xss")</script>',
      },
    };

    const result = tenantFormSchema.safeParse(attackData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('Tags HTML não são permitidas.');
    }
  });

  it('rejeita URLs com protocolos maliciosos como javascript: ou data:', () => {
    expect(safeUrlSchema.safeParse('javascript:alert(1)').success).toBe(false);
    expect(safeUrlSchema.safeParse('data:text/html,<script>alert(1)</script>').success).toBe(false);
    expect(safeUrlSchema.safeParse('vbscript:msgbox(1)').success).toBe(false);
    expect(safeUrlSchema.safeParse('not-a-url').success).toBe(false);

    // Permite string vazia e URLs http/https válidas
    expect(safeUrlSchema.safeParse('').success).toBe(true);
    expect(safeUrlSchema.safeParse('https://instituicao.org.br').success).toBe(true);
    expect(safeUrlSchema.safeParse('http://localhost:3000').success).toBe(true);
  });

  it('rejeita cores hexadecimais inválidas e aceita formatos corretos', () => {
    expect(hexColorSchema.safeParse('#004E91').success).toBe(true);
    expect(hexColorSchema.safeParse('#FFF').success).toBe(true);
    expect(hexColorSchema.safeParse('#abc123').success).toBe(true);

    expect(hexColorSchema.safeParse('blue').success).toBe(false);
    expect(hexColorSchema.safeParse('rgb(0,0,0)').success).toBe(false);
    expect(hexColorSchema.safeParse('#12345').success).toBe(false);
    expect(hexColorSchema.safeParse('#GGGGGG').success).toBe(false);
  });

  it('rejeita skin inexistente no catálogo', () => {
    const invalidSkinData = {
      ...validTenantData,
      skin: 'skin-que-nao-existe',
    };

    const result = tenantFormSchema.safeParse(invalidSkinData);
    expect(result.success).toBe(false);
  });

  it('rejeita gênero inválido no vocabulário', () => {
    const invalidGenderData = {
      ...validTenantData,
      vocabulary: {
        group: { one: 'Grupo', many: 'Grupos', gender: 'x' },
      },
    };

    const result = tenantFormSchema.safeParse(invalidGenderData);
    expect(result.success).toBe(false);
  });
});
