'use client';

import { Fragment, useState, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { saveGroup } from '@/app/admin/actions';
import { groupFormSchema, type GroupFormValues, type GroupFormInput } from '@/lib/schemas/group';
import { slugify } from '@/lib/utils/strings';
import {
  Field,
  TextArea,
  Checkbox,
  Fieldset,
  SubmitButton,
  FormError,
  SlugField,
} from '@/components/admin/ui';
import { CoverField } from '@/components/admin/cover-field';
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
    >
      {group.id && <input type="hidden" name="id" value={group.id} />}

      <Fieldset legend="Grupo">
        <Field
          label="Nome"
          required
          placeholder="Nome do grupo ou fundo documental"
          {...nameProps}
          onChange={(e) => {
            nameProps.onChange(e);
            const val = e.target.value;
            if (!isCustomSlug) {
              setValue('slug', slugify(val), { shouldValidate: true });
            }
          }}
          error={errors.name?.message}
        />
        <SlugField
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
          placeholder="Gerado automaticamente a partir do nome"
          manualPlaceholder="ex.: fundo-institucional"
          help="Identificador na URL usado na navegação do acervo."
        />
        <Field
          label="Rótulo curto"
          {...register('eyebrow')}
          error={errors.eyebrow?.message}
          placeholder="ex.: FUNDO, SEÇÃO, NÚCLEO, DIRETORIA"
        />
        <TextArea
          label="Descrição"
          placeholder="Descrição do escopo, finalidade e conteúdo deste grupo..."
          rows={4}
          {...register('description')}
          error={errors.description?.message}
        />
        <Field
          label="Ordem"
          type="number"
          {...register('position')}
          error={errors.position?.message}
          help="Ordem de exibição (valores menores aparecem primeiro)."
        />
        <Checkbox
          label="Exibir em destaque"
          name="featured"
          defaultChecked={draftChecked(saved, 'featured', group.featured)}
        />
      </Fieldset>

      <div className="mt-6">
        <Fieldset legend="Capa">
          <CoverField
            name="capa"
            currentUrl={group.coverUrl ?? null}
            initialFile={saved?.files.capa}
            accept={accept}
            maxBytes={maxBytes}
          />
        </Fieldset>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <FormError message={serverError ?? undefined} />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton disabled={isSubmitting || isPending}>
            {group.id ? 'Salvar alterações' : 'Criar grupo'}
          </SubmitButton>
          <Link
            href="/admin/grupos"
            className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover"
          >
            Cancelar
          </Link>
        </div>
      </div>
    </form>
  );
}

export function GroupForm({
  group,
  accept,
  maxBytes,
}: {
  group: GroupFormData;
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
    <div className="mt-8 max-w-2xl">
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
