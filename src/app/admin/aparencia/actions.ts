'use server';

import { revalidatePath } from 'next/cache';
import { CAN_EDIT, requireRole } from '@/lib/auth';
import { setSystemSetting } from '@/lib/system-settings';
import { TENANT_CONFIG_KEY, getTenantConfig } from '@/lib/brand/tenant';
import { skinOf } from '@/lib/brand/skins';
import type { MemoriaConfig, NavItem } from '@/lib/brand/contract';

import { storeFiles, deleteStoredFile } from '@/lib/uploads';

/**
 * Salva a configuração completa do tenant no banco de dados.
 *
 * Recebe FormData do formulário da tela de Aparência, monta o MemoriaConfig
 * e persiste na chave `tenant_config` do SystemSetting. Invalida o cache
 * para que a próxima requisição já use a nova configuração.
 */
export async function saveTenantConfig(_prevState: unknown, formData: FormData): Promise<{ success: boolean; message: string }> {
    try {
      await requireRole(CAN_EDIT, '/admin');

      const currentConfig = await getTenantConfig();

      // ── Logo / Ícone da Marca ──
      let markLogoUrl: string | undefined = currentConfig.brand.logo?.mark?.src;
      const removeMark = formData.get('brand.removeLogoMark') === 'on';
      const markFile = formData.get('brand.logoMarkFile') as File | null;
      
      if (removeMark) {
        if (markLogoUrl) await deleteStoredFile(markLogoUrl);
        markLogoUrl = undefined;
      } else if (markFile && markFile.size > 0 && markFile.name) {
        const { stored } = await storeFiles([markFile], 'marca');
        if (stored[0]) {
          if (markLogoUrl) await deleteStoredFile(markLogoUrl);
          markLogoUrl = stored[0].url;
        }
      }

      // ── Instituição ──
      const institution: MemoriaConfig['institution'] = {
        name: formData.get('institution.name') as string || currentConfig.institution.name,
        shortName: formData.get('institution.shortName') as string || currentConfig.institution.shortName,
        organization: formData.get('institution.organization') as string || currentConfig.institution.organization,
        legalName: formData.get('institution.legalName') as string || currentConfig.institution.legalName,
        tagline: formData.get('institution.tagline') as string || currentConfig.institution.tagline,
        description: formData.get('institution.description') as string || currentConfig.institution.description,
        url: formData.get('institution.url') as string || currentConfig.institution.url,
        locale: formData.get('institution.locale') as string || currentConfig.institution.locale,
      };

      // ── Marca ──
      const primary = formData.get('brand.primary') as string || currentConfig.brand.primary;
      const secondary = (formData.get('brand.secondary') as string) || undefined;
      const neutralTint = (formData.get('brand.neutralTint') as string || 'cool') as MemoriaConfig['brand']['neutralTint'];

      // ── Skin & Aparência ──
      const skinId = (formData.get('skin') as string || currentConfig.skin) as MemoriaConfig['skin'];
      const appearance = (formData.get('appearance') as string || 'light') as MemoriaConfig['appearance'];
      const skin = skinOf(skinId);

      // ── Forma ──
      const radius = (formData.get('form.radius') as string || 'soft') as MemoriaConfig['form']['radius'];
      const elevation = (formData.get('form.elevation') as string || 'layered') as MemoriaConfig['form']['elevation'];

      // ── Navegação ──
      const navLabels = formData.getAll('nav.label') as string[];
      const navHrefs = formData.getAll('nav.href') as string[];
      const navigation: NavItem[] = navLabels
        .map((label, i) => ({ label: label.trim(), href: navHrefs[i]?.trim() ?? '' }))
        .filter((item) => item.label && item.href);

      // ── AI ──
      const aiEnabled = formData.get('ai.enabled') === 'on';
      const ai: MemoriaConfig['ai'] = {
        enabled: aiEnabled,
        assistantName: formData.get('ai.assistantName') as string || 'Assistente do Acervo',
        greeting: formData.get('ai.greeting') as string || '',
        scope: formData.get('ai.scope') as string || '',
        tone: formData.get('ai.tone') as string || '',
      };

      // ── Contato ──
      const contact: MemoriaConfig['contact'] = {
        email: formData.get('contact.email') as string || undefined,
        phone: formData.get('contact.phone') as string || undefined,
        address: formData.get('contact.address') as string || undefined,
      };

      // ── Features ──
      const getBool = (key: string) => {
        const val = formData.get(key);
        return val === 'on' || val === 'true' || val === '1';
      };

      const features: MemoriaConfig['features'] = {
        publicRegistration: getBool('features.publicRegistration'),
        downloads: getBool('features.downloads'),
        semanticSearch: getBool('features.semanticSearch'),
        poweredBy: getBool('features.poweredBy'),
      };

      // ── Vocabulário ──
      const vocabulary: MemoriaConfig['vocabulary'] = {};
      for (const key of ['group', 'collection', 'item', 'person', 'archive'] as const) {
        const one = formData.get(`vocabulary.${key}.one`) as string;
        const many = formData.get(`vocabulary.${key}.many`) as string;
        const gender = formData.get(`vocabulary.${key}.gender`) as 'f' | 'm';
        if (one && many && gender) {
          vocabulary[key] = { one, many, gender };
        }
      }

      // ── Montagem do MemoriaConfig ──
      const config: MemoriaConfig = {
        institution,
        skin: skinId,
        appearance,
        brand: {
          primary,
          ...(secondary && { secondary }),
          neutralTint,
          logo: markLogoUrl
            ? {
                ...currentConfig.brand.logo,
                mark: { src: markLogoUrl, alt: institution.name },
              }
            : currentConfig.brand.logo
              ? { ...currentConfig.brand.logo, mark: undefined }
              : undefined,
        },
        typography: {
          ...skin.typography,
          stylesheet: formData.get('typography.stylesheet') as string || currentConfig.typography.stylesheet,
        },
        form: { ...skin.form, radius, elevation },
        motion: (formData.get('motion') as MemoriaConfig['motion']) || skin.motion,
        navigation: navigation.length > 0 ? navigation : currentConfig.navigation,
        home: currentConfig.home, // Home é editada em /admin/home, não aqui
        ai,
        contact,
        features,
        ...(Object.keys(vocabulary).length > 0 && { vocabulary }),
      };

      await setSystemSetting(TENANT_CONFIG_KEY, config);
      revalidatePath('/', 'layout');
      return { success: true, message: 'Configurações salvas com sucesso!' };
    } catch (err) {
      console.error('Erro ao salvar configuração:', err);
      return { success: false, message: 'Ocorreu um erro ao salvar as configurações. Tente novamente.' };
    }
}
