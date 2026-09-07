'use client';

import { Fragment, useState, useRef, useTransition, useMemo } from 'react';
import Link from 'next/link';
import { HiSquare3Stack3D } from 'react-icons/hi2';
import { useForm, Controller, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { saveItem, deleteItem } from '@/app/admin/actions';
import { itemFormSchema, type ItemFormValues } from '@/lib/schemas/item';
import { slugify } from '@/lib/utils/strings';
import { Field, TextArea, Select, SubmitButton, FormError, SlugField } from '@/components/admin/ui';
import { FileDrop } from '@/components/admin/file-drop';
import { MediaList } from '@/components/admin/media-list';
import { DateField, type DateFieldValue } from '@/components/admin/date-field';
import { CollectionPicker } from '@/components/admin/collection-picker';
import { StatePicker } from '@/components/admin/state-picker';
import { MEDIA_OPTIONS, getMediaComposition } from '@/lib/acervo';
import type { DatePrecision } from '@/generated/prisma';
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
  date: DateFieldValue;
  collectionIds: string[];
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

  const mediaComposition = useMemo(() => getMediaComposition(files), [files]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema) as any,
    mode: 'onTouched',
    defaultValues: {
      id: item.id,
      title: initialTitle,
      slug: initialSlug,
      description: value('description', item.description) ?? '',
      type: (value('type', item.type ?? 'DOCUMENTO') as ItemFormValues['type']) ?? 'DOCUMENTO',
      status: (value('status', item.status ?? 'RASCUNHO') as ItemFormValues['status']) ?? 'RASCUNHO',
      embedUrl: value('embedUrl', item.embedUrl) ?? '',
      locationState: value('locationState', item.locationState) ?? '',
      locationCity: value('locationCity', item.locationCity) ?? '',
      people: value('people', item.people) ?? '',
      event: value('event', item.event) ?? '',
      rights: value('rights', item.rights) ?? '',
      collectionIds: draftValues(saved, 'collectionIds', item.collectionIds ?? []),
      datePrecision: (value('datePrecision', item.date?.precision) as ItemFormValues['datePrecision']) ?? '',
      datePeriodType: (value('datePeriodType', item.date?.periodType) as ItemFormValues['datePeriodType']) ?? 'ANO',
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
  const titleProps = register('title');

  const onSubmit = async () => {
    if (!formRef.current) return;
    setServerError(null);
    const formData = new FormData(formRef.current);
    formData.set('slug', slugValue);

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
    periodType: (value('datePeriodType', item.date?.periodType) as 'ANO' | 'MES' | 'DIA' | null) ?? null,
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
      className="pb-8"
    >
      {item.id && <input type="hidden" name="id" value={item.id} />}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-8">
          <Card
            title="Arquivos"
            hint="Defina a imagem de capa e ajuste a área de foco visual clicando em 'Área de foco'. Arraste para reordenar os arquivos."
          >
            <MediaList
              items={files}
              orderName="ordemArquivos"
              captionPrefix="legenda:"
              removeName="removerArquivo"
              coverName="capaArquivo"
              captionPlaceholder="Legenda (opcional) — ex.: verso da folha 3"
            />
            <FileDrop
              name="arquivos"
              accept={accept}
              maxBytes={maxBytes}
              captionName="captions"
              hasExistingFiles={files.length > 0}
              initialFiles={draftMediaList(saved, 'arquivos')}
            />

            <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-line-subtle">
              <Field
                label="Link de vídeo (URL)"
                {...register('embedUrl')}
                error={errors.embedUrl?.message}
                placeholder="https://www.youtube.com/watch?v=… ou https://app.iptvmax.com/s/embed?v=…"
                help="Link de incorporação (YouTube, Vimeo, IPTVMax, etc.)."
              />

              <Field
                label="Link da imagem de capa (URL)"
                name="capaUrl"
                defaultValue={draftValue(saved, 'capaUrl', files.find((f) => f.fileName === 'cover-external')?.url ?? '') ?? ''}
                placeholder="https://exemplo.com/imagem-de-capa.jpg"
                help="Link direto de imagem para a capa do item (ideal para vídeos)."
              />
            </div>
          </Card>

          <Card title="Identificação">
            <Field
              label="Título"
              required
              {...titleProps}
              onChange={(e) => {
                titleProps.onChange(e);
                const val = e.target.value;
                if (!isCustomSlug) {
                  setValue('slug', slugify(val), { shouldValidate: true });
                }
              }}
              error={errors.title?.message}
              placeholder="Título do documento, fotografia, registro ou obra"
            />
            <SlugField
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
              manualPlaceholder="ex.: documento-oficial-1970"
              help="Identificador único na URL pública do item."
            />
            <TextArea
              label="Descrição"
              rows={6}
              placeholder="Resumo do conteúdo, contexto histórico, pessoas presentes e detalhes relevantes..."
              {...register('description')}
              error={errors.description?.message}
              help="Descrição informativa exibida nos resultados de busca, cartões e página detalhada."
            />
          </Card>

          <Card
            title="Contexto"
            hint="Quem, onde e em que ocasião. É o que permite navegar o acervo por pessoa, lugar ou evento."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <StatePicker selected={value('locationState', item.locationState) ?? null} />
              <Field
                label="Cidade"
                {...register('locationCity')}
                error={errors.locationCity?.message}
                placeholder="ex.: Brasília, São Paulo, Rio de Janeiro"
                help="Cidade onde o registro ou documento foi produzido."
              />
            </div>

            <Field
              label="Pessoas relacionadas"
              {...register('people')}
              error={errors.people?.message}
              placeholder="ex.: Maria Silva, Carlos Santos, Ana Souza"
              help="Separe os nomes por vírgula para indexação no acervo."
            />

            <Field
              label="Evento relacionado"
              {...register('event')}
              error={errors.event?.message}
              placeholder="ex.: 1º Congresso Nacional, Reunião Plenária, Posse Solene"
              help="Evento, solenidade ou ocasião associada ao registro."
            />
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
                    { value: 'RASCUNHO', label: 'Rascunho' },
                    { value: 'EM_REVISAO', label: 'Em revisão' },
                    ...(canPublish
                      ? [
                          { value: 'APROVADO', label: 'Aprovado' },
                          { value: 'PUBLICADO', label: 'Publicado' },
                          { value: 'ARQUIVADO', label: 'Arquivado' },
                        ]
                      : []),
                  ]}
                  help={
                    canPublish
                      ? 'Só itens publicados aparecem no acervo público.'
                      : 'Seu papel permite catalogar e enviar para revisão. A publicação é da curadoria.'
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
                      ? 'Para acervos com formatos múltiplos, selecione "Multimídia" ou o tipo principal de catálogo.'
                      : 'Classificação principal do item no acervo e na busca pública.'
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
              placeholder="ex.: Acervo institucional, Domínio público, Direitos reservados"
              {...register('rights')}
              error={errors.rights?.message}
              help="Titularidade, licença, créditos ou condições de uso."
            />
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-subtle bg-raised/95 backdrop-blur-xl">
        <div className="container-memo flex flex-wrap items-center gap-4 py-3">
          <FormError message={serverError ?? undefined} />
          <div className="ml-auto flex items-center gap-3">
            <Link
              href="/admin/itens"
              className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover transition-colors"
            >
              Cancelar
            </Link>
            <SubmitButton loading={isPending || isSubmitting}>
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
  canPublish,
  accept,
  maxBytes,
}: {
  item: ItemFormData;
  files: ExistingFile[];
  collections: Array<{ id: string; title: string; groupName: string | null }>;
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

function Card({
  title,
  hint,
  collapsible,
  children,
}: {
  title: string;
  hint?: string;
  collapsible?: boolean;
  children: React.ReactNode;
}) {
  const body = (
    <div className="flex flex-col gap-4 px-6 pb-6">
      {hint && <p className="text-sm text-ink-muted">{hint}</p>}
      {children}
    </div>
  );

  if (collapsible) {
    return (
      <details className="overflow-hidden rounded-card border border-line-subtle bg-raised">
        <summary className="cursor-pointer list-none px-6 py-4 text-sm font-bold tracking-wide text-ink-2 uppercase marker:content-none">
          {title} <span className="ml-1 font-normal text-ink-muted">(abrir)</span>
        </summary>
        {body}
      </details>
    );
  }

  return (
    <section className="overflow-hidden rounded-card border border-line-subtle bg-raised">
      <h2 className="px-6 py-4 text-sm font-bold tracking-wide text-ink-2 uppercase">{title}</h2>
      {body}
    </section>
  );
}

function DangerZone({ id }: { id: string }) {
  return (
    <div className="mt-8 mb-28">
      <form
        action={deleteItem}
        className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-danger-ink/20 bg-danger px-6 py-4"
      >
        <input type="hidden" name="id" value={id} />
        <div>
          <p className="text-sm font-semibold text-danger-ink">Excluir este item</p>
          <p className="text-xs text-danger-ink/80">
            Remove também os arquivos enviados. O histórico guarda o estado anterior.
          </p>
        </div>
        <button
          type="submit"
          className="rounded-pill border border-danger-ink/30 px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-ink/10 cursor-pointer transition-colors"
        >
          Excluir
        </button>
      </form>
    </div>
  );
}
