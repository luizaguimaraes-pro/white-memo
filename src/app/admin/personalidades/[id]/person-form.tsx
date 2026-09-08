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
      className="pb-24"
    >
      {person.id && <input type="hidden" name="id" value={person.id} />}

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
            <Field
              label="Cargo ou função de destaque"
              placeholder="Informe o cargo ou função de destaque (ex: PRESIDENTE)"
              {...register('role')}
              error={errors.role?.message}
              help="Informe o cargo, função pública ou papel histórico desempenhado com destaque na instituição."
            />
            <TextArea
              label="Biografia"
              placeholder="Informe a biografia detalhada da personalidade"
              rows={8}
              {...register('biography')}
              error={errors.biography?.message}
              help="Informe a narrativa biográfica completa com os fatos históricos e contribuições da personalidade."
            />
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
              captionPlaceholder="Informe a legenda explicativa"
            />

            <FileDrop
              name="albumFiles"
              accept={accept}
              maxBytes={maxBytes}
              captionName="albumLegendasNovas"
              initialFiles={draftMediaList(saved, 'albumFiles')}
            />
          </Card>
        </div>

        {/* Coluna Lateral: Organização & Publicação */}
        <div className="flex flex-col gap-8">
          <Card
            title="Organização & Publicação"
            hint="Defina a situação de visibilidade, marcos cronológicos de nascimento e falecimento, e o destaque deste perfil."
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
              error={errors.birthDate?.message}
              help="Informe a data em que a personalidade nasceu para fins de catalogação e linha do tempo."
            />
            <Field
              label="Data de falecimento"
              type="date"
              placeholder="Informe a data de falecimento"
              {...register('deathDate')}
              error={errors.deathDate?.message}
              help="Informe a data de falecimento da personalidade. Deixe este campo em branco para personalidades vivas."
            />
            <Checkbox
              label="Exibir em destaque"
              name="featured"
              defaultChecked={draftChecked(saved, 'featured', person.featured)}
              help="Marque esta opção para destacar a personalidade na galeria principal e na página inicial."
            />
            <Checkbox
              label="Aparecer Coleções Vinculadas?"
              name="showCollections"
              defaultChecked={draftChecked(saved, 'showCollections', person.showCollections ?? true)}
              help="Marque esta opção para exibir as coleções e registros vinculados a esta personalidade em seu perfil público."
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
            <SubmitButton loading={isSubmitting || isPending}>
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
