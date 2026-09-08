import { describe, it, expect } from 'vitest';
import { itemFormSchema } from '../item';

describe('itemFormSchema (Zod Validation)', () => {
  it('valida com sucesso um item com campos obrigatórios preenchidos', () => {
    const validData = {
      title: 'Ata de Inauguração',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      description: 'Documento histórico oficial.',
    };

    const result = itemFormSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('rejeita título vazio ou contendo apenas espaços', () => {
    const invalidData = {
      title: '   ',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
    };

    const result = itemFormSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe('O título é obrigatório.');
    }
  });

  it('rejeita tipo ou situação inválidos', () => {
    const invalidData = {
      title: 'Item Válido',
      type: 'TIPO_INEXISTENTE',
      status: 'STATUS_INVALIDO',
    };

    const result = itemFormSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('rejeita slug com caracteres especiais ou maiúsculas', () => {
    const invalidData = {
      title: 'Item Teste',
      slug: 'Slug Invalido Com Espacos!',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
    };

    const result = itemFormSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Slug inválido');
    }
  });

  it('valida links válidos do YouTube, Vimeo, IPTVMax e incorporações, rejeitando protocolos perigosos', () => {
    const validYoutube = {
      title: 'Vídeo Histórico',
      type: 'VIDEO',
      status: 'RASCUNHO',
      embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    };
    expect(itemFormSchema.safeParse(validYoutube).success).toBe(true);

    const validIptvMaxShare = {
      title: 'Vídeo IPTVMax Compartilhamento',
      type: 'VIDEO',
      status: 'RASCUNHO',
      embedUrl: 'https://app.iptvmax.com/s/share?v=TYVDJ0QPL4',
    };
    expect(itemFormSchema.safeParse(validIptvMaxShare).success).toBe(true);

    const validIptvMaxEmbed = {
      title: 'Vídeo IPTVMax Embed',
      type: 'VIDEO',
      status: 'RASCUNHO',
      embedUrl: 'https://app.iptvmax.com/s/embed?v=TYVDJ0QPL4',
    };
    expect(itemFormSchema.safeParse(validIptvMaxEmbed).success).toBe(true);

    const invalidEmbed = {
      title: 'Vídeo Estranho',
      type: 'VIDEO',
      status: 'RASCUNHO',
      embedUrl: 'javascript:alert(1)',
    };
    const result = itemFormSchema.safeParse(invalidEmbed);
    expect(result.success).toBe(false);
  });

  it('valida links de imagem de capa externa (capaUrl), rejeitando protocolos inseguros', () => {
    const validHttp = {
      title: 'Item com Capa Externa HTTP',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      capaUrl: 'http://cdn.exemplo.com/fotos/capa.jpg',
    };
    expect(itemFormSchema.safeParse(validHttp).success).toBe(true);

    const validHttps = {
      title: 'Item com Capa Externa HTTPS',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      capaUrl: 'https://cdn.exemplo.com/fotos/capa.webp',
    };
    expect(itemFormSchema.safeParse(validHttps).success).toBe(true);

    const validEmpty = {
      title: 'Item sem Capa',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      capaUrl: '',
    };
    expect(itemFormSchema.safeParse(validEmpty).success).toBe(true);

    const invalidScript = {
      title: 'Item com Script Malicioso',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      capaUrl: 'javascript:alert(1)',
    };
    const resScript = itemFormSchema.safeParse(invalidScript);
    expect(resScript.success).toBe(false);
    if (!resScript.success) {
      expect(resScript.error.issues[0].message).toContain('URL de capa externa inválida');
    }

    const invalidMalformed = {
      title: 'Item com URL Malformada',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      capaUrl: 'ht tp://invalid url with spaces',
    };
    const resMalformed = itemFormSchema.safeParse(invalidMalformed);
    expect(resMalformed.success).toBe(false);
  });

  it('valida período exigindo ano inicial e garantindo ano final >= ano inicial', () => {
    const semInicio = {
      title: 'Fotos da Década de 50',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      dateYearEnd: '1959',
    };
    const res1 = itemFormSchema.safeParse(semInicio);
    expect(res1.success).toBe(false);
    if (!res1.success) {
      expect(res1.error.issues[0].message).toBe('Informe o ano inicial do período.');
    }

    const fimMenorQueInicio = {
      title: 'Fotos da Década de 50',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      dateYearStart: '1960',
      dateYearEnd: '1950',
    };
    const res2 = itemFormSchema.safeParse(fimMenorQueInicio);
    expect(res2.success).toBe(false);
    if (!res2.success) {
      expect(res2.error.issues[0].message).toBe('O ano final não pode ser anterior ao ano inicial.');
    }

    const periodoValido = {
      title: 'Fotos da Década de 50',
      type: 'IMAGEM',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      dateYearStart: '1950',
      dateYearEnd: '1959',
    };
    expect(itemFormSchema.safeParse(periodoValido).success).toBe(true);
  });

  it('valida período de meses exigindo mês inicial e garantindo término >= início', () => {
    const semInicio = {
      title: 'Revistas de 2024',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      datePeriodType: 'MES',
      dateMonthEnd: '2024-08',
    };
    const res1 = itemFormSchema.safeParse(semInicio);
    expect(res1.success).toBe(false);
    if (!res1.success) {
      expect(res1.error.issues[0].message).toBe('Informe o mês inicial do período.');
    }

    const fimMenorQueInicio = {
      title: 'Revistas de 2024',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      datePeriodType: 'MES',
      dateMonthStart: '2024-08',
      dateMonthEnd: '2024-03',
    };
    const res2 = itemFormSchema.safeParse(fimMenorQueInicio);
    expect(res2.success).toBe(false);
    if (!res2.success) {
      expect(res2.error.issues[0].message).toBe('O mês final não pode ser anterior ao mês inicial.');
    }

    const valido = {
      title: 'Revistas de 2024',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      datePeriodType: 'MES',
      dateMonthStart: '2024-03',
      dateMonthEnd: '2024-08',
    };
    expect(itemFormSchema.safeParse(valido).success).toBe(true);
  });

  it('valida período de dias exigindo data inicial e garantindo término >= início', () => {
    const semInicio = {
      title: 'Semana de Arte',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      datePeriodType: 'DIA',
      dateDayEnd: '2026-06-15',
    };
    const res1 = itemFormSchema.safeParse(semInicio);
    expect(res1.success).toBe(false);
    if (!res1.success) {
      expect(res1.error.issues[0].message).toBe('Informe a data inicial do período.');
    }

    const fimMenorQueInicio = {
      title: 'Semana de Arte',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      datePeriodType: 'DIA',
      dateDayStart: '2026-06-15',
      dateDayEnd: '2026-06-10',
    };
    const res2 = itemFormSchema.safeParse(fimMenorQueInicio);
    expect(res2.success).toBe(false);
    if (!res2.success) {
      expect(res2.error.issues[0].message).toBe('A data final não pode ser anterior à data inicial.');
    }

    const valido = {
      title: 'Semana de Arte',
      type: 'DOCUMENTO',
      status: 'RASCUNHO',
      datePrecision: 'PERIODO',
      datePeriodType: 'DIA',
      dateDayStart: '2026-06-10',
      dateDayEnd: '2026-06-15',
    };
    expect(itemFormSchema.safeParse(valido).success).toBe(true);
  });
});
