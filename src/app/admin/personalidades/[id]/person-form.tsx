'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { savePerson, type FormState } from '@/app/admin/actions';
import {
  Field,
  TextArea,
  Select,
  Checkbox,
  Fieldset,
  SubmitButton,
  FormError,
} from '@/components/admin/ui';
import { CoverField } from '@/components/admin/cover-field';
import { FileDrop } from '@/components/admin/file-drop';
import Image from 'next/image';

export interface PersonFormData {
  id?: string;
  slug?: string;
  name?: string;
  biography?: string | null;
  role?: string | null;
  birthDate?: string | null;
  deathDate?: string | null;
  featured?: boolean;
  status?: string;
  coverUrl?: string | null;
  albumImages?: { id: string; url: string; caption: string | null }[];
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
  const [state, action] = useActionState<FormState, FormData>(savePerson, {});

  return (
    <form action={action} className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {person.id && <input type="hidden" name="id" value={person.id} />}

      <div className="flex flex-col gap-6">
        <Fieldset legend="Identificação">
          <Field label="Nome completo" name="name" defaultValue={person.name} required />
          <Field
            label="Endereço (slug)"
            name="slug"
            defaultValue={person.slug}
            placeholder="gerado a partir do nome"
          />
          <Field
            label="Cargo / Título principal"
            name="role"
            defaultValue={person.role}
            placeholder="ex.: Governador, Escritor"
            help="Aparece abaixo do nome nas listagens."
          />
          <TextArea
            label="Biografia"
            name="biography"
            defaultValue={person.biography}
            rows={8}
          />
        </Fieldset>

        <Fieldset legend="Foto (Retrato)">
          <CoverField
            name="capa"
            currentUrl={person.coverUrl ?? null}
            accept={accept}
            maxBytes={maxBytes}
          />
        </Fieldset>
        
        <Fieldset legend="Álbum Pessoal (Fotos)">
          <div className="flex flex-col gap-4">
            <p className="text-sm text-ink-2">
              Selecione os arquivos para o álbum fotográfico dessa personalidade.
            </p>
            <FileDrop name="albumFiles" accept={accept} maxBytes={maxBytes} />
            
            {person.albumImages && person.albumImages.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {person.albumImages.map((img) => (
                  <div key={img.id} className="relative aspect-square overflow-hidden rounded-md border border-line-subtle bg-raised">
                    <Image src={img.url} alt="Foto do álbum" fill className="object-cover" />
                    <input type="hidden" name="existingAlbumImageIds" value={img.id} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </Fieldset>
      </div>

      <div className="flex flex-col gap-6">
        <Fieldset legend="Organização">
          <Select
            label="Situação"
            name="status"
            defaultValue={person.status ?? 'RASCUNHO'}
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
          />
          <Field
            label="Data de nascimento"
            name="birthDate"
            type="date"
            defaultValue={person.birthDate ?? ''}
          />
          <Field
            label="Data de falecimento"
            name="deathDate"
            type="date"
            defaultValue={person.deathDate ?? ''}
          />
          <Checkbox
            label="Exibir em destaque"
            name="featured"
            defaultChecked={person.featured}
            help="Aparecer na vitrine de personalidades do acervo."
          />
        </Fieldset>

        <FormError message={state.error} />

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>{person.id ? 'Salvar alterações' : 'Criar personalidade'}</SubmitButton>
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
