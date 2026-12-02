'use client';

import { Fragment, useState, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { saveGroup, reorderGroupCollections, reorderGroupItems } from '@/app/admin/actions';
import { groupFormSchema, type GroupFormValues, type GroupFormInput } from '@/lib/schemas/group';
import { slugify } from '@/lib/utils/strings';
import {
  Field,
  TextArea,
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
} from 'react-icons/hi2';
import { CoverField } from '@/components/admin/cover-field';
import {
  CollectionItemsReorder,
  type CollectionReorderItem,
} from '@/components/admin/collection-items-reorder';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftChecked,
  draftValue,
  useFormDraft,
} from '@/lib/admin/use-form-draft';

export interface GroupFormData {
  id?: string;
  slug?: string;
  name?: string;
  description?: string | null;
  eyebrow?: string | null;
  featured?: boolean;
  position?: number;
  coverUrl?: string | null;
}

function GroupFormFields({
  formRef,
  value,
  group,
  groupCollections,
  groupItems,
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
  group: GroupFormData;
  groupCollections: CollectionReorderItem[];
  groupItems: CollectionReorderItem[];
  accept: string;
  maxBytes: number;
  saved: ReturnType<typeof useFormDraft>['restored'];
  serverError: string | null;
  setServerError: (err: string | null) => void;
  isPending: boolean;
  startTransition: (callback: () => Promise<void>) => void;
}) {
  const initialName = value('name', group.name) ?? '';
  const initialSlug = value('slug', group.slug) ?? '';
  const isNew = !group.id;

  const [isCustomSlug, setIsCustomSlug] = useState(
    Boolean(initialSlug && initialSlug !== slugify(initialName))
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<GroupFormInput, unknown, GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    mode: 'onTouched',
    defaultValues: {
      id: group.id,
      name: initialName,
      slug: initialSlug,
      eyebrow: value('eyebrow', group.eyebrow) ?? '',
      description: value('description', group.description) ?? '',
      position: Number(value('position', String(group.position ?? 0))) || 0,
      featured: draftChecked(saved, 'featured', group.featured),
    },
  });

  const slugValue = watch('slug') ?? '';
  const nameProps = register('name');

  const onSubmit = async () => {
    if (!formRef.current) return;
    setServerError(null);
    const formData = new FormData(formRef.current);
    formData.set('slug', slugValue);

    startTransition(async () => {
      try {
        const result = await saveGroup({}, formData);
        if (result?.error) {
          setServerError(result.error);
          toast.error(result.error);
        } else {
          toast.success(isNew ? 'Grupo criado com sucesso!' : 'Alterações salvas com sucesso!');
        }
      } catch (err: unknown) {
        if (
          err &&
          typeof err === 'object' &&
          'digest' in err &&
          typeof (err as { digest: string }).digest === 'string' &&
          (err as { digest: string }).digest.startsWith('NEXT_REDIRECT')
        ) {
          toast.success(isNew ? 'Agrupamento criado com sucesso!' : 'Agrupamento atualizado com sucesso!');
          throw err;
        }
        const msg = err instanceof Error ? err.message : 'Ocorreu um erro ao salvar o grupo.';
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
      className="pb-32"
    >
      {group.id && <input type="hidden" name="id" value={group.id} />}

      <div className="grid grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-[minmax(0,1.8fr)_minmax(330px,1fr)]">
        {/* Coluna Principal: Identificação e Capa */}
        <div className="flex flex-col gap-6 lg:gap-8 min-w-0">
          <Card
            title="Identificação Principal"
            hint="Informe a denominação oficial, endereço amigável permanente na URL e descrição contextual deste grupo ou fundo arquivístico."
            icon={<HiOutlineIdentification className="size-4 text-action" />}
            badge={
              <span className="text-xs font-mono text-ink-muted">
                {(watch('name') ?? '').length}/255
              </span>
            }
          >
            <Field
              label="Nome"
              required
              placeholder="Informe o nome do grupo ou fundo documental"
              {...nameProps}
              onChange={(e) => {
                nameProps.onChange(e);
                const val = e.target.value;
                if (!isCustomSlug) {
                  setValue('slug', slugify(val), { shouldValidate: true });
                }
              }}
              error={errors.name?.message}
              help="Informe a denominação oficial deste grupo ou fundo no primeiro nível da estrutura do acervo."
            />
            <SlugField
              prefix="/g/"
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
              manualPlaceholder="Informe o identificador exclusivo do grupo na URL"
              help="Informe o identificador único na URL usado na navegação das coleções deste grupo."
            />
            <Field
              label="Rótulo curto"
              {...register('eyebrow')}
              error={errors.eyebrow?.message}
              placeholder="Informe o rótulo institucional curto (ex: CONGRESSO NACIONAL)"
              help="Informe a categoria arquivística exibida no cabeçalho e nos cartões do grupo."
            />
            <TextArea
              label="Descrição"
              placeholder="Informe a descrição detalhada do grupo"
              rows={5}
              badge={
                <span className="text-xs font-mono text-ink-muted">
                  {(watch('description') ?? '').length}/5000
                </span>
              }
              {...register('description')}
              error={errors.description?.message}
              help="Informe a descrição explicativa que contextualiza este conjunto documental de primeiro nível."
            />
          </Card>

          <Card
            title="Capa Institucional"
            hint="Defina a imagem de apresentação e destaque do grupo na listagem geral e na vitrine do acervo."
            icon={<HiOutlinePhoto className="size-4 text-action" />}
            badge={
              group.coverUrl ? (
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-action/10 px-2.5 py-0.5 text-[11px] font-semibold text-action border border-action/20">
                  Capa configurada
                </span>
              ) : undefined
            }
          >
            <CoverField
              name="capa"
              currentUrl={group.coverUrl ?? null}
              initialFile={saved?.files.capa}
              accept={accept}
              maxBytes={maxBytes}
            />
          </Card>

          {group.id && (groupCollections.length > 0 || groupItems.length === 0) && (
            <CollectionItemsReorder
              collectionId={group.id}
              dndId={`group-collections-reorder-${group.id}`}
              initialItems={groupCollections}
              onSaveOrder={(orderedIds) => reorderGroupCollections(group.id!, orderedIds)}
              title="Reordenar Coleções do Agrupamento"
              hint="Arraste as coleções ou use as setas para definir a ordem de exibição neste agrupamento no portal. Coleções em rascunho não aparecem nesta lista."
              emptyTitle="Nenhuma coleção ou item disponível para reordenação."
              emptyDescription="Apenas coleções e itens que não estão em rascunho aparecem aqui para ordenação no agrupamento."
              singularLabel="coleção"
              pluralLabel="coleções"
              hiddenInputName="orderedCollectionIds"
              editHrefBase="/admin/colecoes"
              successMessage="Ordem das coleções do agrupamento salva com sucesso!"
            />
          )}

          {group.id && groupItems.length > 0 && (
            <CollectionItemsReorder
              collectionId={group.id}
              dndId={`group-items-reorder-${group.id}`}
              initialItems={groupItems}
              onSaveOrder={(orderedIds) => reorderGroupItems(group.id!, orderedIds)}
              title="Reordenar Itens do Acervo no Agrupamento"
              hint="Arraste os itens vinculados diretamente a este agrupamento ou use as setas para definir a ordem no portal. Itens em rascunho não aparecem nesta lista."
              emptyTitle="Nenhum item direto disponível para reordenação."
              emptyDescription="Apenas itens que não estão em rascunho aparecem aqui para ordenação no agrupamento."
              singularLabel="item"
              pluralLabel="itens"
              hiddenInputName="orderedItemIds"
              editHrefBase="/admin/itens"
              successMessage="Ordem dos itens do agrupamento salva com sucesso!"
            />
          )}
        </div>

        {/* Coluna Lateral: Organização & Exibição */}
        <div className="flex flex-col gap-6 lg:gap-8 min-w-0">
          <Card
            title="Organização & Exibição"
            hint="Defina a ordem numérica e a visibilidade de destaque deste fundo na vitrine do acervo."
            icon={<HiOutlineFolder className="size-4 text-action" />}
          >
            <Field
              label="Ordem"
              type="number"
              placeholder="Informe a ordem numérica de exibição"
              {...register('position')}
              error={errors.position?.message}
              help="Informe a ordem numérica de apresentação deste grupo na listagem geral do acervo (valores menores aparecem antes)."
            />
            <Checkbox
              label="Exibir em destaque"
              name="featured"
              defaultChecked={draftChecked(saved, 'featured', group.featured)}
              help="Marque esta opção para evidenciar o grupo na página inicial do centro de memória."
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
              href="/admin/grupos"
              className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover transition-colors"
            >
              Cancelar
            </Link>
            <SubmitButton
              loading={isPending || isSubmitting}
              loadingTitle={group.id ? 'Atualizando agrupamento...' : 'Criando agrupamento...'}
              loadingSubtitle="Salvando informações e capa do agrupamento"
            >
              {group.id ? 'Salvar alterações' : 'Criar grupo'}
            </SubmitButton>
          </div>
        </div>
      </div>
    </form>
  );
}

export function GroupForm({
  group,
  groupCollections = [],
  groupItems = [],
  accept,
  maxBytes,
}: {
  group: GroupFormData;
  groupCollections?: CollectionReorderItem[];
  groupItems?: CollectionReorderItem[];
  accept: string;
  maxBytes: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const draft = useFormDraft({
    key: `grupo:${group.id ?? 'novo'}`,
    formRef,
    fileFields: ['capa'],
    actionState: { error: serverError ?? undefined },
  });

  const saved = draft.restored;
  const value = (name: string, fallback: string | null | undefined) =>
    draftValue(saved, name, fallback);

  return (
    <div className="mt-8">
      <div className="mb-6">
        <DraftBanner
          savedAt={draft.offered?.savedAt ?? null}
          onRestore={() => {
            draft.restore();
            toast.info('Rascunho recuperado com sucesso!');
          }}
          onDiscard={draft.discard}
        />
      </div>

      <Fragment key={draft.version}>
        <GroupFormFields
          formRef={formRef}
          value={value}
          group={group}
          groupCollections={groupCollections}
          groupItems={groupItems}
          accept={accept}
          maxBytes={maxBytes}
          saved={saved}
          serverError={serverError}
          setServerError={setServerError}
          isPending={isPending}
          startTransition={startTransition}
        />
      </Fragment>
    </div>
  );
}
