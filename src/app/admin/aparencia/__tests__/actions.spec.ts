import { describe, it, expect, vi, beforeEach } from 'vitest';

const auth = vi.hoisted(() => ({
  requireRole: vi.fn(),
  CAN_EDIT: ['ADMIN', 'CURADOR', 'COLABORADOR'],
}));
vi.mock('@/lib/auth', () => auth);

const settings = vi.hoisted(() => ({ setSystemSetting: vi.fn() }));
vi.mock('@/lib/system-settings', () => settings);

const tenantMock = vi.hoisted(() => ({ getTenantConfig: vi.fn(), TENANT_CONFIG_KEY: 'tenant_config' }));
vi.mock('@/lib/brand/tenant', () => tenantMock);

const uploads = vi.hoisted(() => ({ storeFiles: vi.fn(), deleteStoredFile: vi.fn() }));
vi.mock('@/lib/uploads', () => uploads);

const cache = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('next/cache', () => cache);

import { saveTenantConfig } from '@/app/admin/aparencia/actions';
import { FALLBACK_CONFIG } from '@/lib/brand/fallback';
import { SKINS } from '@/lib/brand/skins';
import { compileTheme } from '@/lib/brand/compile';
import type { MemoriaConfig } from '@/lib/brand/contract';

function formulario(campos: Record<string, string | string[]>) {
  const form = new FormData();
  for (const [chave, valor] of Object.entries(campos)) {
    for (const item of Array.isArray(valor) ? valor : [valor]) form.append(chave, item);
  }
  return form;
}

/** A configuração que a action mandou gravar. */
function gravada(): MemoriaConfig {
  return settings.setSystemSetting.mock.calls.at(-1)![1] as MemoriaConfig;
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.requireRole.mockResolvedValue({ id: 'u1', role: 'ADMIN' });
  tenantMock.getTenantConfig.mockResolvedValue(structuredClone(FALLBACK_CONFIG));
  settings.setSystemSetting.mockResolvedValue(undefined);
  uploads.storeFiles.mockResolvedValue({ stored: [], rejected: [] });
});

