'use client';

import { useState, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { savePerson } from '@/app/admin/actions';
import { personFormSchema, type PersonFormValues } from '@/lib/schemas/person';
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
  const [isCustomSlug, setIsCustomSlug] = useState(
    Boolean(person.slug && person.slug !== slugify(person.name ?? ''))
  );
  const isNew = !person.id;

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PersonFormValues>({
    resolver: zodResolver(personFormSchema),
    mode: 'onTouched',
    defaultValues: {
      id: person.id,
      name: person.name ?? '',
      slug: person.slug ?? '',
      role: person.role ?? '',
      biography: person.biography ?? '',
      status: (person.status as PersonFormValues['status']) ?? 'RASCUNHO',
      birthDate: person.birthDate ?? '',
      deathDate: person.deathDate ?? '',
      featured: person.featured ?? false,
      showCollections: person.showCollections ?? true,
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
          />
        </Fieldset>
      </div>

      <div className="flex flex-col gap-6">
        <Fieldset legend="Foto (Retrato)">
          <CoverField
            name="capa"
            currentUrl={person.coverUrl ?? null}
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
                  { value: 'RASCUNHO', label: 'Incompletos' },
                  { value: 'EM_REVISAO', label: 'Em revisão' },
                  ...(canPublish
                    ? [
                        { value: 'APROVADO', label: 'Aprovado' },
                        { value: 'PUBLICADO', label: 'Publicado' },
                        { value: 'ARQUIVADO', label: 'Arquivado' },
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
            defaultChecked={person.featured}
            help="Aparecer na vitrine de personalidades do acervo."
          />
          <Checkbox
            label="Aparecer Coleções Vinculadas?"
            name="showCollections"
            defaultChecked={person.showCollections ?? true}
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
