'use client';

import React, { Fragment, useState, useRef, useTransition, useMemo } from 'react';
import Link from 'next/link';
import {
  HiSquare3Stack3D,
  HiOutlineMapPin,
  HiOutlineGlobeAlt,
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
  HiOutlineArrowUpTray,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineLink,
  HiOutlineBookOpen,
  HiOutlineFolder,
  HiOutlineChevronDown,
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
import { CoverField } from '@/components/admin/cover-field';
import { FileDrop, type PendingUploadEntry, type FileDropExternalActions } from '@/components/admin/file-drop';
import { MediaList } from '@/components/admin/media-list';
import { DateField, type DateFieldValue } from '@/components/admin/date-field';
import { CollectionPicker } from '@/components/admin/collection-picker';
import { GroupPicker } from '@/components/admin/group-picker';
import { StatePicker } from '@/components/admin/state-picker';
import { PeopleTagInput } from '@/components/admin/people-tag-input';
import {
  MEDIA_OPTIONS,
  getMediaComposition,
  getCompositeMediaLabel,
  detectVideoPlatform,
  detectVideoMimeType,
  getYoutubeThumbnail,
  resolveDedicatedItemCoverFile,
  filterNonDedicatedCoverFiles,
  PAISES_COMUNS,
  isBrazilCountry,
  isBrazilianUF,
} from '@/lib/acervo';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftValue,
  draftValues,
  draftMediaList,
  useFormDraft,
} from '@/lib/admin/use-form-draft';
import { cn } from '@/lib/utils';

export const ITEM_MEDIA_SOURCE_MODE = {
  UPLOAD: 'UPLOAD',
  EMBED: 'EMBED',
} as const;

export type ItemMediaSourceMode =
  (typeof ITEM_MEDIA_SOURCE_MODE)[keyof typeof ITEM_MEDIA_SOURCE_MODE];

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
  locationCountry?: string | null;
  locationState?: string | null;
  locationCity?: string | null;
  rights?: string | null;
}

