'use client';

import { Fragment, useState, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { saveCollection } from '@/app/admin/actions';
import { collectionFormSchema, type CollectionFormValues, type CollectionFormInput } from '@/lib/schemas/collection';
import { CollectionKind, PublishStatus } from '@/generated/prisma';
import { slugify } from '@/lib/utils/strings';
import {
  Field,
  TextArea,
  Select,
  Checkbox,
  Fieldset,
  SubmitButton,
  FormError,
  SlugField,
} from '@/components/admin/ui';
import { CoverField } from '@/components/admin/cover-field';
import { PersonPicker } from '@/components/admin/person-picker';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftChecked,
  draftValue,
  draftValues,
  useFormDraft,
} from '@/lib/admin/use-form-draft';

export interface CollectionFormData {
  id?: string;
  slug?: string;
  title?: string;
  description?: string | null;
  eyebrow?: string | null;
  groupId?: string | null;
  featured?: boolean;
  position?: number;
  referenceDate?: string | null;
  status?: string;
  coverUrl?: string | null;
  kind?: string;
  personIds?: string[];
}

function CollectionFormFields({
  value,
  collection,
  accept,
  maxBytes,
  saved,
  people,
  groups,
  canPublish,
  serverError,
  isPending,
}: {
  value: (name: string, fallback: string | null | undefined) => string | null | undefined;
  collection: CollectionFormData;
  accept: string;
  maxBytes: number;
  saved: ReturnType<typeof useFormDraft>['restored'];
  people: Array<{ id: string; name: string; role: string | null }>;
  groups: Array<{ id: string; name: string }>;
  canPublish: boolean;
  serverError: string | null;
  isPending: boolean;
}) {
  const initialTitle = value('title', collection.title) ?? '';
  const initialSlug = value('slug', collection.slug) ?? '';

  const [isCustomSlug, setIsCustomSlug] = useState(
    Boolean(initialSlug && initialSlug !== slugify(initialTitle))
  );

  const {
    register,
    control,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<CollectionFormInput, unknown, CollectionFormValues>({
    resolver: zodResolver(collectionFormSchema),
    mode: 'onTouched',
    defaultValues: {
      id: collection.id,
      title: initialTitle,
      slug: initialSlug,
      eyebrow: value('eyebrow', collection.eyebrow) ?? '',
      description: value('description', collection.description) ?? '',
      kind: (value('kind', collection.kind ?? CollectionKind.PADRAO) as CollectionFormValues['kind']) ?? CollectionKind.PADRAO,
      status: (value('status', collection.status ?? PublishStatus.RASCUNHO) as CollectionFormValues['status']) ?? PublishStatus.RASCUNHO,
      groupId: value('groupId', collection.groupId ?? '') ?? '',
      referenceDate: value('referenceDate', collection.referenceDate ?? '') ?? '',
      position: Number(value('position', String(collection.position ?? 0))) || 0,
      featured: draftChecked(saved, 'featured', collection.featured),
      personIds: draftValues(saved, 'personIds', collection.personIds ?? []),
    },
  });

  const slugValue = watch('slug') ?? '';
  const titleProps = register('title');

  return (
    <>
      <div className="flex flex-col gap-6 lg:col-span-2">
        <Fieldset legend="Identificação">
          <Field
            label="Título"
            required
            placeholder="Título da coleção ou conjunto documental"
            {...titleProps}
            onChange={(e) => {
              titleProps.onChange(e);
              const val = e.target.value;
              if (!isCustomSlug) {
                setValue('slug', slugify(val), { shouldValidate: true });
              }
            }}
            error={errors.title?.message}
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
            manualPlaceholder="ex.: atas-e-resolucoes"
            help="Identificador único na URL para acesso direto à coleção."
          />
          <Field
            label="Rótulo curto"
            {...register('eyebrow')}
            error={errors.eyebrow?.message}
            placeholder="ex.: COLEÇÃO, SÉRIE, DOSSIÊ, REGISTROS"
            help="Classificação exibida no topo do cartão de acervo."
          />
          <TextArea
            label="Descrição"
            placeholder="Apresentação da coleção, período abrangido e relevância do conjunto..."
            rows={6}
            {...register('description')}
            error={errors.description?.message}
          />
        </Fieldset>

        <Fieldset legend="Capa">
          <CoverField
            name="capa"
            currentUrl={collection.coverUrl ?? null}
            accept={accept}
            maxBytes={maxBytes}
            initialFile={saved?.files.capa ?? null}
          />
        </Fieldset>

        <Fieldset
          legend="Personalidades"
          description="A quem este conjunto se refere."
        >
          <PersonPicker
            people={people}
            selected={draftValues(saved, 'personIds', collection.personIds ?? [])}
          />
        </Fieldset>
      </div>

      <div className="flex flex-col gap-6">
        <Fieldset legend="Organização">
          <Controller
            control={control}
            name="kind"
            render={({ field }) => (
              <Select
                label="Tipo"
                name="kind"
                value={field.value}
                onValueChange={field.onChange}
                options={[
                  { value: CollectionKind.PADRAO, label: 'Coleção comum' },
                  { value: CollectionKind.PERSONALIDADE, label: 'Acervo de personalidade' },
                ]}
                help="Coleção padrão aparece nas listagens gerais. Acervo de personalidade vincula-se ao perfil da pessoa."
                error={errors.kind?.message}
              />
            )}
          />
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
                        { value: PublishStatus.ARQUIVADO, label: 'Arquivado' },
                      ]
                    : []),
                ]}
                error={errors.status?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="groupId"
            render={({ field }) => (
              <Select
                label="Grupo"
                name="groupId"
                value={field.value ?? ''}
                onValueChange={field.onChange}
                options={[
                  { value: '', label: 'Sem grupo' },
                  ...groups.map((group) => ({ value: group.id, label: group.name })),
                ]}
                error={errors.groupId?.message}
              />
            )}
          />
          <Field
            label="Data de referência"
            type="date"
            {...register('referenceDate')}
            error={errors.referenceDate?.message}
            help="Data de referência ou marco cronológico principal."
          />
          <Field
            label="Ordem"
            type="number"
            {...register('position')}
            error={errors.position?.message}
            help="Ordem de exibição dentro do grupo (menor número aparece primeiro)."
          />
          <Checkbox
            label="Exibir em destaque"
            name="featured"
            defaultChecked={draftChecked(saved, 'featured', collection.featured)}
            help="Destaca a coleção na página inicial do acervo."
          />
        </Fieldset>

        <FormError message={serverError ?? undefined} />

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton disabled={isSubmitting || isPending}>
            {collection.id ? 'Salvar alterações' : 'Criar coleção'}
          </SubmitButton>
          <Link
            href="/admin/colecoes"
            className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover"
          >
            Cancelar
          </Link>
        </div>
      </div>
    </>
  );
}

