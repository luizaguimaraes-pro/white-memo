'use client';

import { Fragment, useState, useRef, useTransition, useMemo } from 'react';
import Link from 'next/link';
import {
  HiSquare3Stack3D,
  HiOutlineMapPin,
  HiOutlineBuildingOffice2,
  HiOutlineUsers,
  HiOutlineCalendarDays,
  HiOutlineSparkles,
  HiOutlineIdentification,
  HiOutlineDocumentText,
  HiOutlinePhoto,
  HiOutlineFilm,
  HiOutlinePaperClip,
  HiOutlinePlay,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineTrash,
  HiOutlineEye,
  HiOutlineEyeSlash,
} from 'react-icons/hi2';
import { useForm, Controller, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { z } from 'zod';
import { saveItem, deleteItem } from '@/app/admin/actions';
import { itemFormSchema, type ItemFormValues, DATE_PERIOD_TYPE, type DatePeriodType } from '@/lib/schemas/item';
import { PublishStatus, MediaType, type DatePrecision } from '@/generated/prisma';
import { slugify } from '@/lib/utils/strings';
import { Field, TextArea, Select, Card, SubmitButton, FormError, SlugField } from '@/components/admin/ui';
import { FileDrop, type PendingUploadEntry, type FileDropExternalActions } from '@/components/admin/file-drop';
import { MediaList } from '@/components/admin/media-list';
import { DateField, type DateFieldValue } from '@/components/admin/date-field';
import { CollectionPicker } from '@/components/admin/collection-picker';
import { GroupPicker } from '@/components/admin/group-picker';
import { StatePicker } from '@/components/admin/state-picker';
import { PeopleTagInput } from '@/components/admin/people-tag-input';
import { MEDIA_OPTIONS, getMediaComposition, detectVideoPlatform } from '@/lib/acervo';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftValue,
  draftValues,
  draftMediaList,
  useFormDraft,
} from '@/lib/admin/use-form-draft';

export interface ExistingFile {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  fileName: string;
  originalName?: string | null;
  mimeType: string;
  sizeBytes: number | null;
  checksum?: string | null;
  caption: string | null;
}

export interface ItemFormData {
  id?: string;
  slug?: string;
  title?: string;
  description?: string | null;
  type?: string;
  status?: string;
  embedUrl?: string | null;
  capaUrl?: string | null;
  date: DateFieldValue;
  collectionIds: string[];
  groupIds?: string[];
  people?: string;
  event?: string | null;
  locationState?: string | null;
  locationCity?: string | null;
  rights?: string | null;
}