describe('saveTenantConfig — autorização', () => {
  it('exige papel de edição', async () => {
    await saveTenantConfig(null, formulario({}));
    expect(auth.requireRole).toHaveBeenCalledWith(auth.CAN_EDIT, '/admin');
  });

  it('quando a checagem redireciona, nada é gravado e a tela recebe erro', async () => {
    auth.requireRole.mockRejectedValue(new Error('NEXT_REDIRECT'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const resultado = await saveTenantConfig(null, formulario({}));

    expect(settings.setSystemSetting).not.toHaveBeenCalled();
    expect(resultado.success).toBe(false);
  });
});

describe('saveTenantConfig — persistência', () => {
  it('grava na chave tenant_config e invalida o layout inteiro', async () => {
    const resultado = await saveTenantConfig(null, formulario({ 'institution.name': 'Arquivo Público' }));

    expect(settings.setSystemSetting.mock.calls[0][0]).toBe('tenant_config');
    expect(cache.revalidatePath).toHaveBeenCalledWith('/', 'layout');
    expect(resultado).toEqual({ success: true, message: 'Configurações salvas com sucesso!' });
  });

  it('campo em branco preserva o valor atual, em vez de apagar a identidade', async () => {
    await saveTenantConfig(null, formulario({ 'institution.name': '', 'institution.url': '' }));
    expect(gravada().institution.name).toBe(FALLBACK_CONFIG.institution.name);
    expect(gravada().institution.url).toBe(FALLBACK_CONFIG.institution.url);
  });

  it('grava a instituição informada', async () => {
    await saveTenantConfig(
      null,
      formulario({
        'institution.name': 'Arquivo Público Estadual',
        'institution.shortName': 'APE',
        'institution.organization': 'Governo do Estado',
        'institution.tagline': 'Memória pública',
        'institution.url': 'https://ape.exemplo.gov.br',
        'institution.locale': 'pt-BR',
      }),
    );
    expect(gravada().institution).toMatchObject({
      name: 'Arquivo Público Estadual',
      shortName: 'APE',
      organization: 'Governo do Estado',
      url: 'https://ape.exemplo.gov.br',
    });
  });

  it('a home não é tocada aqui — ela tem tela própria', async () => {
    await saveTenantConfig(null, formulario({ 'institution.name': 'X' }));
    expect(gravada().home).toEqual(FALLBACK_CONFIG.home);
  });
});

describe('saveTenantConfig — marca e skin', () => {
  it('a skin escolhida arrasta tipografia, forma e movimento do preset', async () => {
    await saveTenantConfig(null, formulario({ skin: 'arquivo-publico' }));
    const config = gravada();
    const preset = SKINS['arquivo-publico'];
    expect(config.skin).toBe('arquivo-publico');
    expect(config.typography.display).toBe(preset.typography.display);
    expect(config.form.density).toBe(preset.form.density);
  });

  it('raio e elevação da tela vencem os do preset', async () => {
    await saveTenantConfig(
      null,
      formulario({ skin: 'arquivo-publico', 'form.radius': 'round', 'form.elevation': 'layered' }),
    );
    expect(gravada().form).toMatchObject({ radius: 'round', elevation: 'layered' });
    // O resto continua vindo do preset.
    expect(gravada().form.density).toBe(SKINS['arquivo-publico'].form.density);
  });

  it('a cor de marca informada é a que compila o tema', async () => {
    await saveTenantConfig(null, formulario({ 'brand.primary': '#8B0000', 'brand.neutralTint': 'warm' }));
    expect(gravada().brand).toMatchObject({ primary: '#8B0000', neutralTint: 'warm' });
    expect(() => compileTheme(gravada())).not.toThrow();
  });

  it('secundária vazia não vira string vazia na configuração', async () => {
    await saveTenantConfig(null, formulario({ 'brand.secondary': '' }));
    expect(gravada().brand.secondary).toBeUndefined();
  });

  it('sem aparência informada, grava claro', async () => {
    await saveTenantConfig(null, formulario({}));
    expect(gravada().appearance).toBe('light');
  });

  it('a aparência escolhida é preservada', async () => {
    await saveTenantConfig(null, formulario({ appearance: 'dark' }));
    expect(gravada().appearance).toBe('dark');
  });
});

describe('saveTenantConfig — logo', () => {
  it('guarda o arquivo enviado e usa o nome da instituição como alternativo', async () => {
    uploads.storeFiles.mockResolvedValue({ stored: [{ url: '/api/media/marca/2026/03/logo.png' }], rejected: [] });

    const form = formulario({ 'institution.name': 'Arquivo Público' });
    form.append('brand.logoMarkFile', new File([new Uint8Array([1, 2])], 'logo.png', { type: 'image/png' }));

    await saveTenantConfig(null, form);

    expect(uploads.storeFiles).toHaveBeenCalledWith([expect.any(File)], 'marca');
    expect(gravada().brand.logo?.mark).toEqual({
      src: '/api/media/marca/2026/03/logo.png',
      alt: 'Arquivo Público',
    });
  });

  it('remove o arquivo anterior do storage ao trocar a marca', async () => {
    tenantMock.getTenantConfig.mockResolvedValue({
      ...structuredClone(FALLBACK_CONFIG),
      brand: { primary: '#2563EB', logo: { mark: { src: '/api/media/marca/antiga.png', alt: 'Antiga' } } },
    });
    uploads.storeFiles.mockResolvedValue({ stored: [{ url: '/api/media/marca/nova.png' }], rejected: [] });

    const form = formulario({});
    form.append('brand.logoMarkFile', new File([new Uint8Array([1])], 'nova.png', { type: 'image/png' }));
    await saveTenantConfig(null, form);

    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/marca/antiga.png');
  });

  it('remover a marca apaga o arquivo e limpa a referência', async () => {
    tenantMock.getTenantConfig.mockResolvedValue({
      ...structuredClone(FALLBACK_CONFIG),
      brand: { primary: '#2563EB', logo: { mark: { src: '/api/media/marca/antiga.png', alt: 'Antiga' } } },
    });

    await saveTenantConfig(null, formulario({ 'brand.removeLogoMark': 'on' }));

    expect(uploads.deleteStoredFile).toHaveBeenCalledWith('/api/media/marca/antiga.png');
    expect(gravada().brand.logo?.mark).toBeUndefined();
  });

  it('campo de arquivo vazio não mexe na marca existente', async () => {
    tenantMock.getTenantConfig.mockResolvedValue({
      ...structuredClone(FALLBACK_CONFIG),
      brand: { primary: '#2563EB', logo: { mark: { src: '/api/media/marca/atual.png', alt: 'Atual' } } },
    });

    const form = formulario({});
    form.append('brand.logoMarkFile', new File([], '', { type: '' }));
    await saveTenantConfig(null, form);

    expect(uploads.storeFiles).not.toHaveBeenCalled();
    expect(gravada().brand.logo?.mark?.src).toBe('/api/media/marca/atual.png');
  });
});

describe('saveTenantConfig — navegação, vocabulário e recursos', () => {
  it('monta a navegação parelhando rótulo e destino', async () => {
    await saveTenantConfig(
      null,
      formulario({ 'nav.label': ['Acervo', 'Personalidades'], 'nav.href': ['/g/acervo', '/p'] }),
    );
    expect(gravada().navigation).toEqual([
      { label: 'Acervo', href: '/g/acervo' },
      { label: 'Personalidades', href: '/p' },
    ]);
  });

  it('descarta linha de navegação sem rótulo ou sem destino', async () => {
    await saveTenantConfig(
      null,
      formulario({ 'nav.label': ['Acervo', '', 'Sem destino'], 'nav.href': ['/g/acervo', '/orfa', ''] }),
    );
    expect(gravada().navigation).toEqual([{ label: 'Acervo', href: '/g/acervo' }]);
  });

  it('navegação vazia preserva a atual em vez de deixar o cabeçalho sem menu', async () => {
    await saveTenantConfig(null, formulario({}));
    expect(gravada().navigation).toEqual(FALLBACK_CONFIG.navigation);
  });

  it('só grava o termo do vocabulário quando singular, plural e gênero vêm juntos', async () => {
    await saveTenantConfig(
      null,
      formulario({
        'vocabulary.group.one': 'Fundo',
        'vocabulary.group.many': 'Fundos',
        'vocabulary.group.gender': 'm',
        // Sem gênero: termo incompleto não pode entrar, senão a concordância quebra.
        'vocabulary.item.one': 'Obra',
        'vocabulary.item.many': 'Obras',
      }),
    );
    expect(gravada().vocabulary).toEqual({ group: { one: 'Fundo', many: 'Fundos', gender: 'm' } });
  });

  it('sem nenhum termo declarado, a chave de vocabulário nem aparece', async () => {
    await saveTenantConfig(null, formulario({}));
    expect(gravada()).not.toHaveProperty('vocabulary');
  });

  it('caixa desmarcada desliga o recurso — checkbox ausente é "não"', async () => {
    await saveTenantConfig(null, formulario({ 'features.downloads': 'on' }));
    expect(gravada().features).toEqual({
      publicRegistration: false,
      downloads: true,
      semanticSearch: false,
      poweredBy: false,
    });
  });

  it('aceita "true" e "1" além de "on" — o formulário nem sempre manda checkbox', async () => {
    await saveTenantConfig(
      null,
      formulario({ 'features.poweredBy': 'true', 'features.semanticSearch': '1' }),
    );
    expect(gravada().features.poweredBy).toBe(true);
    expect(gravada().features.semanticSearch).toBe(true);
  });

  it('grava o assistente com nome padrão quando o campo vem vazio', async () => {
    await saveTenantConfig(null, formulario({ 'ai.enabled': 'on' }));
    expect(gravada().ai).toMatchObject({ enabled: true, assistantName: 'Assistente do Acervo' });
  });

  it('contato em branco não vira string vazia', async () => {
    await saveTenantConfig(null, formulario({ 'contact.email': '', 'contact.phone': '' }));
    expect(gravada().contact.email).toBeUndefined();
    expect(gravada().contact.phone).toBeUndefined();
  });
});

describe('saveTenantConfig — falha', () => {
  it('erro de gravação vira mensagem para a tela, não exceção não tratada', async () => {
    settings.setSystemSetting.mockRejectedValue(new Error('banco fora do ar'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const resultado = await saveTenantConfig(null, formulario({}));

    expect(resultado.success).toBe(false);
    expect(resultado.message).toMatch(/erro ao salvar/i);
    // A causa técnica fica no log, não na tela do curador.
    expect(resultado.message).not.toContain('banco fora do ar');
  });
});