export function CollectionForm({
  collection,
  groups,
  people,
  canPublish,
  accept,
  maxBytes,
}: {
  collection: CollectionFormData;
  groups: Array<{ id: string; name: string }>;
  people: Array<{ id: string; name: string; role: string | null }>;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isNew = !collection.id;

  const draft = useFormDraft({
    key: `colecao:${collection.id ?? 'nova'}`,
    formRef,
    fileFields: ['capa'],
    actionState: { error: serverError ?? undefined },
  });

  const saved = draft.restored;
  const value = (name: string, fallback: string | null | undefined) =>
    draftValue(saved, name, fallback);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current) return;

    // Trigger HTML5 / client validation first
    const titleInput = formRef.current.querySelector('input[name="title"]') as HTMLInputElement | null;
    if (titleInput && !titleInput.value.trim()) {
      toast.error('Por favor, revise os campos destacados em vermelho.');
      titleInput.focus();
      return;
    }

    setServerError(null);
    const formData = new FormData(formRef.current);

    startTransition(async () => {
      try {
        const result = await saveCollection({}, formData);
        if (result?.error) {
          setServerError(result.error);
          toast.error(result.error);
        } else {
          toast.success(isNew ? 'Coleção criada com sucesso!' : 'Alterações salvas com sucesso!');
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
        const msg = err instanceof Error ? err.message : 'Ocorreu um erro ao salvar a coleção.';
        setServerError(msg);
        toast.error(msg);
      }
    });
  };

  return (
    <>
      <div className="mt-6">
        <DraftBanner
          savedAt={draft.offered?.savedAt ?? null}
          onRestore={draft.restore}
          onDiscard={draft.discard}
        />
      </div>

      <form
        ref={formRef}
        noValidate
        onSubmit={onSubmit}
        className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3"
      >
        {collection.id && <input type="hidden" name="id" value={collection.id} />}

        <Fragment key={draft.version}>
          <CollectionFormFields
            value={value}
            collection={collection}
            accept={accept}
            maxBytes={maxBytes}
            saved={saved}
            people={people}
            groups={groups}
            canPublish={canPublish}
            serverError={serverError}
            isPending={isPending}
          />
        </Fragment>
      </form>
    </>
  );
}
