'use client';

import { Fragment, useState, useRef, useTransition, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { savePerson } from '@/app/admin/actions';
import { personFormSchema, type PersonFormValues, type PersonFormInput } from '@/lib/schemas/person';

const RichTextEditor = dynamic(
  () => import('@/components/admin/rich-text-editor').then((mod) => mod.RichTextEditor),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[160px] rounded-lg border border-line-subtle bg-surface animate-pulse" />
    ),
  }
);
import { PublishStatus } from '@/generated/prisma';
import { slugify } from '@/lib/utils/strings';
import { cn } from '@/lib/utils';
import {
  Field,
  TextArea,
  Select,
  Checkbox,
  SubmitButton,
  FormError,
  SlugField,
  Card,
} from '@/components/admin/ui';
import {
  HiOutlinePhoto,
  HiOutlineIdentification,
  HiOutlineFolder,
  HiOutlinePlus,
  HiOutlineTrash,
} from 'react-icons/hi2';
import { CoverField } from '@/components/admin/cover-field';
import { FileDrop, type PendingUploadEntry, type FileDropExternalActions } from '@/components/admin/file-drop';
import { MediaList } from '@/components/admin/media-list';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftChecked,
  draftValue,
  draftMediaList,
  useFormDraft,
} from '@/lib/admin/use-form-draft';

export const ROLE_PRESET_COLORS = [
  { name: 'Padrão', hex: '' },
  { name: 'Vinho', hex: '#9F1239' },
  { name: 'Vermelho', hex: '#E11D48' },
  { name: 'Laranja', hex: '#D97706' },
  { name: 'Verde', hex: '#059669' },
  { name: 'Azul', hex: '#2563EB' },
  { name: 'Ciano', hex: '#0284C7' },
  { name: 'Roxo', hex: '#7C3AED' },
  { name: 'Grafite', hex: '#475569' },
] as const;

export interface PersonFormData {
  id?: string;
  slug?: string;
  name?: string;
  biography?: string | null;
  role?: string | null;
  roles?: Array<{ id?: string; title: string; period?: string | null; color?: string | null }>;
  birthDate?: string | null;
  deathDate?: string | null;
  featured?: boolean;
  showCollections?: boolean;
  showItems?: boolean;
  status?: string;
  coverUrl?: string | null;
  albumImages?: Array<{
    id: string;
    url: string;
    fileName?: string;
    originalName?: string | null;
    mimeType?: string | null;
    sizeBytes?: number | null;
    checksum?: string | null;
    caption: string | null;
    event?: string | null;
    locationCountry?: string | null;
    locationState?: string | null;
    locationCity?: string | null;
    dateText?: string | null;
    peopleText?: string | null;
    rights?: string | null;
  }>;
}

