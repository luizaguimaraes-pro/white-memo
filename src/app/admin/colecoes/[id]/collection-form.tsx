'use client';

import { Fragment, useState, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { saveCollection, reorderCollectionItems } from '@/app/admin/actions';
import { collectionFormSchema, type CollectionFormValues, type CollectionFormInput } from '@/lib/schemas/collection';
import { CollectionKind, PublishStatus } from '@/generated/prisma';
import { slugify } from '@/lib/utils/strings';
import {
  Field,
  TextArea,
  Select,
  Checkbox,
  Card,
  SubmitButton,
  FormError,
  SlugField,
} from '@/components/admin/ui';
import { CoverField } from '@/components/admin/cover-field';
import { PersonPicker } from '@/components/admin/person-picker';
import {
  CollectionItemsReorder,
  type CollectionReorderItem,
} from '@/components/admin/collection-items-reorder';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftChecked,
  draftValue,
  draftValues,
  useFormDraft,
} from '@/lib/admin/use-form-draft';
import {
  HiOutlinePhoto,
  HiOutlineIdentification,
  HiOutlineDocumentText,
  HiOutlineUsers,
  HiOutlineFolder,
} from 'react-icons/hi2';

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
  collectionItems,
  canPublish,
  serverError,
  isPending,
}: {
  value: (name: string, fallback: string | null | undefined) => string | null | undefined;
  collection: CollectionFormData;
  accept: string;
  maxBytes: number;
  saved: ReturnType<typeof useFormDraft>['restored'];
  people: Array<{ id: string; name: string; role: string | null; coverUrl?: string | null }>;
  groups: Array<{ id: string; name: string }>;
  collectionItems: CollectionReorderItem[];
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
      <div className="flex flex-col gap-6 lg:gap-8 min-w-0">
        <Card
          title="Identificação da Coleção"
          hint="Título oficial, identificador permanente na URL e contextualização documental para orientação dos pesquisadores."
          icon={<HiOutlineIdentification className="size-4 text-action" />}
          badge={
            <span className="text-xs font-mono text-ink-muted">
              {(watch('title') ?? '').length}/255
            </span>
          }
        >
          <Field
            label="Título"
            required
            icon={<HiOutlineDocumentText className="size-4" />}
            placeholder="Informe o título oficial da coleção"
            {...titleProps}
            onChange={(e) => {
              titleProps.onChange(e);
              const val = e.target.value;
              if (!isCustomSlug) {
                setValue('slug', slugify(val), { shouldValidate: true });
              }
            }}
            error={errors.title?.message}
            help="Informe o nome oficial da coleção exibido no acervo, nas listagens e na navegação temática."
          />
          <SlugField
            prefix="/c/"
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
            placeholder="Informe o identificador gerado automaticamente do título"
            manualPlaceholder="Informe o identificador exclusivo da coleção na URL"
            help="Informe o identificador permanente na URL para acesso direto a esta coleção."
          />
          <Field
            label="Rótulo curto"
            {...register('eyebrow')}
            error={errors.eyebrow?.message}
            placeholder="Informe o rótulo de categoria"
            help="Informe a classificação ou categoria exibida no topo do cartão e no cabeçalho da coleção."
          />
          <TextArea
            label="Descrição"
            placeholder="Informe a descrição detalhada da coleção"
            rows={6}
            badge={
              <span className="text-xs font-mono text-ink-muted">
                {(watch('description') ?? '').length}/5000
              </span>
            }
            {...register('description')}
            error={errors.description?.message}
            help="Informe a contextualização histórica e o escopo documental deste conjunto para orientação dos pesquisadores."
          />
        </Card>

        <Card
          title="Capa & Identidade Visual"
          hint="Defina a imagem de capa e ajuste a área de visualização e ponto focal para exibição harmônica no catálogo e destaques."
          icon={<HiOutlinePhoto className="size-4 text-action" />}
          badge={
            collection.coverUrl ? (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                Capa configurada
              </span>
            ) : undefined
          }
        >
          <CoverField
            name="capa"
            currentUrl={collection.coverUrl ?? null}
            accept={accept}
            maxBytes={maxBytes}
            initialFile={saved?.files.capa ?? null}
          />
        </Card>

        <Card
          title="Personalidades Relacionadas"
          hint="Vincule as figuras históricas ou personalidades a quem este conjunto documental se refere."
          icon={<HiOutlineUsers className="size-4 text-action" />}
          badge={
            draftValues(saved, 'personIds', collection.personIds ?? []).length > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                {draftValues(saved, 'personIds', collection.personIds ?? []).length} selecionada(s)
              </span>
            ) : undefined
          }
        >
          <PersonPicker
            people={people}
            selected={draftValues(saved, 'personIds', collection.personIds ?? [])}
          />
        </Card>

        {collection.id && (
          <CollectionItemsReorder
            collectionId={collection.id}
            initialItems={collectionItems}
            onSaveOrder={(orderedIds) => reorderCollectionItems(collection.id!, orderedIds)}
          />
        )}
      </div>

      <div className="flex flex-col gap-6 lg:gap-8 min-w-0">
        <Card
          title="Organização & Publicação"
          hint="Defina a tipologia, fundo documental, situação de publicação e ordem de apresentação."
          icon={<HiOutlineFolder className="size-4 text-action" />}
        >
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
                help="Informe se esta coleção é um conjunto documental temático padrão ou se constitui o acervo biográfico de uma personalidade."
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
                      ]
                    : []),
                ]}
                help="Informe a situação de visibilidade. Apenas coleções marcadas como 'Publicado' ficam acessíveis aos cidadãos no acervo."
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
                help="Informe o grupo institucional ou fundo arquivístico do 1º nível ao qual esta coleção pertence."
                error={errors.groupId?.message}
              />
            )}
          />
          <Field
            label="Data de referência"
            type="date"
            placeholder="Informe a data de referência"
            {...register('referenceDate')}
            defaultValue={value('referenceDate', collection.referenceDate) || undefined}
            error={errors.referenceDate?.message}
            help="Informe a data de referência ou marco cronológico inaugural dos registros desta coleção."
          />
          <Field
            label="Ordem"
            type="number"
            placeholder="Informe a ordem numérica de exibição"
            {...register('position')}
            error={errors.position?.message}
            help="Informe o número de ordenação desta coleção no grupo (valores menores aparecem primeiro)."
          />
          <Checkbox
            label="Exibir em destaque"
            name="featured"
            defaultChecked={draftChecked(saved, 'featured', collection.featured)}
            help="Marque esta opção para destacar a coleção na página inicial do centro de memória."
          />
        </Card>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-subtle bg-raised/95 backdrop-blur-xl shadow-lg">
        <div className="container-memo flex flex-wrap items-center justify-between gap-4 py-3">
          <div className="min-w-0 flex-1">
            <FormError message={serverError ?? undefined} />
          </div>
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            <Link
              href="/admin/colecoes"
              className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover transition-colors"
            >
              Cancelar
            </Link>
            <SubmitButton
              loading={isPending || isSubmitting}
              loadingTitle={collection.id ? 'Atualizando coleção...' : 'Criando coleção...'}
              loadingSubtitle="Salvando informações e capa da coleção"
            >
              {collection.id ? 'Salvar alterações' : 'Criar coleção'}
            </SubmitButton>
          </div>
        </div>
      </div>
    </>
  );
}

export function CollectionForm({
  collection,
  groups,
  people,
  collectionItems = [],
  canPublish,
  accept,
  maxBytes,
}: {
  collection: CollectionFormData;
  groups: Array<{ id: string; name: string }>;
  people: Array<{ id: string; name: string; role: string | null; coverUrl?: string | null }>;
  collectionItems?: CollectionReorderItem[];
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

  const onSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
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
          toast.success(isNew ? 'Coleção criada com sucesso!' : 'Coleção atualizada com sucesso!');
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
        className="mt-6 grid grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-[minmax(0,1.8fr)_minmax(330px,1fr)] pb-32"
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
            collectionItems={collectionItems}
            canPublish={canPublish}
            serverError={serverError}
            isPending={isPending}
          />
        </Fragment>
      </form>
    </>
  );
}