interface ItemFormFieldsProps {
  readonly formRef: React.RefObject<HTMLFormElement | null>;
  readonly value: (name: string, fallback: string | null | undefined) => string | null | undefined;
  readonly item: ItemFormData;
  readonly files: ExistingFile[];
  readonly collections: Array<{ id: string; title: string; groupName: string | null }>;
  readonly groups: Array<{ id: string; name: string }>;
  readonly canPublish: boolean;
  readonly accept: string;
  readonly maxBytes: number;
  readonly saved: ReturnType<typeof useFormDraft>['restored'];
  readonly serverError: string | null;
  readonly setServerError: (err: string | null) => void;
  readonly isPending: boolean;
  readonly startTransition: (callback: () => Promise<void>) => void;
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
}: ItemFormFieldsProps): React.JSX.Element {
  const initialTitle = value('title', item.title) ?? '';
  const initialSlug = value('slug', item.slug) ?? '';
  const initialEmbedUrl = value('embedUrl', item.embedUrl) ?? '';
  const isNew = !item.id;

  const [isCustomSlug, setIsCustomSlug] = useState<boolean>(
    Boolean(initialSlug && initialSlug !== slugify(initialTitle)),
  );
  const [isSlugPanelOpen, setIsSlugPanelOpen] = useState<boolean>(
    Boolean(initialSlug && initialSlug !== slugify(initialTitle)),
  );
  const [showVideoPreview, setShowVideoPreview] = useState<boolean>(false);
  const [isCoverMarkedForRemoval, setIsCoverMarkedForRemoval] = useState<boolean>(false);
  const [uploadedCoverFile, setUploadedCoverFile] = useState<File | null>(saved?.files.capa ?? null);

  // Filtra eventual arquivo técnico de capa dedicada (ou capa legada de vídeo) caso venha na lista bruta
  const fallbackDedicatedCover = useMemo(
    () =>
      item.capaUrl
        ? null
        : resolveDedicatedItemCoverFile({ embedUrl: item.embedUrl, files }),
    [item.capaUrl, item.embedUrl, files],
  );

  const attachmentFiles = useMemo(
    () =>
      item.capaUrl
        ? files.filter((f) => f.id !== fallbackDedicatedCover?.id)
        : filterNonDedicatedCoverFiles({ embedUrl: item.embedUrl, files }),
    [item.capaUrl, item.embedUrl, files, fallbackDedicatedCover],
  );

  const mediaComposition = useMemo(
    () => getMediaComposition(attachmentFiles),
    [attachmentFiles],
  );

  const resolvedInitialCoverUrl =
    value(
      'capaUrl',
      draftValue(
        saved,
        'capaUrl',
        item.capaUrl ?? fallbackDedicatedCover?.url ?? '',
      ),
    ) ?? '';

  const initialExternalCapaUrl =
    resolvedInitialCoverUrl.startsWith('/api/media/') ||
    resolvedInitialCoverUrl.startsWith('/api/uploads/') ||
    resolvedInitialCoverUrl.startsWith('/uploads/')
      ? ''
      : resolvedInitialCoverUrl;

  const [mediaSourceMode, setMediaSourceMode] = useState<ItemMediaSourceMode>(() =>
    initialEmbedUrl.trim() ? ITEM_MEDIA_SOURCE_MODE.EMBED : ITEM_MEDIA_SOURCE_MODE.UPLOAD,
  );

  const [showCustomCoverInUpload, setShowCustomCoverInUpload] = useState<boolean>(() =>
    Boolean(resolvedInitialCoverUrl || saved?.files.capa),
  );

  const [showExtrasInEmbed, setShowExtrasInEmbed] = useState<boolean>(() =>
    attachmentFiles.length > 0,
  );

  const [showManualMediaType, setShowManualMediaType] = useState<boolean>(false);
  const [classificationTab, setClassificationTab] = useState<'collections' | 'groups'>('collections');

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
      type:
        (value(
          'type',
          item.type ?? (initialEmbedUrl.trim() ? MediaType.VIDEO : MediaType.DOCUMENTO),
        ) as ItemFormValues['type']) ?? MediaType.DOCUMENTO,
      status:
        (value('status', item.status ?? PublishStatus.RASCUNHO) as ItemFormValues['status']) ??
        PublishStatus.RASCUNHO,
      embedUrl: initialEmbedUrl,
      capaUrl: initialExternalCapaUrl,
      locationCountry: value('locationCountry', item.locationCountry) ?? '',
      locationState: value('locationState', item.locationState) ?? '',
      locationCity: value('locationCity', item.locationCity) ?? '',
      people: value('people', item.people) ?? '',
      event: value('event', item.event) ?? '',
      rights: value('rights', item.rights) ?? '',
      collectionIds: draftValues(saved, 'collectionIds', item.collectionIds ?? []),
      datePrecision:
        (value('datePrecision', item.date?.precision) as ItemFormValues['datePrecision']) ?? '',
      datePeriodType:
        (value('datePeriodType', item.date?.periodType) as ItemFormValues['datePeriodType']) ??
        DATE_PERIOD_TYPE.ANO,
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
  const currentType = watch('type');
  const isBookSelected = currentType === MediaType.LIVRO;

  const detectedVideo = useMemo(() => detectVideoPlatform(embedUrlValue), [embedUrlValue]);
  const autoYoutubeThumbnail = useMemo(() => getYoutubeThumbnail(embedUrlValue), [embedUrlValue]);

  const uploadedCoverPreviewUrl = useMemo(
    () => (uploadedCoverFile ? URL.createObjectURL(uploadedCoverFile) : null),
    [uploadedCoverFile],
  );

  const effectiveVideoPoster =
    uploadedCoverPreviewUrl ||
    (capaUrlValue.trim() ? capaUrlValue.trim() : '') ||
    (!isCoverMarkedForRemoval && resolvedInitialCoverUrl ? resolvedInitialCoverUrl : '') ||
    autoYoutubeThumbnail ||
    null;

  const totalAttachmentCount = attachmentFiles.length + pendingFileEntries.length;

  const compositeFilesForLabel = useMemo(() => {
    const list: Array<{ mimeType?: string | null; fileName?: string | null; url?: string | null }> = [
      ...attachmentFiles,
      ...pendingMediaItems,
    ];
    if (embedUrlValue.trim()) {
      list.unshift({
        url: embedUrlValue.trim(),
        mimeType: detectVideoMimeType(embedUrlValue.trim()),
        fileName: 'video-principal',
      });
    }
    return list;
  }, [attachmentFiles, pendingMediaItems, embedUrlValue]);

  const formattedTypeLabel = useMemo(() => {
    if (currentType === MediaType.LIVRO) {
      return MEDIA_OPTIONS.find((opt) => opt.value === MediaType.LIVRO)?.label ?? 'Livro';
    }
    if (compositeFilesForLabel.length > 0) {
      return getCompositeMediaLabel(currentType, compositeFilesForLabel);
    }
    return MEDIA_OPTIONS.find((opt) => opt.value === currentType)?.label ?? currentType;
  }, [compositeFilesForLabel, currentType]);

  const titleProps = register('title');
  const embedUrlProps = register('embedUrl');

  const handleSelectMediaMode = (nextMode: ItemMediaSourceMode): void => {
    setMediaSourceMode(nextMode);
    if (
      nextMode === ITEM_MEDIA_SOURCE_MODE.EMBED &&
      totalAttachmentCount === 0 &&
      currentType !== MediaType.LIVRO &&
      currentType !== MediaType.MULTIMIDIA
    ) {
      setValue('type', MediaType.VIDEO, { shouldDirty: true });
    }
  };

  const handleToggleBook = (checked: boolean): void => {
    if (checked) {
      setValue('type', MediaType.LIVRO, { shouldDirty: true, shouldValidate: true });
      return;
    }
    if (embedUrlValue.trim()) {
      setValue('type', MediaType.VIDEO, { shouldDirty: true, shouldValidate: true });
      return;
    }
    if (mediaComposition.typesPresent.length === 1) {
      setValue('type', mediaComposition.typesPresent[0], { shouldDirty: true, shouldValidate: true });
      return;
    }
    setValue('type', MediaType.DOCUMENTO, { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = async (): Promise<void> => {
    if (!formRef.current) return;
    setServerError(null);
    const formData = new FormData(formRef.current);
    formData.set('slug', slugValue);
    if (isCoverMarkedForRemoval && !capaUrlValue && !uploadedCoverFile) {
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

  const onError = (formErrors: FieldErrors<ItemFormValues>): void => {
    if (formErrors.slug) {
      setIsSlugPanelOpen(true);
    }
    if (formErrors.embedUrl) {
      setMediaSourceMode(ITEM_MEDIA_SOURCE_MODE.EMBED);
    }
    if (formErrors.capaUrl && mediaSourceMode === ITEM_MEDIA_SOURCE_MODE.UPLOAD) {
      setShowCustomCoverInUpload(true);
    }
    const errorValues = Object.values(formErrors);
    const firstErrorMessage =
      (errorValues[0]?.message as string) || 'Por favor, revise os campos destacados em vermelho.';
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

  const isEmbedMode = mediaSourceMode === ITEM_MEDIA_SOURCE_MODE.EMBED;
  const shouldDisplayCoverBlock = isEmbedMode || showCustomCoverInUpload;
  const shouldDisplayAttachmentsBlock = !isEmbedMode || showExtrasInEmbed;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(onSubmit, onError)}
      className="pb-32"
    >
      {item.id && <input type="hidden" name="id" value={item.id} />}

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 items-start">
        {/* ── BLOCO 1 (TOPO FULL-WIDTH): Mídia e Capa (padrão visual V1) ── */}
        <div className="lg:col-span-12">
          <Card
            title="Mídia e Capa"
            icon={<HiOutlinePhoto className="size-4 text-action" />}
            badge={
              <div className="flex items-center gap-2">
                {totalAttachmentCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                    {totalAttachmentCount} {totalAttachmentCount === 1 ? 'arquivo' : 'arquivos'}
                  </span>
                )}
                {detectedVideo && (
                  <span className="inline-flex items-center gap-1 rounded-pill bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    <HiOutlinePlay className="size-3" />
                    <span>{detectedVideo.label}</span>
                  </span>
                )}
              </div>
            }
          >
            {/* Chave Seletora Visual em Cards: Enviar Arquivos vs Vídeo por Link */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-ink">O que você deseja adicionar?</p>
                {!isEmbedMode && Boolean(embedUrlValue.trim()) && (
                  <button
                    type="button"
                    onClick={() => handleSelectMediaMode(ITEM_MEDIA_SOURCE_MODE.EMBED)}
                    className="text-xs font-semibold text-action hover:underline cursor-pointer"
                  >
                    Ver vídeo por link configurado →
                  </button>
                )}
              </div>

              <div
                role="tablist"
                aria-label="Origem da mídia principal"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isEmbedMode}
                  onClick={() => handleSelectMediaMode(ITEM_MEDIA_SOURCE_MODE.UPLOAD)}
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                    !isEmbedMode
                      ? 'border-action bg-action/[0.06] ring-2 ring-action/20 shadow-xs'
                      : 'border-line-subtle bg-surface-1/40 hover:border-line hover:bg-surface-1/80',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-10 items-center justify-center rounded-xl shrink-0 transition-colors',
                      !isEmbedMode
                        ? 'bg-action text-on-action shadow-2xs'
                        : 'bg-surface-2 text-ink-muted',
                    )}
                  >
                    <HiOutlineArrowUpTray className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-ink">Enviar Arquivos</span>
                    <span className="block text-xs text-ink-muted mt-0.5 leading-snug">
                      Fotos, PDFs, livros, áudios ou vídeos (.mp4) do computador.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={isEmbedMode}
                  onClick={() => handleSelectMediaMode(ITEM_MEDIA_SOURCE_MODE.EMBED)}
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                    isEmbedMode
                      ? 'border-action bg-action/[0.06] ring-2 ring-action/20 shadow-xs'
                      : 'border-line-subtle bg-surface-1/40 hover:border-line hover:bg-surface-1/80',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-10 items-center justify-center rounded-xl shrink-0 transition-colors',
                      isEmbedMode
                        ? 'bg-action text-on-action shadow-2xs'
                        : 'bg-surface-2 text-ink-muted',
                    )}
                  >
                    <HiOutlineFilm className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-ink">Vídeo por Link</span>
                    <span className="block text-xs text-ink-muted mt-0.5 leading-snug">
                      YouTube, Vimeo, IPTVMax ou Facebook direto no player.
                    </span>
                  </span>
                </button>
              </div>
            </div>

            {/* ── GRID LADO A LADO NO MODO VÍDEO: Player 16:9 (esquerda) + Capa do Vídeo (direita) ── */}
            <div className={cn(isEmbedMode ? 'grid gap-6 lg:grid-cols-12 items-start' : 'flex flex-col gap-4')}>
              <div className={cn(isEmbedMode ? 'lg:col-span-7 space-y-4' : 'space-y-4')}>
                <div className={cn('space-y-4', !isEmbedMode && 'hidden')}>
                  <div className="rounded-2xl border border-line bg-surface-1/40 p-4 sm:p-5 space-y-4">
                <Field
                  label="Link de vídeo (URL)"
                  icon={<HiOutlineFilm className="size-4" />}
                  badge={
                    detectedVideo ? (
                      <span className="inline-flex items-center gap-1.5 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                        <span className="size-1.5 rounded-full bg-action animate-pulse" />
                        <span>{detectedVideo.label} detectado</span>
                      </span>
                    ) : undefined
                  }
                  {...embedUrlProps}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    embedUrlProps.onChange(e);
                    const raw = e.target.value.trim();
                    if (
                      raw &&
                      totalAttachmentCount === 0 &&
                      currentType !== MediaType.LIVRO &&
                      currentType !== MediaType.MULTIMIDIA
                    ) {
                      setValue('type', MediaType.VIDEO, { shouldDirty: true });
                    }
                  }}
                  error={errors.embedUrl?.message}
                  valid={Boolean(embedUrlValue) && !errors.embedUrl && Boolean(detectedVideo)}
                  placeholder="Informe a URL do vídeo ou transmissão (ex: YouTube, Vimeo ou IPTVMax)"
                />

                {/* Palco 16:9 Premium do Vídeo Incorporado */}
                {detectedVideo?.embedUrl && !errors.embedUrl ? (
                  <div className="overflow-hidden rounded-2xl border border-line bg-raised shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle bg-surface-2/60 px-4 py-2.5 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-ink">
                        <HiOutlinePlay className="size-4 text-action" />
                        <span>Reprodutor {detectedVideo.label}</span>
                      </span>

                      <div className="flex items-center gap-3">
                        <a
                          href={
                            embedUrlValue.startsWith('http')
                              ? embedUrlValue
                              : `https://${embedUrlValue}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-action transition-colors"
                        >
                          <span>Abrir original</span>
                          <HiOutlineArrowTopRightOnSquare className="size-3.5" />
                        </a>

                        <button
                          type="button"
                          onClick={() => setShowVideoPreview((prev) => !prev)}
                          className="inline-flex items-center gap-1 rounded-lg bg-action/10 px-2.5 py-1 text-xs font-semibold text-action hover:bg-action/20 transition-colors cursor-pointer"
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
                    </div>

                    <div className="relative aspect-video w-full bg-neutral-950 overflow-hidden">
                      {showVideoPreview ? (
                        <iframe
                          src={detectedVideo.embedUrl}
                          title="Pré-visualização do vídeo incorporado"
                          className="size-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                          allowFullScreen
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowVideoPreview(true)}
                          className="group relative flex size-full flex-col items-center justify-center text-white cursor-pointer focus:outline-none"
                        >
                          {effectiveVideoPoster ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={effectiveVideoPoster}
                              alt="Capa do vídeo"
                              className="absolute inset-0 size-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="absolute inset-0 bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/30" />

                          <div className="relative z-10 flex flex-col items-center gap-2.5 px-4 text-center">
                            <span className="flex size-14 items-center justify-center rounded-full border border-white/30 bg-action/90 text-white shadow-xl backdrop-blur-md transition-transform duration-200 group-hover:scale-110">
                              <HiOutlinePlay className="size-7 translate-x-0.5 fill-current" />
                            </span>
                            <span className="rounded-pill bg-black/60 px-3 py-1 text-xs font-semibold text-white/95 backdrop-blur-xs border border-white/15">
                              Clique para testar o vídeo ({detectedVideo.label})
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-dashed border-line bg-page/60 px-4 py-3.5 text-xs text-ink-muted">
                    <HiOutlinePlay className="size-5 text-action shrink-0" />
                    <span>
                      Cole o link acima para visualizar automaticamente o player 16:9 e validar o vídeo antes de salvar.
                    </span>
                  </div>
                )}
                  </div>
                </div>
              </div>

              {/* Coluna da Capa (ao lado direito no modo Vídeo, ou recolhida abaixo no modo Upload) */}
              <div className={cn(isEmbedMode ? 'lg:col-span-5' : 'order-2 space-y-3')}>
                {!isEmbedMode && (
                  <button
                    type="button"
                    onClick={() => setShowCustomCoverInUpload((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-line-subtle bg-surface-1/50 px-4 py-3 text-left text-xs font-semibold text-ink-2 hover:bg-surface-2/60 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <HiOutlinePhoto className="size-4 text-action shrink-0" />
                      <span>
                        {resolvedInitialCoverUrl || uploadedCoverFile || capaUrlValue.trim()
                          ? 'Capa personalizada configurada (Upload ou URL)'
                          : 'Definir capa separada por Upload ou URL (opcional — útil para áudios e vídeos MP4)'}
                      </span>
                    </span>
                    <HiOutlineChevronDown
                      className={cn(
                        'size-4 text-ink-muted transition-transform',
                        showCustomCoverInUpload && 'rotate-180',
                      )}
                    />
                  </button>
                )}

                <div className={cn(!shouldDisplayCoverBlock && 'hidden')}>
                  <CoverField
                    name="capa"
                    compact
                    currentUrl={resolvedInitialCoverUrl || null}
                    accept="image/*"
                    maxBytes={maxBytes}
                    initialFile={saved?.files.capa ?? null}
                    autoPreviewUrl={isEmbedMode ? autoYoutubeThumbnail : null}
                    autoPreviewLabel="Capa Automática (YouTube)"
                    title={isEmbedMode ? 'Capa do Vídeo' : 'Capa Personalizada do Item'}
                    description={
                      isEmbedMode
                        ? 'Envie uma imagem do computador ou informe um link (URL).'
                        : 'Envie uma imagem de capa do computador ou informe um link externo (URL).'
                    }
                    emptyHint={
                      isEmbedMode
                        ? 'Nenhuma capa personalizada enviada.'
                        : 'Nenhuma capa separada definida.'
                    }
                    urlPlaceholder="Informe a URL da imagem de capa (https://...)"
                    urlError={errors.capaUrl?.message}
                    onUrlChange={(nextUrl) => {
                      setValue('capaUrl', nextUrl, { shouldValidate: true, shouldDirty: true });
                      if (nextUrl.trim()) {
                        setIsCoverMarkedForRemoval(false);
                      }
                    }}
                    onFileChange={(nextFile) => {
                      setUploadedCoverFile(nextFile);
                      if (nextFile) {
                        setIsCoverMarkedForRemoval(false);
                      }
                    }}
                    onRemoveChange={(removed) => {
                      setIsCoverMarkedForRemoval(removed);
                    }}
                  />
                </div>
              </div>

              {/* ── SEÇÃO UNIFICADA DE UPLOAD / ANEXOS (Largura total 12 cols em ambos os modos) ── */}
              <div className={cn(isEmbedMode ? 'lg:col-span-12 space-y-4 pt-2 border-t border-line-subtle' : 'order-1 space-y-4')}>
                {isEmbedMode && (
                  <button
                    type="button"
                    onClick={() => setShowExtrasInEmbed((prev) => !prev)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-line-subtle bg-surface-1/50 px-4 py-3 text-left text-xs font-semibold text-ink-2 hover:bg-surface-2/60 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <HiOutlinePaperClip className="size-4 text-action shrink-0" />
                      <span>
                        Anexar fotos ou documentos extras deste evento (opcional)
                        {totalAttachmentCount > 0 ? ` • ${totalAttachmentCount} anexado(s)` : ''}
                      </span>
                    </span>
                    <HiOutlineChevronDown
                      className={cn(
                        'size-4 text-ink-muted transition-transform',
                        showExtrasInEmbed && 'rotate-180',
                      )}
                    />
                  </button>
                )}

                <div className={cn('space-y-4', !shouldDisplayAttachmentsBlock && 'hidden')}>
                  <MediaList
                    items={attachmentFiles}
                    pendingItems={pendingMediaItems}
                    orderName="ordemArquivos"
                    captionPrefix="legenda:"
                    removeName="removerArquivo"
                    coverName="capaArquivo"
                    showCover={!isEmbedMode}
                    hideEmptyUrlPrompt
                    compactToolbar
                    galleryMode
                    onAddFilesClick={() => fileDropActionsRef.current?.openPicker()}
                    captionPlaceholder="Legenda deste arquivo (opcional)"
                    onDropNewFiles={(dropped) => fileDropActionsRef.current?.addFiles(dropped)}
                    onRemovePending={(tempId) => fileDropActionsRef.current?.removeFileByTempId(tempId)}
                    onUpdatePendingCaption={(tempId, cap) =>
                      fileDropActionsRef.current?.updateCaptionByTempId(tempId, cap)
                    }
                    onUpdatePendingFraming={(tempId, fp, fm) =>
                      fileDropActionsRef.current?.updateFramingByTempId(tempId, fp, fm)
                    }
                  />

                  <FileDrop
                    name="arquivos"
                    accept={accept}
                    maxBytes={maxBytes}
                    captionName="captions"
                    hasExistingFiles={attachmentFiles.length > 0}
                    initialFiles={draftMediaList(saved, 'arquivos')}
                    hideQueueList
                    compact
                    hideDropzone={totalAttachmentCount > 0}
                    disableAutoCover={isEmbedMode}
                    onPendingEntriesChange={setPendingFileEntries}
                    onRegisterActions={(actions) => {
                      fileDropActionsRef.current = actions;
                    }}
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* ── BLOCO 3 (DIREITA 4 COLUNAS): Publicação e Classificação (padronizado à direita) ── */}
        <div className="flex flex-col gap-6 lg:col-span-4 order-2 lg:sticky lg:top-6">
          <Card title="Publicação e Formato">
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
                      ? 'Itens "Publicados" ficam visíveis imediatamente no site.'
                      : 'Salve como rascunho ou envie para revisão da curadoria.'
                  }
                />
              )}
            />

            {/* Atalho amigável de Livro igual à V1 */}
            <label className="flex items-start gap-3 rounded-xl border border-line-subtle bg-surface-1/50 p-3.5 cursor-pointer hover:border-line transition-colors">
              <input
                type="checkbox"
                checked={isBookSelected}
                onChange={(e) => handleToggleBook(e.target.checked)}
                className="mt-0.5 size-4 rounded border-line text-action accent-action focus:ring-action cursor-pointer shrink-0"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <HiOutlineBookOpen className="size-4 text-action shrink-0" />
                  <span>Este item é um Livro?</span>
                </span>
                <span className="block text-xs text-ink-muted mt-0.5 leading-relaxed">
                  Ativa o leitor digital folheável (modo livro).
                </span>
              </span>
            </label>

            {mediaComposition.isMixed && (
              <div
                data-testid="mixed-media-notice"
                className="rounded-xl border border-action/25 bg-action/5 p-3 text-xs leading-relaxed space-y-1"
              >
                <div className="flex items-center gap-1.5 font-semibold text-ink">
                  <HiSquare3Stack3D size={14} className="text-action shrink-0" />
                  <span>Mídias mistas detectadas ({mediaComposition.summaryText})</span>
                </div>
              </div>
            )}

            {/* Tipo de mídia detectado automaticamente, com opção discreta de ajuste manual */}
            <div className="rounded-xl border border-line-subtle/80 bg-surface-1/30 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-muted">
                  Formato: <strong className="text-ink">{formattedTypeLabel}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setShowManualMediaType((prev) => !prev)}
                  className="font-semibold text-action hover:underline cursor-pointer"
                >
                  {showManualMediaType ? 'Ocultar' : 'Alterar tipo'}
                </button>
              </div>

              <div className={cn('mt-3 pt-2.5 border-t border-line-subtle', !showManualMediaType && 'hidden')}>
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
                    />
                  )}
                />
              </div>
            </div>
          </Card>

          <Card
            title="Classificação no Acervo"
            icon={<HiOutlineFolder className="size-4 text-action" />}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-2 rounded-xl border border-line-subtle bg-surface-2 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setClassificationTab('collections')}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                    classificationTab === 'collections'
                      ? 'bg-action text-on-action shadow-xs'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  Coleções
                </button>
                <button
                  type="button"
                  onClick={() => setClassificationTab('groups')}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                    classificationTab === 'groups'
                      ? 'bg-action text-on-action shadow-xs'
                      : 'text-ink-muted hover:text-ink',
                  )}
                >
                  Agrupamentos
                </button>
              </div>

              <div className={cn('space-y-2', classificationTab !== 'collections' && 'hidden')}>
                <CollectionPicker
                  collections={collections}
                  selected={draftValues(saved, 'collectionIds', item.collectionIds ?? [])}
                />
              </div>

              <div className={cn('space-y-2', classificationTab !== 'groups' && 'hidden')}>
                <GroupPicker
                  groups={groups}
                  selected={draftValues(saved, 'groupIds', item.groupIds ?? [])}
                />
              </div>
            </div>
          </Card>
        </div>

        {/* ── BLOCO 2 (ESQUERDA 8 COLUNAS): Ficha Única Limpa (Identificação + Data/Local + Contexto) ── */}
        <div className="lg:col-span-8 order-1">
          <section className="overflow-hidden rounded-2xl border border-line bg-raised shadow-2xs">
            {/* Seção A: Identificação */}
            <div className="border-b border-line-subtle p-5 sm:p-7 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-ink">
                <HiOutlineIdentification className="size-4 text-action" />
                <h2>Identificação</h2>
              </div>

              <div className="space-y-2">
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
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    titleProps.onChange(e);
                    const val = e.target.value;
                    if (!isCustomSlug) {
                      setValue('slug', slugify(val), { shouldValidate: true });
                    }
                  }}
                  error={errors.title?.message}
                  placeholder="Ex: Discurso na Câmara dos Deputados"
                />

                {/* Endereço URL discreto — só abre se a cliente quiser personalizar */}
                <div className="rounded-xl border border-line-subtle/80 bg-surface-1/40 px-3 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-ink-muted min-w-0">
                      <HiOutlineLink className="size-3.5 text-action shrink-0" />
                      <span>Endereço no site:</span>
                      <code className="truncate font-mono text-ink-2">
                        /item/{slugValue || 'gerado-automaticamente'}
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSlugPanelOpen((prev) => !prev)}
                      className="text-xs font-semibold text-action hover:underline cursor-pointer shrink-0"
                    >
                      {isSlugPanelOpen ? 'Ocultar' : 'Personalizar URL'}
                    </button>
                  </div>

                  <div className={cn('mt-3 pt-3 border-t border-line-subtle', !isSlugPanelOpen && 'hidden')}>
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
                      placeholder="Gerado automaticamente a partir do título"
                      manualPlaceholder="Ex: discurso-camara-1988"
                      help=""
                    />
                  </div>
                </div>
              </div>

              <TextArea
                label="Descrição"
                rows={4}
                badge={
                  <span className="text-xs font-mono text-ink-muted">
                    {(watch('description') ?? '').length}/5000
                  </span>
                }
                placeholder="Descreva o contexto histórico, conteúdo ou resumo deste item..."
                {...register('description')}
                error={errors.description?.message}
              />
            </div>

            {/* Seção B: Data e Localização */}
            <div className="border-b border-line-subtle bg-surface-1/30 p-5 sm:p-7 space-y-5">
              <div className="flex items-center gap-2 text-sm font-bold text-ink">
                <HiOutlineCalendarDays className="size-4 text-action" />
                <h2>Data e Localização (Opcional)</h2>
              </div>

              <div className="grid gap-6 md:grid-cols-2 items-start">
                <DateField
                  compact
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

                <div className="space-y-3">
                  {(() => {
                    const currentCountry = (watch('locationCountry') ?? '').trim();
                    const isForeignCountry = Boolean(currentCountry) && !isBrazilCountry(currentCountry);
                    const locationCountryProps = register('locationCountry');
                    return (
                      <>
                        <Field
                          label="País (opcional)"
                          icon={<HiOutlineGlobeAlt className="size-4" />}
                          list="item-location-countries"
                          {...locationCountryProps}
                          onChange={(e) => {
                            locationCountryProps.onChange(e);
                            const nextCountry = e.target.value.trim();
                            const nextIsForeign = Boolean(nextCountry) && !isBrazilCountry(nextCountry);
                            const currentState = (watch('locationState') ?? '').trim();
                            if (nextIsForeign && currentState && isBrazilianUF(currentState)) {
                              setValue('locationState', '', { shouldDirty: true });
                            }
                          }}
                          error={errors.locationCountry?.message}
                          placeholder="Ex: Brasil, China, Portugal"
                        />
                        <datalist id="item-location-countries">
                          {PAISES_COMUNS.map((pais) => (
                            <option key={pais} value={pais} />
                          ))}
                        </datalist>

                        {isForeignCountry ? (
                          <Field
                            label="Estado / Província (opcional)"
                            icon={<HiOutlineMapPin className="size-4" />}
                            {...register('locationState')}
                            error={errors.locationState?.message}
                            placeholder="Ex: Guangdong, Califórnia (opcional)"
                          />
                        ) : (
                          <Controller
                            name="locationState"
                            control={control}
                            render={({ field }) => (
                              <StatePicker
                                label="Estado (opcional)"
                                selected={field.value ?? null}
                                onValueChange={field.onChange}
                                error={errors.locationState?.message}
                                placeholder="Selecione o estado (opcional)"
                              />
                            )}
                          />
                        )}

                        <Field
                          label="Cidade (opcional)"
                          icon={<HiOutlineBuildingOffice2 className="size-4" />}
                          {...register('locationCity')}
                          error={errors.locationCity?.message}
                          placeholder={isForeignCountry ? 'Ex: Pequim, Lisboa' : 'Ex: Brasília'}
                        />
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>

            {/* Seção C: Pessoas, Evento e Direitos */}
            <div className="p-5 sm:p-7 space-y-5">
              <div className="flex items-center gap-2 text-sm font-bold text-ink">
                <HiOutlineSparkles className="size-4 text-action" />
                <h2>Pessoas, Evento e Direitos (Opcional)</h2>
              </div>

              <div className="grid gap-5 md:grid-cols-2 items-start">
                <Controller
                  name="people"
                  control={control}
                  render={({ field }) => (
                    <PeopleTagInput
                      name="people"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      error={errors.people?.message}
                      placeholder="Digite o nome e pressione Enter"
                      help="Pressione Enter após digitar cada nome."
                    />
                  )}
                />

                <Field
                  label="Evento relacionado"
                  icon={<HiOutlineCalendarDays className="size-4" />}
                  {...register('event')}
                  error={errors.event?.message}
                  placeholder="Ex: Congresso Nacional de 1988"
                />
              </div>

              <TextArea
                label="Direitos autorais"
                rows={2}
                placeholder="Ex: Domínio Público / Acervo Institucional"
                {...register('rights')}
                error={errors.rights?.message}
              />
            </div>
          </section>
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

export interface ItemFormProps {
  readonly item: ItemFormData;
  readonly files: ExistingFile[];
  readonly collections: Array<{ id: string; title: string; groupName: string | null }>;
  readonly groups?: Array<{ id: string; name: string }>;
  readonly canPublish: boolean;
  readonly accept: string;
  readonly maxBytes: number;
}

export function ItemForm({
  item,
  files,
  collections,
  groups = [],
  canPublish,
  accept,
  maxBytes,
}: ItemFormProps): React.JSX.Element {
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const draft = useFormDraft({
    key: `item:${item.id ?? 'novo'}`,
    formRef,
    fileFields: ['arquivos', 'capa'],
    actionState: { error: serverError ?? undefined },
  });

  const saved = draft.restored;
  const value = (name: string, fallback: string | null | undefined): string | null | undefined =>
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

function DangerZone({ id }: { readonly id: string }): React.JSX.Element {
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
