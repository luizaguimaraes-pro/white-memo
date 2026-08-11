'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { saveItem, deleteItem, type FormState } from '@/app/admin/actions';
import { Field, TextArea, Select, SubmitButton, FormError, formatBytes } from '@/components/admin/ui';
import { FileDrop } from '@/components/admin/file-drop';
import { DateField, type DateFieldValue } from '@/components/admin/date-field';
import { CollectionPicker } from '@/components/admin/collection-picker';
import { StatePicker } from '@/components/admin/state-picker';
import { MEDIA_OPTIONS } from '@/lib/acervo';

export interface ExistingFile {
  id: string;
  url: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number | null;
}

export interface ItemFormData {
  id?: string;
  slug?: string;
  title?: string;
  description?: string | null;
  type?: string;
  status?: string;
  embedUrl?: string | null;
  date: DateFieldValue;
  collectionIds: string[];
  people?: string;
  event?: string | null;
  locationState?: string | null;
  locationCity?: string | null;
  rights?: string | null;
}

export function ItemForm({
  item,
  files,
  collections,
  canPublish,
  accept,
  maxBytes,
}: {
  item: ItemFormData;
  files: ExistingFile[];
  collections: Array<{ id: string; title: string; groupName: string | null }>;
  canPublish: boolean;
  accept: string;
  maxBytes: number;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveItem, {});
  const isNew = !item.id;

  return (
    <>
      <form action={action} className="pb-8">
        {item.id && <input type="hidden" name="id" value={item.id} />}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-8">
            {/*
              O arquivo vem primeiro: catalogar começa por ter a digitalização
              em mãos. Pedir dez campos de texto antes de deixar anexar o
              documento inverte a ordem real do trabalho.
            */}
            <Card
              title="Arquivos"
              hint={
                files.length > 1
                  ? 'Marque qual arquivo é a capa do item. Sem marcação, vale o primeiro da lista.'
                  : 'A primeira imagem enviada vira a capa do item.'
              }
            >
              {files.length > 0 && (
                <ul className="mb-4 flex flex-col gap-2">
                  {files.map((file, index) => (
                    <ExistingFileRow
                      key={file.id}
                      file={file}
                      isCover={index === 0}
                      showCoverChoice={files.length > 1}
                    />
                  ))}
                </ul>
              )}
              <FileDrop name="arquivos" accept={accept} maxBytes={maxBytes} />

              <Field
                label="Ou link de vídeo"
                name="embedUrl"
                defaultValue={item.embedUrl}
                placeholder="https://www.youtube.com/watch?v=…"
                help="YouTube ou Vimeo. Útil quando o audiovisual já está publicado fora e seria pesado demais hospedar aqui."
              />
            </Card>

            <Card title="Identificação">
              <Field label="Título" name="title" defaultValue={item.title} required />
              <Field
                label="Endereço (slug)"
                name="slug"
                defaultValue={item.slug}
                placeholder="gerado a partir do título"
                help="Compõe a URL pública do item. Em branco, é gerado do título. Alterar depois quebra links já divulgados."
              />
              <TextArea
                label="Descrição"
                name="description"
                defaultValue={item.description}
                rows={6}
                help="Texto único do item: aparece nos cartões, nos resultados de busca e na página."
              />
            </Card>

            <Card
              title="Contexto"
              hint="Quem, onde e em que ocasião. É o que permite navegar o acervo por pessoa, lugar ou evento."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <StatePicker selected={item.locationState ?? null} />
                <Field
                  label="Cidade"
                  name="locationCity"
                  defaultValue={item.locationCity}
                  placeholder="opcional"
                  help="Muitos documentos só permitem afirmar o estado."
                />
              </div>

              <Field
                label="Pessoas relacionadas"
                name="people"
                defaultValue={item.people}
                placeholder="Maria Andrade, Joaquim Ferreira"
                help="Separe por vírgula. Cada nome vira uma entidade reutilizável do acervo."
              />

              <Field
                label="Evento relacionado"
                name="event"
                defaultValue={item.event}
                placeholder="XV Assembleia Geral"
              />
            </Card>

          </div>

          <div className="flex flex-col gap-8">
            <Card title="Publicação">
              <Select
                label="Situação"
                name="status"
                defaultValue={item.status ?? 'RASCUNHO'}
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
                help={
                  canPublish
                    ? 'Só itens publicados aparecem no acervo público.'
                    : 'Seu papel permite catalogar e enviar para revisão. A publicação é da curadoria.'
                }
              />
              <Select
                label="Tipo de mídia"
                name="type"
                defaultValue={item.type ?? 'DOCUMENTO'}
                options={MEDIA_OPTIONS}
                help="Ao enviar um arquivo, o tipo passa a ser o dele — evita um PDF catalogado como imagem."
              />
            </Card>

            <Card title="Coleções">
              <CollectionPicker collections={collections} selected={item.collectionIds} />
            </Card>

            <Card title="Datação">
              <DateField value={item.date} />
            </Card>

            <Card title="Direitos">
              <TextArea
                label="Direitos autorais"
                name="rights"
                defaultValue={item.rights}
                rows={3}
                help="Titularidade, licença, crédito ou condição de uso — tudo num campo só."
              />
            </Card>
          </div>
        </div>

        {/*
          Barra fixa: o formulário é longo e um botão só no fim obriga a rolar a
          página inteira para salvar uma correção feita no topo.
        */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line-subtle bg-raised/95 backdrop-blur-xl">
          <div className="container-memo flex flex-wrap items-center gap-4 py-3">
            <FormError message={state.error} />
            <div className="ml-auto flex items-center gap-3">
              <Link
                href="/admin/itens"
                className="rounded-pill border border-line px-5 py-2.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover"
              >
                Cancelar
              </Link>
              <SubmitButton>{isNew ? 'Criar item' : 'Salvar alterações'}</SubmitButton>
            </div>
          </div>
        </div>
      </form>

      {/* Irmão do formulário, não filho: <form> aninhado é HTML inválido e o
          navegador descarta o interno silenciosamente. */}
      {item.id && <DangerZone id={item.id} />}
    </>
  );
}

function Card({
  title,
  hint,
  collapsible,
  children,
}: {
  title: string;
  hint?: string;
  collapsible?: boolean;
  children: React.ReactNode;
}) {
  const body = (
    <div className="flex flex-col gap-4 px-6 pb-6">
      {hint && <p className="text-sm text-ink-muted">{hint}</p>}
      {children}
    </div>
  );

  if (collapsible) {
    return (
      <details className="overflow-hidden rounded-card border border-line-subtle bg-raised">
        <summary className="cursor-pointer list-none px-6 py-4 text-sm font-bold tracking-wide text-ink-2 uppercase marker:content-none">
          {title} <span className="ml-1 font-normal text-ink-muted">(abrir)</span>
        </summary>
        {body}
      </details>
    );
  }

  return (
    <section className="overflow-hidden rounded-card border border-line-subtle bg-raised">
      <h2 className="px-6 py-4 text-sm font-bold tracking-wide text-ink-2 uppercase">{title}</h2>
      {body}
    </section>
  );
}

function ExistingFileRow({
  file,
  isCover,
  showCoverChoice,
}: {
  file: ExistingFile;
  isCover: boolean;
  showCoverChoice: boolean;
}) {
  const isImage = file.mimeType.startsWith('image/');

  return (
    <li className="flex items-center gap-3 rounded-sm border border-line-subtle bg-page px-3 py-2">
      {isImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={file.url} alt="" className="size-10 shrink-0 rounded-sm object-cover" />
      ) : (
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-sm bg-sunken text-[10px] font-bold text-ink-muted"
        >
          {(file.fileName.split('.').pop() ?? '?').slice(0, 4).toUpperCase()}
        </span>
      )}

      <a
        href={file.url}
        target="_blank"
        rel="noreferrer"
        className="min-w-0 flex-1 truncate text-sm hover:text-link"
      >
        {file.fileName}
      </a>

      {file.sizeBytes !== null && (
        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
          {formatBytes(file.sizeBytes)}
        </span>
      )}

      {showCoverChoice && (
        <label className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-ink-2">
          <input
            type="radio"
            name="capaArquivo"
            value={file.id}
            defaultChecked={isCover}
            className="size-3.5 accent-[var(--t-action-primary-bg)]"
          />
          Capa
        </label>
      )}

      <label className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-danger-ink">
        <input
          type="checkbox"
          name="removerArquivo"
          value={file.id}
          className="size-3.5 accent-[var(--t-status-danger-fg)]"
        />
        Remover
      </label>
    </li>
  );
}

function DangerZone({ id }: { id: string }) {
  return (
    <div className="mt-8 mb-28">
      <form
        action={deleteItem}
        className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-danger-ink/20 bg-danger px-6 py-4"
      >
        <input type="hidden" name="id" value={id} />
        <div>
          <p className="text-sm font-semibold text-danger-ink">Excluir este item</p>
          <p className="text-xs text-danger-ink/80">
            Remove também os arquivos enviados. O histórico guarda o estado anterior.
          </p>
        </div>
        <button
          type="submit"
          className="rounded-pill border border-danger-ink/30 px-4 py-2 text-sm font-semibold text-danger-ink hover:bg-danger-ink/10"
        >
          Excluir
        </button>
      </form>
    </div>
  );
}