function ItemFormFields({
  formRef,
  value,
  item,
  files,
  collections,
  groups,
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
  item: ItemFormData;
  files: ExistingFile[];
  collections: Array<{ id: string; title: string; groupName: string | null }>;
  groups: Array<{ id: string; name: string }>;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
  saved: ReturnType<typeof useFormDraft>['restored'];
  serverError: string | null;
  setServerError: (err: string | null) => void;
  isPending: boolean;
  startTransition: (callback: () => Promise<void>) => void;
}) {
  const initialTitle = value('title', item.title) ?? '';
  const initialSlug = value('slug', item.slug) ?? '';
  const isNew = !item.id;

  const [isCustomSlug, setIsCustomSlug] = useState(
    Boolean(initialSlug && initialSlug !== slugify(initialTitle))
  );
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [isCoverMarkedForRemoval, setIsCoverMarkedForRemoval] = useState(false);

  const mediaComposition = useMemo(() => getMediaComposition(files), [files]);

  const initialCapaUrl =
    value(
      'capaUrl',
      draftValue(
        saved,
        'capaUrl',
        item.capaUrl ?? files.find((f) => f.fileName === 'cover-external')?.url ?? ''
      )
    ) ?? '';

  const [pendingFileEntries, setPendingFileEntries] = useState<PendingUploadEntry[]>([]);
  const fileDropActionsRef = useRef<FileDropExternalActions | null>(null);
  const pendingMediaItems = useMemo(
    () =>
      pendingFileEntries.map((entry) => ({
        id: entry.tempId,
        url: entry.previewUrl ?? '',
        thumbnailUrl: entry.previewUrl,
        fileName: entry.file.name,
        originalName: entry.file.name,
        mimeType: entry.file.type || 'application/octet-stream',
        sizeBytes: entry.file.size,
        checksum: null,
        caption: entry.caption || null,
      })),
    [pendingFileEntries],
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof itemFormSchema>, unknown, ItemFormValues>({
    resolver: zodResolver(itemFormSchema),
    mode: 'onTouched',
    defaultValues: {
      id: item.id,
      title: initialTitle,
      slug: initialSlug,
      description: value('description', item.description) ?? '',
      type: (value('type', item.type ?? MediaType.DOCUMENTO) as ItemFormValues['type']) ?? MediaType.DOCUMENTO,
      status: (value('status', item.status ?? PublishStatus.RASCUNHO) as ItemFormValues['status']) ?? PublishStatus.RASCUNHO,
      embedUrl: value('embedUrl', item.embedUrl) ?? '',
      capaUrl: initialCapaUrl,
      locationState: value('locationState', item.locationState) ?? '',
      locationCity: value('locationCity', item.locationCity) ?? '',
      people: value('people', item.people) ?? '',
      event: value('event', item.event) ?? '',
      rights: value('rights', item.rights) ?? '',
      collectionIds: draftValues(saved, 'collectionIds', item.collectionIds ?? []),
      datePrecision: (value('datePrecision', item.date?.precision) as ItemFormValues['datePrecision']) ?? '',
      datePeriodType: (value('datePeriodType', item.date?.periodType) as ItemFormValues['datePeriodType']) ?? DATE_PERIOD_TYPE.ANO,
      dateDay: value('dateDay', item.date?.day) ?? '',
      dateMonth: value('dateMonth', item.date?.month) ?? '',
      dateYear: value('dateYear', item.date?.year) ?? '',
      dateYearStart: value('dateYearStart', item.date?.year) ?? '',
      dateYearEnd: value('dateYearEnd', item.date?.yearEnd) ?? '',
      dateMonthStart: value('dateMonthStart', item.date?.monthStart) ?? '',
      dateMonthEnd: value('dateMonthEnd', item.date?.monthEnd) ?? '',
      dateDayStart: value('dateDayStart', item.date?.dayStart) ?? '',
      dateDayEnd: value('dateDayEnd', item.date?.dayEnd) ?? '',
    },
  });

  const slugValue = watch('slug') ?? '';
  const embedUrlValue = watch('embedUrl') ?? '';
  const capaUrlValue = watch('capaUrl') ?? '';
  const detectedVideo = useMemo(() => detectVideoPlatform(embedUrlValue), [embedUrlValue]);

  const titleProps = register('title');
  const capaUrlProps = register('capaUrl');

  const handleRemoveExternalCover = () => {
    setValue('capaUrl', '', { shouldValidate: true, shouldDirty: true });
    setIsCoverMarkedForRemoval(true);
  };

  const onSubmit = async () => {
    if (!formRef.current) return;
    setServerError(null);
    const formData = new FormData(formRef.current);
    formData.set('slug', slugValue);
    if (isCoverMarkedForRemoval && !capaUrlValue) {
      formData.set('removerCapaUrl', '1');
    }

    startTransition(async () => {
      try {
        const result = await saveItem({}, formData);
        if (result?.error) {
          setServerError(result.error);
          toast.error(result.error);
        } else {
          toast.success(isNew ? 'Item criado com sucesso!' : 'Alterações salvas com sucesso!');
        }
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'digest' in err &&
          typeof (err as { digest: string }).digest === 'string' &&
          (err as { digest: string }).digest.startsWith('NEXT_REDIRECT')
        ) {
          toast.success(isNew ? 'Item criado com sucesso!' : 'Alterações salvas com sucesso!');
          throw err;
        }
        const msg = err instanceof Error ? err.message : 'Ocorreu um erro ao salvar o item.';
        setServerError(msg);
        toast.error(msg);
      }
    });
  };

  const onError = (formErrors: FieldErrors<ItemFormValues>) => {
    const errorValues = Object.values(formErrors);
    const firstErrorMessage = (errorValues[0]?.message as string) || 'Por favor, revise os campos destacados em vermelho.';
    toast.error(firstErrorMessage);
  };

  const dateValue: DateFieldValue = {
    precision: (value('datePrecision', item.date?.precision) as DatePrecision | null) ?? null,
    periodType: (value('datePeriodType', item.date?.periodType) as DatePeriodType | null) ?? null,
    day: value('dateDay', item.date?.day) ?? null,
    month: value('dateMonth', item.date?.month) ?? null,
    year: value('dateYear', item.date?.year) ?? null,
    yearEnd: value('dateYearEnd', item.date?.yearEnd) ?? null,
    monthStart: value('dateMonthStart', item.date?.monthStart) ?? null,
    monthEnd: value('dateMonthEnd', item.date?.monthEnd) ?? null,
    dayStart: value('dateDayStart', item.date?.dayStart) ?? null,
    dayEnd: value('dateDayEnd', item.date?.dayEnd) ?? null,
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(onSubmit, onError)}
      className="pb-32"
    >
      {item.id && <input type="hidden" name="id" value={item.id} />}

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(330px,1fr)]">
        <div className="flex flex-col gap-6 lg:gap-8">
          <Card
            title="Arquivos & Mídia do Acervo"
            hint="Defina a imagem de capa e ajuste a área de foco visual clicando em 'Área de foco'. Arraste para reordenar os anexos."
            icon={<HiOutlinePhoto className="size-4 text-action" />}
            badge={
              <div className="flex items-center gap-2">
                {files.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                    <span>{files.length} {files.length === 1 ? 'arquivo' : 'arquivos'}</span>
                    {mediaComposition.summaryText && (
                      <span className="hidden sm:inline font-normal text-ink-muted">
                        ({mediaComposition.summaryText})
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="rounded-pill bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                    Nenhum arquivo local
                  </span>
                )}
                {detectedVideo && (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-2 border border-line-subtle">
                    <HiOutlineFilm className="size-3 text-action" />
                    <span>{detectedVideo.label}</span>
                  </span>
                )}
              </div>
            }
          >
            {/* ── Subseção: Arquivos Digitais (Uploads Locais) ── */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <HiOutlinePaperClip className="size-4 text-action" />
                  <span>Arquivos Anexos (Uploads)</span>
                </div>
                <span className="text-xs text-ink-muted font-medium">
                  {files.length} {files.length === 1 ? 'item carregado' : 'itens carregados'}
                </span>
              </div>

              <MediaList
                items={files}
                pendingItems={pendingMediaItems}
                orderName="ordemArquivos"
                captionPrefix="legenda:"
                removeName="removerArquivo"
                coverName="capaArquivo"
                captionPlaceholder="Informe a legenda do arquivo"
                onDropNewFiles={(dropped) => fileDropActionsRef.current?.addFiles(dropped)}
                onRemovePending={(tempId) => fileDropActionsRef.current?.removeFileByTempId(tempId)}
                onUpdatePendingCaption={(tempId, cap) => fileDropActionsRef.current?.updateCaptionByTempId(tempId, cap)}
                onUpdatePendingFraming={(tempId, fp, fm) => fileDropActionsRef.current?.updateFramingByTempId(tempId, fp, fm)}
              />
              <FileDrop
                name="arquivos"
                accept={accept}
                maxBytes={maxBytes}
                captionName="captions"
                hasExistingFiles={files.length > 0}
                initialFiles={draftMediaList(saved, 'arquivos')}
                hideQueueList
                onPendingEntriesChange={setPendingFileEntries}
                onRegisterActions={(actions) => {
                  fileDropActionsRef.current = actions;
                }}
              />
            </div>

            {/* ── Subseção: Mídia Incorporada & Capa Externa ── */}
            <div className="rounded-lg border border-line-subtle bg-surface-1/50 p-4 transition-all hover:border-line space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <HiOutlineFilm className="size-4 text-action" />
                  <span>Mídia Incorporada & Capa Externa</span>
                </div>
                <div className="flex items-center gap-2">
                  {detectedVideo && (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                      <HiOutlinePlay className="size-3" />
                      <span>{detectedVideo.label}</span>
                    </span>
                  )}
                  {capaUrlValue && !errors.capaUrl && (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-2 border border-line-subtle">
                      <HiOutlinePhoto className="size-3 text-action" />
                      <span>Capa Externa</span>
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs text-ink-muted leading-relaxed">
                Conecte transmissões e vídeos hospedados externamente (YouTube, Vimeo, IPTVMax) e forneça opcionalmente um link direto de imagem para a capa principal do registro.
              </p>

              <div className="grid gap-4 sm:grid-cols-2 items-start">
                <div className="space-y-2">
                  <Field
                    label="Link de vídeo (URL)"
                    icon={<HiOutlineFilm className="size-4" />}
                    {...register('embedUrl')}
                    error={errors.embedUrl?.message}
                    valid={Boolean(embedUrlValue) && !errors.embedUrl && Boolean(detectedVideo)}
                    placeholder="Informe a URL do vídeo ou transmissão"
                    help="Informe o endereço de reprodução ou incorporação de vídeo externo (compatível com YouTube, Vimeo, IPTVMax)."
                  />

                  {/* Player de teste / Pré-visualização */}
                  {detectedVideo?.embedUrl && !errors.embedUrl && (
                    <div className="rounded-md border border-line-subtle bg-surface-2/60 p-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-medium text-ink-2">
                          <HiOutlinePlay className="size-3.5 text-action" />
                          <span>Reprodutor {detectedVideo.label}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowVideoPreview((prev) => !prev)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-action hover:underline"
                        >
                          {showVideoPreview ? (
                            <>
                              <HiOutlineEyeSlash className="size-3.5" />
                              <span>Ocultar reprodutor</span>
                            </>
                          ) : (
                            <>
                              <HiOutlineEye className="size-3.5" />
                              <span>Testar reprodutor</span>
                            </>
                          )}
                        </button>
                      </div>

                      {showVideoPreview && (
                        <div className="mt-2 overflow-hidden rounded border border-line-subtle aspect-video bg-black">
                          <iframe
                            src={detectedVideo.embedUrl}
                            title="Pré-visualização do vídeo incorporado"
                            className="size-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Field
                    label="Link da imagem de capa (URL)"
                    icon={<HiOutlinePhoto className="size-4" />}
                    {...capaUrlProps}
                    onChange={(e) => {
                      capaUrlProps.onChange(e);
                      setIsCoverMarkedForRemoval(false);
                    }}
                    error={errors.capaUrl?.message}
                    valid={Boolean(capaUrlValue) && !errors.capaUrl}
                    placeholder="Informe a URL da imagem de capa"
                    help="Informe o link público HTTPS da imagem que servirá como capa de exibição deste registro no acervo."
                  />

                  {/* Pré-visualização da Capa Externa */}
                  {capaUrlValue && !errors.capaUrl && (
                    <div className="rounded-md border border-line-subtle bg-surface-2/60 p-2.5">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="flex items-center gap-1.5 font-medium text-ink-2">
                          <HiOutlinePhoto className="size-3.5 text-action" />
                          <span>Pré-visualização da capa</span>
                        </span>
                        <div className="flex items-center gap-2">
                          <a
                            href={capaUrlValue.startsWith('http') ? capaUrlValue : `https://${capaUrlValue}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-action hover:underline"
                          >
                            <HiOutlineArrowTopRightOnSquare className="size-3.5" />
                            <span>Abrir link</span>
                          </a>
                          <button
                            type="button"
                            onClick={handleRemoveExternalCover}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-danger-ink hover:underline"
                            title="Remover capa externa"
                          >
                            <HiOutlineTrash className="size-3.5" />
                            <span>Remover</span>
                          </button>
                        </div>
                      </div>

                      <div className="relative flex items-center gap-3 overflow-hidden rounded border border-line-subtle bg-surface-1 p-1.5">
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded bg-surface-2">
                          <img
                            src={capaUrlValue.startsWith('http') ? capaUrlValue : `https://${capaUrlValue}`}
                            alt="Pré-visualização da capa externa"
                            className="size-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = 'none';
                              const fallback = e.currentTarget.parentElement?.querySelector('.cover-fallback');
                              if (fallback) (fallback as HTMLElement).style.display = 'flex';
                            }}
                          />
                          <div className="cover-fallback absolute inset-0 hidden items-center justify-center bg-surface-2 text-ink-muted text-[10px] p-1 text-center">
                            Falha na imagem
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 text-[11px]">
                          <p className="truncate font-medium text-ink">
                            {capaUrlValue.split('/').pop() || 'capa-externa'}
                          </p>
                          <p className="text-ink-muted">Capa ativa do item via link externo</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {isCoverMarkedForRemoval && (
                    <input type="hidden" name="removerCapaUrl" value="1" />
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Card
            title="Identificação Principal"
            hint="Título oficial, identificador permanente na URL e descrição detalhada do registro histórico."
            icon={<HiOutlineIdentification className="size-4 text-action" />}
          >
            <div className="space-y-4">
              <Field
                label="Título"
                required
                icon={<HiOutlineDocumentText className="size-4" />}
                badge={
                  <span className="text-xs font-mono text-ink-muted">
                    {(watch('title') ?? '').length}/255
                  </span>
                }
                {...titleProps}
                onChange={(e) => {
                  titleProps.onChange(e);
                  const val = e.target.value;
                  if (!isCustomSlug) {
                    setValue('slug', slugify(val), { shouldValidate: true });
                  }
                }}
                error={errors.title?.message}
                placeholder="Informe o título oficial do item"
                help="Informe o nome oficial e identificador principal do item exibido nas páginas públicas e no catálogo."
              />

              <SlugField
                prefix="/item/"
                value={slugValue}
                onChange={(e) => setValue('slug', e.target.value, { shouldValidate: true })}
                isManual={isCustomSlug}
                onManualChange={(manual) => {
                  setIsCustomSlug(manual);
                  if (!manual) {
                    setValue('slug', slugify(getValues('title')), { shouldValidate: true });
                  }
                }}
                error={errors.slug?.message}
                placeholder="Informe o identificador exclusivo gerado automaticamente"
                manualPlaceholder="Informe o identificador exclusivo do item"
                help="Informe o identificador permanente na URL para acesso direto a este registro no acervo."
              />

              <TextArea
                label="Descrição"
                rows={6}
                badge={
                  <span className="text-xs font-mono text-ink-muted">
                    {(watch('description') ?? '').length}/5000
                  </span>
                }
                placeholder="Informe a descrição detalhada do item"
                {...register('description')}
                error={errors.description?.message}
                help="Informe o resumo e a contextualização histórica que orientará os pesquisadores e cidadãos visitantes."
              />
            </div>
          </Card>

          <Card
            title="Contexto do Registro"
            hint="Quem, onde e em que ocasião. Metadados estruturados que viabilizam a navegação facetada, filtros geográficos e a busca contextual no acervo."
            icon={<HiOutlineSparkles className="size-4 text-action" />}
          >
            <div className="space-y-4">
              {/* Localização Geográfica */}
              <div className="rounded-lg border border-line-subtle bg-surface-1/50 p-4 transition-all hover:border-line">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                    <HiOutlineMapPin className="size-4 text-action" />
                    <span>Localização Geográfica</span>
                  </div>
                  {watch('locationState') && (
                    <span className="rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action">
                      {watch('locationState')}
                      {watch('locationCity') ? ` • ${watch('locationCity')}` : ''}
                    </span>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 items-start">
                  <Controller
                    name="locationState"
                    control={control}
                    render={({ field }) => (
                      <StatePicker
                        selected={field.value ?? null}
                        onValueChange={field.onChange}
                        error={errors.locationState?.message}
                        placeholder="Informe seu estado"
                        help="Informe a Unidade Federativa correspondente à origem ou produção do documento."
                      />
                    )}
                  />

                  <Field
                    label="Cidade"
                    icon={<HiOutlineBuildingOffice2 className="size-4" />}
                    {...register('locationCity')}
                    error={errors.locationCity?.message}
                    placeholder="Informe sua cidade"
                    help={
                      watch('locationState')
                        ? 'Informe o município onde o documento ou registro histórico foi produzido.'
                        : 'Sem estado selecionado, a cidade não é gravada no acervo.'
                    }
                  />
                </div>
              </div>

              {/* Pessoas e Protagonistas */}
              <div className="rounded-lg border border-line-subtle bg-surface-1/50 p-4 transition-all hover:border-line">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <HiOutlineUsers className="size-4 text-action" />
                  <span>Pessoas e Protagonistas</span>
                </div>

                <Controller
                  name="people"
                  control={control}
                  render={({ field }) => (
                    <PeopleTagInput
                      name="people"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      error={errors.people?.message}
                      placeholder="Informe o nome da pessoa e pressione Enter"
                      help="Informe os nomes das personalidades, autoridades ou participantes citados no registro. Pressione Enter para adicionar cada um."
                    />
                  )}
                />
              </div>

              {/* Evento e Ocasião */}
              <div className="rounded-lg border border-line-subtle bg-surface-1/50 p-4 transition-all hover:border-line">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                  <HiOutlineCalendarDays className="size-4 text-action" />
                  <span>Evento e Ocasião</span>
                </div>

                <Field
                  label="Evento relacionado"
                  icon={<HiOutlineCalendarDays className="size-4" />}
                  {...register('event')}
                  error={errors.event?.message}
                  placeholder="Informe o evento relacionado"
                  help="Informe o evento, cerimônia, encontro ou comemoração histórica associada a este documento."
                />
              </div>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-8">
          <Card title="Publicação">
            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <Select
                  label="Situação"
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  error={errors.status?.message}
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
                  help={
                    canPublish
                      ? 'Informe a situação de publicação. Apenas registros na situação "Publicado" ficam visíveis para os cidadãos no acervo público.'
                      : 'Informe a etapa de tramitação. Seu papel permite catalogar e enviar para revisão da curadoria.'
                  }
                />
              )}
            />

            {mediaComposition.isMixed && (
              <div
                data-testid="mixed-media-notice"
                className="rounded-lg border border-action/25 bg-action/5 p-3 text-xs leading-relaxed space-y-1.5 animate-in fade-in-50 duration-200"
              >
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <HiSquare3Stack3D size={14} className="text-action shrink-0" />
                  <span>Mídias mistas detectadas no acervo</span>
                </div>
                <p className="text-ink-muted">
                  Este item possui formatos variados: <strong className="text-ink font-medium">{mediaComposition.summaryText}</strong>.
                </p>
                <p className="text-ink-muted text-[11px]">
                  Você pode classificá-lo como <strong className="text-ink font-medium">Multimídia</strong> para acervos compostos ou eleger o tipo principal de destaque (ex.: <strong className="text-ink font-medium">Livro</strong> ou <strong className="text-ink font-medium">Documento</strong>).
                </p>
              </div>
            )}

            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select
                  label="Tipo de mídia"
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  error={errors.type?.message}
                  options={MEDIA_OPTIONS}
                  help={
                    mediaComposition.isMixed
                      ? 'Informe a classificação principal. Para registros com formatos mistos, selecione "Multimídia" ou o suporte principal.'
                      : 'Informe a tipologia de mídia predominante para habilitar a experiência de visualização ideal no leitor do acervo.'
                  }
                />
              )}
            />
          </Card>

          <Card title="Coleções">
            <CollectionPicker
              collections={collections}
              selected={draftValues(saved, 'collectionIds', item.collectionIds ?? [])}
            />
          </Card>

          <Card title="Agrupamentos">
            <GroupPicker
              groups={groups}
              selected={draftValues(saved, 'groupIds', item.groupIds ?? [])}
            />
          </Card>

          <Card title="Datação">
            <DateField
              value={dateValue}
              errors={{
                datePrecision: errors.datePrecision?.message,
                datePeriodType: errors.datePeriodType?.message,
                dateDay: errors.dateDay?.message,
                dateMonth: errors.dateMonth?.message,
                dateYear: errors.dateYear?.message,
                dateYearStart: errors.dateYearStart?.message,
                dateYearEnd: errors.dateYearEnd?.message,
                dateMonthStart: errors.dateMonthStart?.message,
                dateMonthEnd: errors.dateMonthEnd?.message,
                dateDayStart: errors.dateDayStart?.message,
                dateDayEnd: errors.dateDayEnd?.message,
              }}
            />
          </Card>

          <Card title="Direitos">
            <TextArea
              label="Direitos autorais"
              rows={3}
              placeholder="Informe os direitos autorais"
              {...register('rights')}
              error={errors.rights?.message}
              help="Informe os termos de direitos autorais, cessão de imagem, autoria ou licença jurídica aplicável a este registro."
            />
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-subtle bg-raised/95 backdrop-blur-xl shadow-lg">
        <div className="container-memo flex flex-wrap items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <FormError message={serverError ?? undefined} />
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <Link
              href="/admin/itens"
              className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover transition-colors"
            >
              Cancelar
            </Link>
            <SubmitButton
              loading={isPending || isSubmitting}
              loadingTitle={isNew ? 'Criando item do acervo...' : 'Atualizando item do acervo...'}
              loadingSubtitle="Processando metadados e arquivos de mídia"
            >
              {isNew ? 'Criar item' : 'Salvar alterações'}
            </SubmitButton>
          </div>
        </div>
      </div>
    </form>
  );
}

export function ItemForm({
  item,
  files,
  collections,
  groups = [],
  canPublish,
  accept,
  maxBytes,
}: {
  item: ItemFormData;
  files: ExistingFile[];
  collections: Array<{ id: string; title: string; groupName: string | null }>;
  groups?: Array<{ id: string; name: string }>;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const draft = useFormDraft({
    key: `item:${item.id ?? 'novo'}`,
    formRef,
    fileFields: ['arquivos'],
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
        <ItemFormFields
          formRef={formRef}
          value={value}
          item={item}
          files={files}
          collections={collections}
          groups={groups}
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

      {item.id && <DangerZone id={item.id} />}
    </>
  );
}

function DangerZone({ id }: { id: string }) {
  return (
    <div className="mt-8 mb-28">
      <form
        action={deleteItem}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-danger-ink/20 bg-danger/10 px-6 py-4 shadow-2xs"
      >
        <input type="hidden" name="id" value={id} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-danger-ink">Excluir este item</p>
          <p className="text-xs text-danger-ink/80 leading-relaxed break-words mt-0.5">
            Remove também os arquivos enviados. O histórico de auditoria guardará o registro anterior.
          </p>
        </div>
        <button
          type="submit"
          className="rounded-pill border border-danger-ink/30 px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-ink/15 cursor-pointer transition-colors shadow-2xs"
        >
          Excluir
        </button>
      </form>
    </div>
  );
}
