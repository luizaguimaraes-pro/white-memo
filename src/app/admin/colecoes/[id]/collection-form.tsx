'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { saveCollection, type FormState } from '@/app/admin/actions';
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
}

export function CollectionForm({
  collection,
  groups,
  canPublish,
  accept,
  maxBytes,
}: {
  collection: CollectionFormData;
  groups: Array<{ id: string; name: string }>;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveCollection, {});

  return (
    <form action={action} className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      {collection.id && <input type="hidden" name="id" value={collection.id} />}

      <div className="flex flex-col gap-6">
        <Fieldset legend="Identificação">
          <Field label="Título" name="title" defaultValue={collection.title} required />
          <Field
            label="Endereço (slug)"
            name="slug"
            defaultValue={collection.slug}
            placeholder="gerado a partir do título"
          />
          <Field
            label="Rótulo curto"
            name="eyebrow"
            defaultValue={collection.eyebrow}
            placeholder="ex.: FUNDO, SÉRIE, COLEÇÃO HISTÓRICA"
            help="Aparece acima do título nos cartões. Use o vocabulário da instituição."
          />
          <TextArea
            label="Descrição"
            name="description"
            defaultValue={collection.description}
            rows={6}
          />
        </Fieldset>

        <Fieldset legend="Capa">
          <CoverField
            name="capa"
            currentUrl={collection.coverUrl ?? null}
            accept={accept}
            maxBytes={maxBytes}
          />
        </Fieldset>
      </div>

      <div className="flex flex-col gap-6">
        <Fieldset legend="Organização">
          <Select
            label="Situação"
            name="status"
            defaultValue={collection.status ?? 'RASCUNHO'}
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
          />
          <Select
            label="Grupo"
            name="groupId"
            defaultValue={collection.groupId ?? ''}
            options={[
              { value: '', label: 'Sem grupo' },
              ...groups.map((group) => ({ value: group.id, label: group.name })),
            ]}
          />
          <Field
            label="Data de referência"
            name="referenceDate"
            type="date"
            defaultValue={collection.referenceDate ?? ''}
            help="Usada nas visões cronológicas."
          />
          <Field
            label="Ordem"
            name="position"
            type="number"
            defaultValue={String(collection.position ?? 0)}
            help="Menor aparece primeiro dentro do grupo."
          />
          <Checkbox
            label="Exibir em destaque"
            name="featured"
            defaultChecked={collection.featured}
            help="Entra na seção de destaques da home, se a configuração do cliente a incluir."
          />
        </Fieldset>

        <FormError message={state.error} />

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>{collection.id ? 'Salvar alterações' : 'Criar coleção'}</SubmitButton>
          <Link
            href="/admin/colecoes"
            className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover"
          >
            Cancelar
          </Link>
        </div>
      </div>
    </form>
  );
}