function PersonFormFields({
  formRef,
  value,
  person,
  canPublish,
  accept,
  maxBytes,
  saved,
  serverError,
  setServerError,
  isPending,
  startTransition,
}: {
  formRef: React.RefObject<HTMLFormElement | null>;
  value: (name: string, fallback: string | null | undefined) => string | null | undefined;
  person: PersonFormData;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
  saved: ReturnType<typeof useFormDraft>['restored'];
  serverError: string | null;
  setServerError: (err: string | null) => void;
  isPending: boolean;
  startTransition: (callback: () => Promise<void>) => void;
}) {
  const initialName = value('name', person.name) ?? '';
  const initialSlug = value('slug', person.slug) ?? '';
  const isNew = !person.id;

  const [isCustomSlug, setIsCustomSlug] = useState(
    Boolean(initialSlug && initialSlug !== slugify(initialName))
  );

  const [roles, setRoles] = useState<Array<{ id?: string; title: string; period: string; color?: string | null }>>(() => {
    if (person.roles && person.roles.length > 0) {
      return person.roles.map((r) => ({
        id: r.id,
        title: r.title,
        period: r.period ?? '',
        color: r.color ?? null,
      }));
    }
    if (person.role) {
      return [{ title: person.role, period: '', color: null }];
    }
    return [];
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PersonFormInput, unknown, PersonFormValues>({
    resolver: zodResolver(personFormSchema),
    mode: 'onTouched',
    defaultValues: {
      id: person.id,
      name: initialName,
      slug: initialSlug,
      role: value('role', person.role) ?? '',
      biography: value('biography', person.biography) ?? '',
      status: (value('status', person.status ?? PublishStatus.RASCUNHO) as PersonFormValues['status']) ?? PublishStatus.RASCUNHO,
      birthDate: value('birthDate', person.birthDate) ?? '',
      deathDate: value('deathDate', person.deathDate) ?? '',
      featured: draftChecked(saved, 'featured', person.featured),
      showCollections: draftChecked(saved, 'showCollections', person.showCollections ?? true),
      showItems: draftChecked(saved, 'showItems', person.showItems ?? true),
    },
  });

  const slugValue = watch('slug') ?? '';
  const nameProps = register('name');

  const [pendingAlbumEntries, setPendingAlbumEntries] = useState<PendingUploadEntry[]>([]);
  const albumDropActionsRef = useRef<FileDropExternalActions | null>(null);
  const pendingAlbumItems = useMemo(
    () =>
      pendingAlbumEntries.map((entry) => ({
        id: entry.tempId,
        url: entry.previewUrl ?? '',
        thumbnailUrl: entry.previewUrl,
        fileName: entry.file.name,
        originalName: entry.file.name,
        mimeType: entry.file.type || 'image/*',
        sizeBytes: entry.file.size,
        checksum: null,
        caption: entry.caption || null,
      })),
    [pendingAlbumEntries],
  );

  const onSubmit = async () => {
    if (!formRef.current) return;
    setServerError(null);
    const formData = new FormData(formRef.current);
    formData.set('slug', slugValue);

    startTransition(async () => {
      try {
        const result = await savePerson({}, formData);
        if (result?.error) {
          setServerError(result.error);
          toast.error(result.error);
        } else {
          toast.success(isNew ? 'Personalidade criada com sucesso!' : 'Alterações salvas com sucesso!');
        }
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'digest' in err &&
          typeof (err as { digest: string }).digest === 'string' &&
          (err as { digest: string }).digest.startsWith('NEXT_REDIRECT')
        ) {
          toast.success(isNew ? 'Personalidade criada com sucesso!' : 'Personalidade atualizada com sucesso!');
          throw err;
        }
        const msg = err instanceof Error ? err.message : 'Ocorreu um erro ao salvar a personalidade.';
        setServerError(msg);
        toast.error(msg);
      }
    });
  };

  const onError = () => {
    toast.error('Por favor, revise os campos destacados em vermelho.');
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(onSubmit, onError)}
      className="pb-24"
    >
      {person.id && <input type="hidden" name="id" value={person.id} />}
      {person.featured && <input type="hidden" name="featured" value="on" />}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Coluna Principal: Identificação, Retrato Oficial e Álbum */}
        <div className="flex flex-col gap-8 lg:col-span-2">
          <Card
            title="Identificação Principal"
            hint="Informe o nome oficial, identificador permanente na URL, cargo ou atuação destacada e a biografia da personalidade."
            icon={<HiOutlineIdentification className="size-4 text-action" />}
          >
            <Field
              label="Nome"
              required
              placeholder="Informe o nome completo da personalidade"
              {...nameProps}
              onChange={(e) => {
                nameProps.onChange(e);
                const val = e.target.value;
                if (!isCustomSlug) {
                  setValue('slug', slugify(val), { shouldValidate: true });
                }
              }}
              error={errors.name?.message}
              help="Informe o nome oficial e público da personalidade para exibição no acervo e nas citações."
            />
            <SlugField
              prefix="/p/"
              value={slugValue}
              onChange={(e) => setValue('slug', e.target.value, { shouldValidate: true })}
              isManual={isCustomSlug}
              onManualChange={(manual) => {
                setIsCustomSlug(manual);
                if (!manual) {
                  setValue('slug', slugify(getValues('name')), { shouldValidate: true });
                }
              }}
              error={errors.slug?.message}
              placeholder="Informe o identificador gerado automaticamente do nome"
              manualPlaceholder="Informe o identificador exclusivo da personalidade na URL"
              help="Informe o identificador exclusivo permanente na URL para acesso direto à página da personalidade."
            />
            {/* Cargos e Períodos de Atuação */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-sm font-semibold text-ink-1">
                    Cargos e Períodos de Atuação
                  </label>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Adicione os cargos exercidos e os respectivos períodos de mandato ou atuação (ex: 2014 a 2025). Pode adicionar múltiplos cargos ou deixar em branco.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRoles((prev) => [...prev, { title: '', period: '', color: null }])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-action/30 bg-action/10 px-3 py-1.5 text-xs font-semibold text-action hover:bg-action/20 transition-colors cursor-pointer"
                >
                  <HiOutlinePlus className="size-3.5" />
                  Adicionar cargo
                </button>
              </div>

              {roles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line-subtle p-4 text-center bg-surface-muted/30">
                  <p className="text-xs text-ink-muted">
                    Nenhum cargo adicionado. A personalidade não terá cargos exibidos no perfil.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRoles([{ title: '', period: '', color: null }])}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-action hover:underline cursor-pointer"
                  >
                    <HiOutlinePlus className="size-3" />
                    Adicionar primeiro cargo
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {roles.map((r, index) => (
                    <div
                      key={r.id ?? `role-${index}`}
                      className="group flex flex-col gap-3 rounded-xl border border-line-subtle bg-surface-muted/30 p-3.5 transition-colors hover:border-line"
                    >
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <div className="flex-1">
                          <label className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
                            Cargo ou Função
                          </label>
                          <input
                            type="text"
                            value={r.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRoles((prev) =>
                                prev.map((item, i) => (i === index ? { ...item, title: val } : item))
                              );
                            }}
                            placeholder="Cargo ou função (ex: Presidente)"
                            className="w-full rounded-lg border border-line-subtle bg-surface-elevated px-3 py-1.5 text-sm text-ink-1 placeholder:text-ink-muted focus:border-action focus:outline-none focus:ring-1 focus:ring-action"
                          />
                        </div>

                        <div className="sm:w-48">
                          <label className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
                            Período de Atuação
                          </label>
                          <input
                            type="text"
                            value={r.period}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRoles((prev) =>
                                prev.map((item, i) => (i === index ? { ...item, period: val } : item))
                              );
                            }}
                            placeholder="Período (ex: 2014 a 2025)"
                            className="w-full rounded-lg border border-line-subtle bg-surface-elevated px-3 py-1.5 text-sm text-ink-1 placeholder:text-ink-muted focus:border-action focus:outline-none focus:ring-1 focus:ring-action"
                          />
                        </div>

                        <div className="sm:w-44">
                          <label className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
                            Cor da Etiqueta
                          </label>
                          <div className="flex items-center gap-2">
                            <div className="relative size-8 shrink-0 overflow-hidden rounded-lg border border-line-subtle shadow-xs">
                              <input
                                type="color"
                                aria-label={`Cor da etiqueta do cargo ${r.title || index + 1}`}
                                value={r.color || '#e11d48'}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setRoles((prev) =>
                                    prev.map((item, i) => (i === index ? { ...item, color: val } : item))
                                  );
                                }}
                                title="Escolher cor personalizada"
                                className="absolute -inset-2 size-12 cursor-pointer appearance-none bg-transparent outline-none"
                              />
                            </div>
                            <input
                              type="text"
                              value={r.color ?? ''}
                              onChange={(e) => {
                                let val = e.target.value.trim();
                                if (val && !val.startsWith('#')) val = '#' + val;
                                setRoles((prev) =>
                                  prev.map((item, i) => (i === index ? { ...item, color: val || null } : item))
                                );
                              }}
                              placeholder="#HEX"
                              maxLength={7}
                              className="w-full rounded-lg border border-line-subtle bg-surface-elevated px-2 py-1.5 text-xs font-mono uppercase text-ink-1 placeholder:text-ink-muted focus:border-action focus:outline-none focus:ring-1 focus:ring-action"
                            />
                            {r.color && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRoles((prev) =>
                                    prev.map((item, i) => (i === index ? { ...item, color: null } : item))
                                  );
                                }}
                                title="Remover cor personalizada"
                                className="text-xs text-ink-muted hover:text-ink-1 px-1 font-bold"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setRoles((prev) => prev.filter((_, i) => i !== index))}
                          title="Remover este cargo"
                          className="self-end sm:self-center mt-auto sm:mt-5 p-2 text-ink-muted hover:text-danger rounded-lg hover:bg-danger/10 transition-colors cursor-pointer"
                        >
                          <HiOutlineTrash className="size-4" />
                          <span className="sr-only">Remover cargo</span>
                        </button>
                      </div>

                      {/* Paleta rápida de cores e pré-visualização da etiqueta */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-line-subtle/50 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] uppercase font-semibold text-ink-muted tracking-wider mr-1">Cores:</span>
                          {ROLE_PRESET_COLORS.map((preset) => {
                            const isSelected = preset.hex ? r.color?.toUpperCase() === preset.hex.toUpperCase() : !r.color;
                            return (
                              <button
                                key={preset.name}
                                type="button"
                                title={preset.name}
                                onClick={() => {
                                  setRoles((prev) =>
                                    prev.map((item, i) => (i === index ? { ...item, color: preset.hex || null } : item))
                                  );
                                }}
                                className={cn(
                                  "size-5 rounded-full border transition-all cursor-pointer",
                                  isSelected ? "ring-2 ring-action ring-offset-1 scale-110 border-ink-1" : "border-line hover:scale-110",
                                  !preset.hex && "bg-surface-elevated border-line flex items-center justify-center text-[9px] text-ink-muted"
                                )}
                                style={preset.hex ? { backgroundColor: preset.hex } : undefined}
                              >
                                {!preset.hex && "✕"}
                              </button>
                            );
                          })}
                        </div>

                        {/* Pré-visualização ao vivo da etiqueta */}
                        {r.title.trim() && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] uppercase font-semibold text-ink-muted tracking-wider">Prévia:</span>
                            <div
                              className="inline-flex items-center gap-1.5 rounded-lg border border-line-subtle bg-surface-elevated/80 px-2.5 py-1 text-xs shadow-xs"
                              style={
                                r.color
                                  ? {
                                      borderColor: `${r.color}40`,
                                      backgroundColor: `${r.color}15`,
                                    }
                                  : undefined
                              }
                            >
                              {r.color && (
                                <span
                                  className="size-1.5 rounded-full shrink-0"
                                  style={{ backgroundColor: r.color }}
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className="font-bold uppercase tracking-wider text-ink-1 text-[11px]"
                                style={r.color ? { color: r.color } : undefined}
                              >
                                {r.title}
                              </span>
                              {r.period && (
                                <>
                                  <span
                                    className="text-ink-muted/40 font-light"
                                    style={r.color ? { color: `${r.color}60` } : undefined}
                                  >
                                    •
                                  </span>
                                  <span
                                    className="text-[10px] font-medium text-ink-2"
                                    style={r.color ? { color: `${r.color}dd` } : undefined}
                                  >
                                    {r.period}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Hidden inputs para submissão do formulário */}
              <input
                type="hidden"
                name="rolesJson"
                value={JSON.stringify(roles.filter((r) => r.title.trim()))}
              />
              <input
                type="hidden"
                name="role"
                value={roles.find((r) => r.title.trim())?.title ?? ''}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-ink-2">
                Biografia
              </label>
              <Controller
                control={control}
                name="biography"
                render={({ field }) => (
                  <>
                    <RichTextEditor
                      value={field.value ?? ''}
                      onChange={(html) => field.onChange(html)}
                    />
                    <input
                      type="hidden"
                      name="biography"
                      value={field.value ?? ''}
                    />
                  </>
                )}
              />
              {errors.biography && (
                <span className="text-xs text-danger-ink">
                  {errors.biography.message}
                </span>
              )}
              <span className="text-xs text-ink-muted leading-relaxed">
                Informe a narrativa biográfica completa com formatações de texto (negrito, itálico, sublinhado), títulos, alinhamento/centralização e listas.
              </span>
            </div>
          </Card>

          <Card
            title="Retrato Oficial"
            hint="Fotografia oficial ou retrato que identifica a personalidade na vitrine biográfica, citações e cartões do centro de memória."
            icon={<HiOutlinePhoto className="size-4 text-action" />}
          >
            <CoverField
              name="capa"
              currentUrl={person.coverUrl ?? null}
              initialFile={saved?.files.capa}
              accept={accept}
              maxBytes={maxBytes}
            />
          </Card>

          <Card
            title="Álbum Pessoal"
            hint="Fotografias históricas, documentos e registros arquivísticos que compõem a trajetória da personalidade. Arraste para reordenar."
            icon={<HiOutlinePhoto className="size-4 text-action" />}
          >
            <FileDrop
              name="albumFiles"
              accept={accept}
              maxBytes={maxBytes}
              captionName="albumLegendasNovas"
              hasExistingFiles={(person.albumImages ?? []).length > 0}
              initialFiles={draftMediaList(saved, 'albumFiles')}
              hideQueueList
              onPendingEntriesChange={setPendingAlbumEntries}
              onRegisterActions={(actions) => {
                albumDropActionsRef.current = actions;
              }}
            />

            <MediaList
              items={(person.albumImages ?? []).map((image) => ({
                id: image.id,
                url: image.url,
                fileName: image.fileName ?? 'Foto do álbum',
                originalName: image.originalName,
                mimeType: image.mimeType ?? 'image/*',
                sizeBytes: image.sizeBytes ?? null,
                checksum: image.checksum,
                caption: image.caption,
                event: image.event ?? null,
                locationCountry: image.locationCountry ?? null,
                locationState: image.locationState ?? null,
                locationCity: image.locationCity ?? null,
                dateText: image.dateText ?? null,
                peopleText: image.peopleText ?? null,
                rights: image.rights ?? null,
              }))}
              pendingItems={pendingAlbumItems}
              orderName="ordemAlbum"
              captionPrefix="albumLegenda:"
              metadataPrefix="albumMeta:"
              removeName="removerAlbum"
              captionPlaceholder="Informe a legenda explicativa"
              showCover={false}
              coverName={null}
              onDropNewFiles={(dropped) => albumDropActionsRef.current?.addFiles(dropped)}
              onRemovePending={(tempId) => albumDropActionsRef.current?.removeFileByTempId(tempId)}
              onUpdatePendingCaption={(tempId, cap) => albumDropActionsRef.current?.updateCaptionByTempId(tempId, cap)}
              onUpdatePendingFraming={(tempId, fp, fm) => albumDropActionsRef.current?.updateFramingByTempId(tempId, fp, fm)}
            />
          </Card>
        </div>

        {/* Coluna Lateral: Organização & Publicação */}
        <div className="flex flex-col gap-8">
          <Card
            title="Organização & Publicação"
            hint="Defina a situação de visibilidade e marcos cronológicos de nascimento e falecimento deste perfil."
            icon={<HiOutlineFolder className="size-4 text-action" />}
          >
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  label="Situação"
                  name="status"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[
                    { value: PublishStatus.RASCUNHO, label: 'Rascunho' },
                    { value: PublishStatus.EM_REVISAO, label: 'Em revisão' },
                    ...(canPublish
                      ? [
                          { value: PublishStatus.APROVADO, label: 'Aprovado' },
                          { value: PublishStatus.PUBLICADO, label: 'Publicado' },
                        ]
                      : []),
                  ]}
                  help="Informe a situação de visibilidade. Apenas perfis marcados como 'Publicado' são exibidos na vitrine de personalidades."
                  error={errors.status?.message}
                />
              )}
            />
            <Field
              label="Data de nascimento"
              type="date"
              placeholder="Informe a data de nascimento"
              {...register('birthDate')}
              defaultValue={value('birthDate', person.birthDate) || undefined}
              error={errors.birthDate?.message}
              help="Informe a data em que a personalidade nasceu para fins de catalogação e linha do tempo."
            />
            <Field
              label="Data de falecimento"
              type="date"
              placeholder="Informe a data de falecimento"
              {...register('deathDate')}
              defaultValue={value('deathDate', person.deathDate) || undefined}
              error={errors.deathDate?.message}
              help="Informe a data de falecimento da personalidade. Deixe este campo em branco para personalidades vivas."
            />
            <Checkbox
              label="Aparecer Coleções Vinculadas?"
              name="showCollections"
              defaultChecked={draftChecked(saved, 'showCollections', person.showCollections ?? true)}
              help="Marque esta opção para exibir as coleções e registros vinculados a esta personalidade em seu perfil público."
            />
            <Checkbox
              label="Exibir Itens no Acervo?"
              name="showItems"
              defaultChecked={draftChecked(saved, 'showItems', person.showItems ?? true)}
              help="Marque esta opção para exibir os documentos e itens do acervo em que esta personalidade é citada ou retratada."
            />
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-subtle bg-raised/95 backdrop-blur-xl">
        <div className="container-memo flex flex-wrap items-center gap-4 py-3">
          <FormError message={serverError ?? undefined} />
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/admin/personalidades"
              className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover transition-colors"
            >
              Cancelar
            </Link>
            <SubmitButton
              loading={isSubmitting || isPending}
              loadingTitle={person.id ? 'Atualizando personalidade...' : 'Criando personalidade...'}
              loadingSubtitle="Salvando biografia, retrato e álbum"
            >
              {person.id ? 'Salvar alterações' : 'Criar personalidade'}
            </SubmitButton>
          </div>
        </div>
      </div>
    </form>
  );
}

export function PersonForm({
  person,
  canPublish,
  accept,
  maxBytes,
}: {
  person: PersonFormData;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const draft = useFormDraft({
    key: `personalidade:${person.id ?? 'nova'}`,
    formRef,
    fileFields: ['capa', 'albumFiles'],
    actionState: { error: serverError ?? undefined },
  });

  const saved = draft.restored;
  const value = (name: string, fallback: string | null | undefined) =>
    draftValue(saved, name, fallback);

  return (
    <>
      <div className="mb-6">
        <DraftBanner
          savedAt={draft.offered?.savedAt ?? null}
          onRestore={() => {
            draft.restore();
            toast.info('Rascunho e imagens recuperados com sucesso!');
          }}
          onDiscard={draft.discard}
        />
      </div>

      <Fragment key={draft.version}>
        <PersonFormFields
          formRef={formRef}
          value={value}
          person={person}
          canPublish={canPublish}
          accept={accept}
          maxBytes={maxBytes}
          saved={saved}
          serverError={serverError}
          setServerError={setServerError}
          isPending={isPending}
          startTransition={startTransition}
        />
      </Fragment>
    </>
  );
}
