'use client';

import { Fragment, useState, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { savePerson } from '@/app/admin/actions';
import { personFormSchema, type PersonFormValues, type PersonFormInput } from '@/lib/schemas/person';
import { PublishStatus } from '@/generated/prisma';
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
import { FileDrop } from '@/components/admin/file-drop';
import { MediaList } from '@/components/admin/media-list';
import { DraftBanner } from '@/components/admin/draft-banner';
import {
  draftChecked,
  draftValue,
  draftMediaList,
  useFormDraft,
} from '@/lib/admin/use-form-draft';

export interface PersonFormData {
  id?: string;
  slug?: string;
  name?: string;
  biography?: string | null;
  role?: string | null;
  birthDate?: string | null;
  deathDate?: string | null;
  featured?: boolean;
  showCollections?: boolean;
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
      className="grid grid-cols-1 gap-8 lg:grid-cols-3"
    >
      {person.id && <input type="hidden" name="id" value={person.id} />}

      <div className="flex flex-col gap-6 lg:col-span-2">
        <Fieldset legend="Identificação">
          <Field
            label="Nome"
            required
            placeholder="Nome completo"
            {...nameProps}
            onChange={(e) => {
              nameProps.onChange(e);
              const val = e.target.value;
              if (!isCustomSlug) {
                setValue('slug', slugify(val), { shouldValidate: true });
              }
            }}
            error={errors.name?.message}
            help="Nome público da personalidade."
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
            manualPlaceholder="ex.: nome-da-personalidade"
            help="Identificador único na URL (ex.: 'nome-da-personalidade')."
          />
          <Field
            label="Cargo ou atuação principal"
            placeholder="ex.: Presidente, Diretor, Conselheiro, Pesquisador"
            {...register('role')}
            error={errors.role?.message}
            help="Cargo, função ou atuação de destaque na instituição."
          />
          <TextArea
            label="Biografia"
            placeholder="Trajetória, marcos históricos e realizações..."
            rows={8}
            {...register('biography')}
            error={errors.biography?.message}
            help="Biografia descritiva e trajetória da personalidade."
          />
        </Fieldset>

        <Fieldset legend="Álbum pessoal" description="Arraste para definir a ordem das imagens.">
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
            }))}
            orderName="ordemAlbum"
            captionPrefix="albumLegenda:"
            removeName="removerAlbum"
            captionPlaceholder="Legenda (opcional) — ex.: posse oficial, reunião de diretoria"
          />

          <FileDrop
            name="albumFiles"
            accept={accept}
            maxBytes={maxBytes}
            captionName="albumLegendasNovas"
            initialFiles={draftMediaList(saved, 'albumFiles')}
          />
        </Fieldset>
      </div>

      <div className="flex flex-col gap-6">
        <Fieldset legend="Foto (Retrato)">
          <CoverField
            name="capa"
            currentUrl={person.coverUrl ?? null}
            initialFile={saved?.files.capa}
            accept={accept}
            maxBytes={maxBytes}
          />
        </Fieldset>

        <Fieldset legend="Organização">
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
                  { value: PublishStatus.RASCUNHO, label: 'Incompletos' },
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
          <Field
            label="Data de nascimento"
            type="date"
            {...register('birthDate')}
            error={errors.birthDate?.message}
          />
          <Field
            label="Data de falecimento"
            type="date"
            {...register('deathDate')}
            error={errors.deathDate?.message}
          />
          <Checkbox
            label="Exibir em destaque"
            name="featured"
            defaultChecked={draftChecked(saved, 'featured', person.featured)}
            help="Aparecer na vitrine de personalidades do acervo."
          />
          <Checkbox
            label="Aparecer Coleções Vinculadas?"
            name="showCollections"
            defaultChecked={draftChecked(saved, 'showCollections', person.showCollections ?? true)}
            help="Exibir ou ocultar a seção de coleções no perfil público desta personalidade."
          />
        </Fieldset>

        <FormError message={serverError ?? undefined} />

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton disabled={isSubmitting || isPending}>
            {person.id ? 'Salvar alterações' : 'Criar personalidade'}
          </SubmitButton>
          <Link
            href="/admin/personalidades"
            className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover"
          >
            Cancelar
          </Link>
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
