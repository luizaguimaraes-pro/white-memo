'use client';

import { useRef, useTransition, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  HiOutlineExclamationTriangle as AlertCircle,
} from 'react-icons/hi2';
import { SKINS } from '@/lib/brand/skins';
import type { MemoriaConfig } from '@/lib/brand/contract';
import type { Vocabulary } from '@/lib/brand/vocabulary';
import {
  tenantFormSchema,
  type TenantFormInput,
  type TenantFormValues,
} from '@/lib/schemas/tenant';
import {
  Field,
  TextArea,
  Select,
  SubmitButton,
  FormError,
} from '@/components/admin/ui';
import { ColorPicker } from '@/components/ui/color-picker';
import { LogoUploader } from './logo-uploader';
import { TypographyPicker } from './typography-picker';
import { saveTenantConfig } from './actions';

interface AparenciaFormProps {
  initialConfig: MemoriaConfig;
  vocabulary: Vocabulary;
}

const VOCABULARY_KEYS = [
  { key: 'group', label: 'Grupo' },
  { key: 'collection', label: 'Coleção' },
  { key: 'item', label: 'Item' },
  { key: 'person', label: 'Pessoa' },
  { key: 'archive', label: 'Acervo' },
] as const;

export function AparenciaForm({ initialConfig, vocabulary }: AparenciaFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const {
    register,
    control,
    setValue,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TenantFormInput, unknown, TenantFormValues>({
    resolver: zodResolver(tenantFormSchema),
    mode: 'onTouched',
    defaultValues: {
      institution: {
        name: initialConfig.institution.name || '',
        shortName: initialConfig.institution.shortName || '',
        organization: initialConfig.institution.organization || '',
        legalName: initialConfig.institution.legalName || '',
        tagline: initialConfig.institution.tagline || '',
        description: initialConfig.institution.description || '',
        url: initialConfig.institution.url || '',
        locale: (initialConfig.institution.locale || 'pt-BR') as TenantFormInput['institution']['locale'],
      },
      brand: {
        primary: initialConfig.brand.primary || '#004E91',
        secondary: initialConfig.brand.secondary || '#6366F1',
        neutralTint: initialConfig.brand.neutralTint || 'cool',
        headerStyle: initialConfig.brand.headerStyle || 'band',
      },
      skin: initialConfig.skin,
      appearance: initialConfig.appearance || 'light',
      form: {
        radius: initialConfig.form?.radius || 'soft',
        elevation: initialConfig.form?.elevation || 'layered',
      },
      motion: initialConfig.motion || 'subtle',
      typography: {
        display: initialConfig.typography?.display || 'Inter',
        displayKind: initialConfig.typography?.displayKind || 'sans',
        body: initialConfig.typography?.body || 'Inter',
        bodyKind: initialConfig.typography?.bodyKind || 'sans',
        scale: initialConfig.typography?.scale || 'default',
        baseSize: initialConfig.typography?.baseSize || 16,
        stylesheet: initialConfig.typography?.stylesheet || '',
      },
      vocabulary: {
        group: {
          one: vocabulary.group?.one || '',
          many: vocabulary.group?.many || '',
          gender: vocabulary.group?.gender || 'm',
        },
        collection: {
          one: vocabulary.collection?.one || '',
          many: vocabulary.collection?.many || '',
          gender: vocabulary.collection?.gender || 'f',
        },
        item: {
          one: vocabulary.item?.one || '',
          many: vocabulary.item?.many || '',
          gender: vocabulary.item?.gender || 'm',
        },
        person: {
          one: vocabulary.person?.one || '',
          many: vocabulary.person?.many || '',
          gender: vocabulary.person?.gender || 'f',
        },
        archive: {
          one: vocabulary.archive?.one || '',
          many: vocabulary.archive?.many || '',
          gender: vocabulary.archive?.gender || 'm',
        },
      },
      features: {
        publicRegistration: Boolean(initialConfig.features?.publicRegistration),
        downloads: Boolean(initialConfig.features?.downloads),
        semanticSearch: Boolean(initialConfig.features?.semanticSearch),
        poweredBy: initialConfig.features?.poweredBy !== false,
      },
    },
  });

  const onSubmit = (_data: TenantFormValues, event?: React.BaseSyntheticEvent) => {
    const form = event?.target as HTMLFormElement | null;
    if (!form) return;
    setServerError(null);

    const formData = new FormData(form);

    startTransition(async () => {
      try {
        const result = await saveTenantConfig(null, formData);
        if (!result.success) {
          setServerError(result.message);
          toast.error(result.message);
        } else {
          toast.success(result.message);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro inesperado ao salvar.';
        setServerError(msg);
        toast.error(msg);
      }
    });
  };

  const onError = () => {
    toast.error('Revise os campos destacados em vermelho antes de salvar.');
  };

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit(onSubmit, onError)}
      className="space-y-10"
      noValidate
    >
      {/* ── Instituição ── */}
      <fieldset className="rounded-card border border-line-subtle bg-raised p-6 shadow-2xs">
        <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
          Instituição
        </legend>
        <p className="mt-1 mb-4 text-xs text-ink-muted">
          Informações institucionais exibidas nos cabeçalhos, rodapés e metadados oficiais do centro de memória.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            label="Nome do Centro de Memória"
            required
            placeholder="Informe o nome oficial do centro de memória"
            {...register('institution.name')}
            error={errors.institution?.name?.message}
            help="Informe a denominação completa e oficial do centro de memória da instituição."
          />
          <Field
            label="Nome curto"
            placeholder="Informe o nome curto"
            {...register('institution.shortName')}
            error={errors.institution?.shortName?.message}
            help="Informe a denominação abreviada para exibição em menus, navegação e breadcrumbs."
          />
          <Field
            label="Organização mantenedora"
            placeholder="Informe a organização mantenedora"
            {...register('institution.organization')}
            error={errors.institution?.organization?.message}
            help="Informe o nome da entidade ou instituição responsável pela manutenção do acervo."
          />
          <Field
            label="Razão social"
            placeholder="Informe a razão social"
            {...register('institution.legalName')}
            error={errors.institution?.legalName?.message}
            help="Informe a razão social jurídica utilizada em termos legais e no rodapé formal."
          />
          <Field
            label="Assinatura (tagline)"
            placeholder="Informe a assinatura ou tagline"
            className="sm:col-span-2"
            {...register('institution.tagline')}
            error={errors.institution?.tagline?.message}
            help="Informe o lema ou frase síntese que define o propósito do centro de memória."
          />
          <TextArea
            label="Descrição"
            rows={3}
            className="sm:col-span-2"
            placeholder="Informe a apresentação do centro de memória"
            {...register('institution.description')}
            error={errors.institution?.description?.message}
            help="Informe o texto de apresentação do centro de memória para visitantes e mecanismos de busca."
          />
          <Field
            label="URL do site"
            type="url"
            placeholder="Informe a URL do site institucional"
            {...register('institution.url')}
            error={errors.institution?.url?.message}
            help="Informe o link oficial da instituição mantenedora na internet."
          />
          <Controller
            control={control}
            name="institution.locale"
            render={({ field }) => (
              <Select
                label="Locale (Idioma/Região)"
                name="institution.locale"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: 'pt-BR', label: 'Português (Brasil)' },
                  { value: 'en-US', label: 'Inglês (Estados Unidos)' },
                  { value: 'es-ES', label: 'Espanhol (Espanha)' },
                ]}
                error={errors.institution?.locale?.message}
              />
            )}
          />
        </div>
      </fieldset>

      {/* ── Marca e Cores ── */}
      <fieldset className="rounded-card border border-line-subtle bg-raised p-6 shadow-2xs">
        <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
          Marca e Cores
        </legend>
        <div className="mt-4 grid gap-6 sm:grid-cols-3">
          <div className="sm:col-span-3 pb-4 border-b border-line-subtle">
            <h3 className="text-sm font-bold text-ink">
              Kit de Logos e Identidade Visual
            </h3>
            <p className="text-xs text-ink-muted mb-4">
              Gerencie as variações oficiais da marca previstas no Manual de Identidade Visual. O sistema aplicará a versão ideal automaticamente em cada contexto.
            </p>
            <LogoUploader
              logos={initialConfig.brand.logo}
              currentLogoUrl={initialConfig.brand.logo?.header?.src || initialConfig.brand.logo?.mark?.src}
            />
          </div>

          <Controller
            control={control}
            name="brand.primary"
            render={({ field }) => (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-ink-2">
                  Cor primária <span className="text-danger-ink">*</span>
                </label>
                <ColorPicker
                  name="brand.primary"
                  value={field.value}
                  onChange={field.onChange}
                />
                {errors.brand?.primary?.message ? (
                  <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
                    <AlertCircle size={13} className="shrink-0" />
                    {errors.brand.primary.message}
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted">A escala cromática do tema é derivada desta cor.</span>
                )}
              </div>
            )}
          />

          <Controller
            control={control}
            name="brand.secondary"
            render={({ field }) => (
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-ink-2">
                  Cor secundária (opcional)
                </label>
                <ColorPicker
                  name="brand.secondary"
                  value={field.value || ''}
                  onChange={field.onChange}
                />
                {errors.brand?.secondary?.message ? (
                  <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-danger-ink animate-in fade-in-50 duration-150">
                    <AlertCircle size={13} className="shrink-0" />
                    {errors.brand.secondary.message}
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted">Usada para destaques, tags e acentos visuais.</span>
                )}
              </div>
            )}
          />

          <Controller
            control={control}
            name="brand.neutralTint"
            render={({ field }) => (
              <Select
                label="Matiz dos neutros"
                name="brand.neutralTint"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: 'pure', label: 'Puro (cinza)' },
                  { value: 'warm', label: 'Quente' },
                  { value: 'cool', label: 'Frio' },
                  { value: 'brand', label: 'Marca' },
                ]}
                error={errors.brand?.neutralTint?.message}
                help="Adapta a temperatura dos fundos e bordas."
              />
            )}
          />

          <div className="sm:col-span-3">
            <Controller
              control={control}
              name="brand.headerStyle"
              render={({ field }) => (
                <Select
                  label="Estilo do cabeçalho"
                  name="brand.headerStyle"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: 'band', label: 'Faixa Institucional (cor da marca no topo)' },
                    { value: 'clean', label: 'Claro Contemporâneo (fundo claro com fio de marca)' },
                  ]}
                  error={errors.brand?.headerStyle?.message}
                  help="Determina o formato do cabeçalho público principal."
                />
              )}
            />
          </div>
        </div>
      </fieldset>

      {/* ── Estilo Visual ── */}
      <fieldset className="rounded-card border border-line-subtle bg-raised p-6 shadow-2xs">
        <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
          Estilo Visual
        </legend>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Controller
            control={control}
            name="skin"
            render={({ field }) => (
              <Select
                label="Skin"
                name="skin"
                value={field.value}
                onValueChange={field.onChange}
                options={Object.entries(SKINS).map(([id, s]) => ({
                  value: id,
                  label: `${s.label} — ${s.audience.slice(0, 45)}…`,
                }))}
                error={errors.skin?.message}
                help="Arquétipo estrutural e composicional."
              />
            )}
          />

          <Controller
            control={control}
            name="appearance"
            render={({ field }) => (
              <Select
                label="Aparência"
                name="appearance"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: 'light', label: 'Claro' },
                  { value: 'dark', label: 'Escuro' },
                  { value: 'system', label: 'Automático (sistema)' },
                ]}
                error={errors.appearance?.message}
                help="Tema padrão aplicado à navegação."
              />
            )}
          />

          <Controller
            control={control}
            name="form.radius"
            render={({ field }) => (
              <Select
                label="Raio dos cantos"
                name="form.radius"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: 'sharp', label: 'Reto' },
                  { value: 'soft', label: 'Suave' },
                  { value: 'round', label: 'Arredondado' },
                ]}
                error={errors.form?.radius?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="form.elevation"
            render={({ field }) => (
              <Select
                label="Elevação"
                name="form.elevation"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: 'flat', label: 'Plano' },
                  { value: 'layered', label: 'Camadas (sombras)' },
                ]}
                error={errors.form?.elevation?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="motion"
            render={({ field }) => (
              <Select
                label="Animações"
                name="motion"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: 'none', label: 'Nenhuma' },
                  { value: 'subtle', label: 'Sutil' },
                  { value: 'expressive', label: 'Expressiva' },
                ]}
                error={errors.motion?.message}
              />
            )}
          />
        </div>
      </fieldset>

      {/* ── Tipografia e Identidade de Fontes ── */}
      <fieldset className="rounded-card border border-line-subtle bg-raised p-6 shadow-2xs">
        <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
          Tipografia e Identidade de Fontes
        </legend>
        <div className="mt-4">
          <TypographyPicker
            control={control}
            setValue={setValue}
            watch={watch}
            error={errors.typography?.stylesheet?.message}
          />
        </div>
      </fieldset>

      {/* ── Vocabulário ── */}
      <fieldset className="rounded-card border border-line-subtle bg-raised p-6 shadow-2xs">
        <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
          Vocabulário
        </legend>
        <p className="mt-1 mb-4 text-xs text-ink-muted">
          Como a instituição nomeia suas próprias peças e agrupamentos documentais. Deixe em branco para utilizar os padrões do sistema.
        </p>

        <div className="mt-4 space-y-4">
          {VOCABULARY_KEYS.map(({ key, label }) => (
            <div key={key} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1 sm:pb-2">
                <span className="text-xs font-bold tracking-wider text-ink uppercase">
                  {label}
                </span>
                <span className="text-[11px] text-ink-muted">Identificador padrão</span>
              </div>

              <Field
                label="Singular"
                placeholder="Informe o termo no singular"
                {...register(`vocabulary.${key}.one` as const)}
                error={errors.vocabulary?.[key]?.one?.message}
                help="Informe o termo institucional no singular para este conceito arquivístico."
              />

              <Field
                label="Plural"
                placeholder="Informe o termo no plural"
                {...register(`vocabulary.${key}.many` as const)}
                error={errors.vocabulary?.[key]?.many?.message}
                help="Informe o termo institucional no plural para este conceito arquivístico."
              />

              <Controller
                control={control}
                name={`vocabulary.${key}.gender` as const}
                render={({ field }) => (
                  <Select
                    label="Gênero gramatical"
                    name={`vocabulary.${key}.gender`}
                    value={field.value}
                    onValueChange={field.onChange}
                    options={[
                      { value: 'm', label: 'Masculino (o / os)' },
                      { value: 'f', label: 'Feminino (a / as)' },
                    ]}
                    help="Informe o gênero gramatical para concordância correta de artigos e pronomes."
                    error={errors.vocabulary?.[key]?.gender?.message}
                  />
                )}
              />
            </div>
          ))}
        </div>
      </fieldset>

      {/* ── Funcionalidades ── */}
      <fieldset className="rounded-card border border-line-subtle bg-raised p-6 shadow-2xs">
        <legend className="px-2 text-xs font-bold tracking-widest text-ink-muted uppercase">
          Funcionalidades
        </legend>
        <p className="mt-1 mb-4 text-xs text-ink-muted">
          Habilite ou restrinja módulos disponíveis para o público no acervo.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <Controller
            control={control}
            name="features.publicRegistration"
            render={({ field }) => (
              <label className="flex items-start gap-3 cursor-pointer rounded-card border border-line-subtle p-3 hover:bg-surface-2 transition-colors">
                <input
                  type="checkbox"
                  name="features.publicRegistration"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded-sm border border-line accent-[var(--t-action-primary-bg)] cursor-pointer"
                />
                <div>
                  <span className="block text-sm font-semibold text-ink">Cadastro público</span>
                  <span className="block text-xs text-ink-muted">Permite registro de novos visitantes.</span>
                </div>
              </label>
            )}
          />

          <Controller
            control={control}
            name="features.downloads"
            render={({ field }) => (
              <label className="flex items-start gap-3 cursor-pointer rounded-card border border-line-subtle p-3 hover:bg-surface-2 transition-colors">
                <input
                  type="checkbox"
                  name="features.downloads"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded-sm border border-line accent-[var(--t-action-primary-bg)] cursor-pointer"
                />
                <div>
                  <span className="block text-sm font-semibold text-ink">Downloads</span>
                  <span className="block text-xs text-ink-muted">Download de arquivos em alta resolução.</span>
                </div>
              </label>
            )}
          />

          <input
            type="hidden"
            name="features.semanticSearch"
            value={initialConfig.features?.semanticSearch ? 'true' : 'false'}
          />

          <Controller
            control={control}
            name="features.poweredBy"
            render={({ field }) => (
              <label className="flex items-start gap-3 cursor-pointer rounded-card border border-line-subtle p-3 hover:bg-surface-2 transition-colors">
                <input
                  type="checkbox"
                  name="features.poweredBy"
                  checked={field.value}
                  onChange={(e) => field.onChange(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded-sm border border-line accent-[var(--t-action-primary-bg)] cursor-pointer"
                />
                <div>
                  <span className="block text-sm font-semibold text-ink">Assinatura no rodapé</span>
                  <span className="block text-xs text-ink-muted">Exibe créditos &quot;Desenvolvido com White Memo&quot;.</span>
                </div>
              </label>
            )}
          />
        </div>
      </fieldset>

      <FormError message={serverError ?? undefined} />

      {/* ── Submit & Status ── */}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <SubmitButton loading={isSubmitting || isPending}>
          Salvar configuração
        </SubmitButton>
        <p className="text-xs text-ink-muted">
          As alterações de identidade e comportamento visual são aplicadas imediatamente após salvar.
        </p>
      </div>
    </form>
  );
}
