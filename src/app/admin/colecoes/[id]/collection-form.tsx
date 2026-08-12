'use client';

import Link from 'next/link';
import { Fragment, useActionState, useRef } from 'react';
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
  const [state, action] = useActionState<FormState, FormData>(saveCollection, {});
  const formRef = useRef<HTMLFormElement>(null);

  const draft = useFormDraft({
    key: `colecao:${collection.id ?? 'nova'}`,
    formRef,
    fileFields: ['capa'],
    actionState: state,
  });

  // Depois de restaurar, os campos vêm do rascunho; antes, do banco.
  const saved = draft.restored;
  const value = (name: string, fallback: string | null | undefined) =>
    draftValue(saved, name, fallback);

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
        action={action}
        className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      >
        {collection.id && <input type="hidden" name="id" value={collection.id} />}

        {/*
          A `key` remonta os campos quando o curador restaura um rascunho.
          `CoverField` e `PersonPicker` guardam estado próprio — sem remontar,
          continuariam mostrando o que estava na tela antes da restauração.
          O `<form>` fica de fora para não perder o `ref` nem os ouvintes de
          digitação do rascunho automático.
        */}
        <Fragment key={draft.version}>
          <div className="flex flex-col gap-6">
            <Fieldset legend="Identificação">
              <Field
                label="Título"
                name="title"
                defaultValue={value('title', collection.title)}
                required
              />
              <Field
                label="Endereço (slug)"
                name="slug"
                defaultValue={value('slug', collection.slug)}
                placeholder="gerado a partir do título"
              />
              <Field
                label="Rótulo curto"
                name="eyebrow"
                defaultValue={value('eyebrow', collection.eyebrow)}
                placeholder="ex.: FUNDO, SÉRIE, COLEÇÃO HISTÓRICA"
                help="Aparece acima do título nos cartões. Use o vocabulário da instituição."
              />
              <TextArea
                label="Descrição"
                name="description"
                defaultValue={value('description', collection.description)}
                rows={6}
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
              description="A quem este conjunto se refere. Uma coleção de correspondência costuma ter duas."
            >
              <PersonPicker
                people={people}
                selected={draftValues(saved, 'personIds', collection.personIds ?? [])}
              />
            </Fieldset>
          </div>

          <div className="flex flex-col gap-6">
            <Fieldset legend="Organização">
              <Select
                label="Tipo"
                name="kind"
                defaultValue={value('kind', collection.kind ?? 'PADRAO')}
                options={[
                  { value: 'PADRAO', label: 'Coleção comum' },
                  { value: 'PERSONALIDADE', label: 'Acervo de personalidade' },
                ]}
                help="O acervo de personalidade fica fora das listagens gerais: o visitante chega a ele pelo verbete da pessoa, não por uma vitrine de nomes próprios."
              />
              <Select
                label="Situação"
                name="status"
                defaultValue={value('status', collection.status ?? 'RASCUNHO')}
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
                defaultValue={value('groupId', collection.groupId ?? '')}
                options={[
                  { value: '', label: 'Sem grupo' },
                  ...groups.map((group) => ({ value: group.id, label: group.name })),
                ]}
              />
              <Field
                label="Data de referência"
                name="referenceDate"
                type="date"
                defaultValue={value('referenceDate', collection.referenceDate ?? '')}
                help="Usada nas visões cronológicas."
              />
              <Field
                label="Ordem"
                name="position"
                type="number"
                defaultValue={value('position', String(collection.position ?? 0))}
                help="Menor aparece primeiro dentro do grupo."
              />
              <Checkbox
                label="Exibir em destaque"
                name="featured"
                defaultChecked={draftChecked(saved, 'featured', collection.featured)}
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
        </Fragment>
      </form>
    </>
  );
}
