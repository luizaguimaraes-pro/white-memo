'use server';

import { revalidatePath } from 'next/cache';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { setSystemSetting } from '@/lib/system-settings';
import { TENANT_CONFIG_KEY, getTenantConfig } from '@/lib/brand/tenant';
import { skinOf } from '@/lib/brand/skins';
import type { MemoriaConfig, NavItem, ImageRef } from '@/lib/brand/contract';
import { tenantFormSchema, type TenantFormInput } from '@/lib/schemas/tenant';
import { storeFiles, deleteStoredFile } from '@/lib/uploads';
import { logger } from '@/lib/logger';
import { z } from 'zod';

const ALLOWED_LOGO_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
const MAX_LOGO_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export interface SaveTenantConfigResult {
  success: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Salva a configuração completa do tenant no banco de dados com validações Zod e de segurança.
 */
export async function saveTenantConfig(
  _prevState: unknown,
  formData: FormData
): Promise<SaveTenantConfigResult> {
  try {
    await requireRole(CAN_EDIT, '/admin');

    const currentConfig = await getTenantConfig();

    function getBool(key: string): boolean {
      const val = formData.get(key);
      return val === 'on' || val === 'true' || val === '1';
    }

    function getString(key: string): string | undefined {
      const val = formData.get(key);
      return typeof val === 'string' ? val : undefined;
    }

    // ── Resolução com fallback seguro dos campos da instituição ──
    const nameRaw = getString('institution.name');
    const shortNameRaw = getString('institution.shortName');
    const organizationRaw = getString('institution.organization');
    const legalNameRaw = getString('institution.legalName');
    const taglineRaw = getString('institution.tagline');
    const descriptionRaw = getString('institution.description');
    const urlRaw = getString('institution.url');
    const localeRaw = getString('institution.locale');

    const rawInput: TenantFormInput = {
      institution: {
        name: (nameRaw?.trim() ? nameRaw : currentConfig.institution.name) || '',
        shortName: (shortNameRaw?.trim() ? shortNameRaw : currentConfig.institution.shortName) || '',
        organization: (organizationRaw?.trim() ? organizationRaw : currentConfig.institution.organization) || '',
        legalName: (legalNameRaw?.trim() ? legalNameRaw : currentConfig.institution.legalName) || '',
        tagline: (taglineRaw?.trim() ? taglineRaw : currentConfig.institution.tagline) || '',
        description: (descriptionRaw?.trim() ? descriptionRaw : currentConfig.institution.description) || '',
        url: (urlRaw?.trim() ? urlRaw : currentConfig.institution.url) || '',
        locale: ((localeRaw?.trim() ? localeRaw : currentConfig.institution.locale) || 'pt-BR') as TenantFormInput['institution']['locale'],
      },
      brand: {
        primary: (getString('brand.primary')?.trim() || currentConfig.brand.primary) || '#004E91',
        secondary: getString('brand.secondary')?.trim() || '',
        neutralTint: ((getString('brand.neutralTint')?.trim() || currentConfig.brand.neutralTint) || 'cool') as TenantFormInput['brand']['neutralTint'],
        headerStyle: ((getString('brand.headerStyle')?.trim() || currentConfig.brand.headerStyle) || 'band') as TenantFormInput['brand']['headerStyle'],
      },
      skin: ((getString('skin')?.trim() || currentConfig.skin) || 'institucional-moderno') as TenantFormInput['skin'],
      appearance: ((getString('appearance')?.trim() || currentConfig.appearance) || 'light') as TenantFormInput['appearance'],
      form: {
        radius: ((getString('form.radius')?.trim() || currentConfig.form.radius) || 'soft') as TenantFormInput['form']['radius'],
        elevation: ((getString('form.elevation')?.trim() || currentConfig.form.elevation) || 'layered') as TenantFormInput['form']['elevation'],
      },
      motion: ((getString('motion')?.trim() || currentConfig.motion) || 'subtle') as TenantFormInput['motion'],
      typography: {
        display: getString('typography.display')?.trim() || undefined,
        displayKind: (getString('typography.displayKind') as 'sans' | 'serif') || undefined,
        body: getString('typography.body')?.trim() || undefined,
        bodyKind: (getString('typography.bodyKind') as 'sans' | 'serif') || undefined,
        scale: (getString('typography.scale') as 'compact' | 'default' | 'editorial') || undefined,
        baseSize: getString('typography.baseSize') ? Number(getString('typography.baseSize')) : undefined,
        stylesheet: getString('typography.stylesheet')?.trim() || '',
      },
      features: {
        publicRegistration: getBool('features.publicRegistration'),
        downloads: getBool('features.downloads'),
        semanticSearch: getBool('features.semanticSearch'),
        poweredBy: getBool('features.poweredBy'),
      },
    };

    const parsed = tenantFormSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        message: 'Dados inválidos. Por favor, verifique os campos destacados.',
        fieldErrors: z.flattenError(parsed.error).fieldErrors,
      };
    }

    const validData = parsed.data;

    // ── Validação de Segurança e Processamento dos Logos ──
    interface ProcessedLogo {
      src: string;
      width?: number;
      height?: number;
    }

    async function processLogoSlot(
      currentRef: ImageRef | undefined,
      removeKey: string,
      fileKey: string
    ): Promise<ProcessedLogo | undefined> {
      const remove = formData.get(removeKey) === 'on';
      const file = formData.get(fileKey) as File | null;

      if (remove) {
        return undefined;
      }

      if (file && file.size > 0 && file.name) {
        if (!ALLOWED_LOGO_MIME_TYPES.includes(file.type)) {
          throw new Error('Formato de arquivo não suportado. Utilize apenas imagens PNG, JPEG, SVG ou WebP.');
        }
        if (file.size > MAX_LOGO_FILE_SIZE) {
          throw new Error('O arquivo de logotipo não pode exceder 5 MB.');
        }

        const { stored } = await storeFiles([file], 'marca');
        if (stored[0]) {
          return {
            src: stored[0].url,
            ...(stored[0].width ? { width: stored[0].width } : {}),
            ...(stored[0].height ? { height: stored[0].height } : {}),
          };
        }
      }
      return currentRef
        ? {
            src: currentRef.src,
            ...(currentRef.width ? { width: currentRef.width } : {}),
            ...(currentRef.height ? { height: currentRef.height } : {}),
          }
        : undefined;
    }

    const headerLogo = await processLogoSlot(
      currentConfig.brand.logo?.header,
      'brand.removeLogoHeader',
      'brand.logoHeaderFile'
    );
    const darkLogo = await processLogoSlot(
      currentConfig.brand.logo?.headerDark,
      'brand.removeLogoDark',
      'brand.logoDarkFile'
    );
    const markLogo = await processLogoSlot(
      currentConfig.brand.logo?.mark,
      'brand.removeLogoMark',
      'brand.logoMarkFile'
    );
    const secondaryLogo = await processLogoSlot(
      currentConfig.brand.logo?.secondary,
      'brand.removeLogoSecondary',
      'brand.logoSecondaryFile'
    );

    const headerLogoUrl = headerLogo?.src;
    const darkLogoUrl = darkLogo?.src;
    const markLogoUrl = markLogo?.src;
    const secondaryLogoUrl = secondaryLogo?.src;

    // Limpeza segura de logos antigos que não são mais referenciados em nenhum slot
    const activeLogoUrls = new Set<string>(
      [headerLogoUrl, darkLogoUrl, markLogoUrl, secondaryLogoUrl, markLogoUrl || currentConfig.brand.favicon]
        .filter((url): url is string => Boolean(url))
    );
    const previousLogoUrls = [
      currentConfig.brand.logo?.header?.src,
      currentConfig.brand.logo?.headerDark?.src,
      currentConfig.brand.logo?.mark?.src,
      currentConfig.brand.logo?.secondary?.src,
      currentConfig.brand.favicon,
    ].filter((url): url is string => Boolean(url));

    for (const oldUrl of previousLogoUrls) {
      if (!activeLogoUrls.has(oldUrl)) {
        await deleteStoredFile(oldUrl);
      }
    }

    // ── Navegação ──
    const navLabels = formData.getAll('nav.label') as string[];
    const navHrefs = formData.getAll('nav.href') as string[];
    const navigation: NavItem[] = navLabels
      .map((label, i) => ({ label: label.trim(), href: navHrefs[i]?.trim() ?? '' }))
      .filter((item) => item.label && item.href);

    const skin = skinOf(validData.skin);

    // ── AI ──
    const aiEnabled = getBool('ai.enabled');
    const assistantNameRaw = formData.get('ai.assistantName');
    const assistantName = typeof assistantNameRaw === 'string' ? assistantNameRaw.trim() : '';
    const ai: MemoriaConfig['ai'] = {
      ...currentConfig.ai,
      enabled: formData.has('ai.enabled') ? aiEnabled : currentConfig.ai.enabled,
      assistantName:
        assistantName ||
        (formData.has('ai.enabled') && aiEnabled
          ? 'Assistente do Acervo'
          : currentConfig.ai.assistantName),
    };

    // ── Contato ──
    const emailRaw = formData.get('contact.email');
    const phoneRaw = formData.get('contact.phone');
    const addressRaw = formData.get('contact.address');
    const email = typeof emailRaw === 'string' && emailRaw.trim() ? emailRaw.trim() : undefined;
    const phone = typeof phoneRaw === 'string' && phoneRaw.trim() ? phoneRaw.trim() : undefined;
    const address = typeof addressRaw === 'string' && addressRaw.trim() ? addressRaw.trim() : undefined;

    const contact: MemoriaConfig['contact'] = {
      ...currentConfig.contact,
      ...(formData.has('contact.email') ? { email } : {}),
      ...(formData.has('contact.phone') ? { phone } : {}),
      ...(formData.has('contact.address') ? { address } : {}),
    };
    if (formData.has('contact.email') && !email) {
      delete contact.email;
    }
    if (formData.has('contact.phone') && !phone) {
      delete contact.phone;
    }
    if (formData.has('contact.address') && !address) {
      delete contact.address;
    }

    // ── Vocabulário (só grava quando singular, plural e gênero vêm juntos) ──
    const vocabulary: MemoriaConfig['vocabulary'] = {};
    for (const key of ['group', 'collection', 'item', 'person', 'archive'] as const) {
      const one = (formData.get(`vocabulary.${key}.one`) as string)?.trim();
      const many = (formData.get(`vocabulary.${key}.many`) as string)?.trim();
      const gender = formData.get(`vocabulary.${key}.gender`) as 'f' | 'm' | null;
      if (one && many && gender && (gender === 'f' || gender === 'm')) {
        vocabulary[key] = { one, many, gender };
      }
    }

    const rawBaseSize = validData.typography?.baseSize;
    const safeBaseSize: 15 | 16 | 17 | undefined =
      rawBaseSize === 15 || rawBaseSize === 16 || rawBaseSize === 17 ? rawBaseSize : undefined;

    // ── Montagem do MemoriaConfig final ──
    const config: MemoriaConfig = {
      institution: {
        name: validData.institution.name,
        shortName: validData.institution.shortName || validData.institution.name,
        organization: validData.institution.organization || '',
        legalName: validData.institution.legalName || undefined,
        tagline: validData.institution.tagline || '',
        description: validData.institution.description || '',
        url: validData.institution.url || '',
        locale: validData.institution.locale,
      },
      skin: validData.skin,
      appearance: validData.appearance,
      brand: {
        primary: validData.brand.primary,
        ...(validData.brand.secondary && { secondary: validData.brand.secondary }),
        neutralTint: validData.brand.neutralTint,
        headerStyle: validData.brand.headerStyle,
        favicon: markLogoUrl || currentConfig.brand.favicon,
        logo: {
          ...(headerLogo && {
            header: {
              src: headerLogo.src,
              alt: validData.institution.name,
              ...(headerLogo.width ? { width: headerLogo.width } : {}),
              ...(headerLogo.height ? { height: headerLogo.height } : {}),
            },
          }),
          ...(darkLogo && {
            headerDark: {
              src: darkLogo.src,
              alt: `${validData.institution.name} (Versão Negativa)`,
              ...(darkLogo.width ? { width: darkLogo.width } : {}),
              ...(darkLogo.height ? { height: darkLogo.height } : {}),
            },
          }),
          ...(markLogo && {
            mark: {
              src: markLogo.src,
              alt: validData.institution.name,
              ...(markLogo.width ? { width: markLogo.width } : {}),
              ...(markLogo.height ? { height: markLogo.height } : {}),
            },
          }),
          ...(secondaryLogo && {
            secondary: {
              src: secondaryLogo.src,
              alt: `${validData.institution.name} Secundário`,
              ...(secondaryLogo.width ? { width: secondaryLogo.width } : {}),
              ...(secondaryLogo.height ? { height: secondaryLogo.height } : {}),
            },
          }),
        },
      },
      typography: {
        ...skin.typography,
        ...(validData.typography?.display && { display: validData.typography.display }),
        ...(validData.typography?.displayKind && { displayKind: validData.typography.displayKind }),
        ...(validData.typography?.body && { body: validData.typography.body }),
        ...(validData.typography?.bodyKind && { bodyKind: validData.typography.bodyKind }),
        ...(validData.typography?.scale && { scale: validData.typography.scale }),
        ...(safeBaseSize && { baseSize: safeBaseSize }),
        stylesheet: validData.typography?.stylesheet || currentConfig.typography.stylesheet,
      },
      form: {
        ...skin.form,
        radius: validData.form.radius,
        elevation: validData.form.elevation,
      },
      motion: validData.motion,
      navigation: navigation.length > 0 ? navigation : currentConfig.navigation,
      home: currentConfig.home,
      ai,
      contact,
      features: validData.features,
      ...(Object.keys(vocabulary).length > 0 && { vocabulary }),
    };

    await setSystemSetting(TENANT_CONFIG_KEY, config);
    revalidatePath('/', 'layout');

    return { success: true, message: 'Configurações salvas com sucesso!' };
  } catch (err) {
    logger.error({ error: err, context: 'saveTenantConfig' }, 'Erro ao salvar configuração de aparência');
    return {
      success: false,
      message: 'Ocorreu um erro ao salvar as configurações. Tente novamente.',
    };
  }
}
