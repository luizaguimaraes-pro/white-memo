'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { saveGroup, type FormState } from '@/app/admin/actions';
import {
  Field,
  TextArea,
  Checkbox,
  Fieldset,
  SubmitButton,
  FormError,
} from '@/components/admin/ui';
import { CoverField } from '@/components/admin/cover-field';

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

export function GroupForm({
  group,
  accept,
  maxBytes,
}: {
  group: GroupFormData;
  accept: string;
  maxBytes: number;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveGroup, {});

  return (
    <form action={action} className="mt-8 max-w-2xl">
      {group.id && <input type="hidden" name="id" value={group.id} />}

      <Fieldset legend="Grupo">
        <Field label="Nome" name="name" defaultValue={group.name} required />
        <Field
          label="Endereço (slug)"
          name="slug"
          defaultValue={group.slug}
          placeholder="gerado a partir do nome"
          help="Compõe a URL /g/slug, que é o destino usado na navegação do cliente."
        />
        <Field
          label="Rótulo curto"
          name="eyebrow"
          defaultValue={group.eyebrow}
          placeholder="ex.: FUNDO, INSTÂNCIA, GALERIA"
        />
        <TextArea label="Descrição" name="description" defaultValue={group.description} rows={4} />
        <Field
          label="Ordem"
          name="position"
          type="number"
          defaultValue={String(group.position ?? 0)}
          help="Menor aparece primeiro."
        />
        <Checkbox label="Exibir em destaque" name="featured" defaultChecked={group.featured} />
      </Fieldset>

      <div className="mt-6">
        <Fieldset legend="Capa">
          <CoverField
            name="capa"
            currentUrl={group.coverUrl ?? null}
            accept={accept}
            maxBytes={maxBytes}
          />
        </Fieldset>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        <FormError message={state.error} />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>{group.id ? 'Salvar alterações' : 'Criar grupo'}</SubmitButton>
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
