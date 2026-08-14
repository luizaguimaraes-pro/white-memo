'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePrepError, PREPARABLE_ACCEPT, prepareImage } from '@/lib/admin/image-prep';
import { formatBytes } from '@/components/admin/ui';
import { Checkbox as RadixCheckbox } from '@/components/ui/checkbox';

/**
 * Capa de grupo, coleção ou personalidade.
 *
 * Uma imagem só, substituível. Quando não há capa definida, o acervo público
 * usa a arte gerada na marca do cliente — então este campo é sempre opcional:
 * uma coleção sem imagem escolhida continua apresentável.
 *
 * A imagem escolhida passa por `image-prep` antes de entrar no formulário:
 * HEIC de iPhone vira JPEG e digitalização acima do limite é reduzida. Sem
 * isso o curador só descobre o problema depois de esperar o envio inteiro,
 * e recebe de volta um "formato não aceito" que não explica o que fazer.
 */
export function CoverField({
  name,
  currentUrl,
  accept,
  maxBytes,
  initialFile = null,
}: {
  name: string;
  currentUrl: string | null;
  accept: string;
  maxBytes: number;
  /** Capa vinda de um rascunho restaurado. */
  initialFile?: File | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(initialFile);
  const [remove, setRemove] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // A capa restaurada de um rascunho precisa entrar no input: o estado do
  // React sozinho não faz o arquivo ser enviado com o formulário.
  useEffect(() => {
    if (initialFile) write(inputRef.current, initialFile);
  }, [initialFile]);

  async function choose(incoming: File | null | undefined) {
    setError(null);
    setNote(null);

    if (!incoming) return;

    if (!incoming.type.startsWith('image/') && !/\.(heic|heif)$/i.test(incoming.name)) {
      setError('A capa precisa ser uma imagem.');
      return;
    }

    setBusy(true);
    try {
      const prepared = await prepareImage(incoming, { maxBytes });
      write(inputRef.current, prepared.file);
      setFile(prepared.file);
      setNote(prepared.note);
      setRemove(false);
    } catch (failure) {
      // Uma capa recusada não pode ficar meio aplicada: o input volta vazio,
      // e a capa que já estava na coleção permanece como está.
      write(inputRef.current, null);
      setFile(null);
      setError(
        failure instanceof ImagePrepError
          ? failure.message
          : 'Não foi possível usar esta imagem.',
      );
    } finally {
      setBusy(false);
    }
  }

  // A capa atual só desaparece da tela quando o curador pede para removê-la ou
  // escolhe outra — trocar a imagem não pode parecer que apagou a anterior sem
  // aviso.
  const showing = preview ?? (remove ? null : currentUrl);

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-semibold text-ink-2">Capa</span>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void choose(event.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-card border-2 border-dashed p-4 transition-colors ${
          dragging ? 'border-focus bg-brand-soft' : 'border-line bg-page'
        }`}
      >
        <div className="relative grid aspect-[4/3] w-full sm:w-32 shrink-0 place-items-center overflow-hidden rounded-sm border border-line-subtle bg-sunken">
          {showing ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={showing} alt="" className="size-full object-cover" />
          ) : (
            <span className="px-2 text-center text-[11px] leading-tight text-ink-muted">
              Sem capa — o sistema gera uma na marca do cliente
            </span>
          )}

          {busy && (
            <span className="absolute inset-0 grid place-items-center bg-page/80 text-[11px] font-semibold text-ink-2">
              Preparando…
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm font-semibold text-ink">
            Arraste a imagem ou{' '}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-link underline underline-offset-4 hover:opacity-80"
            >
              escolha do computador
            </button>
          </p>

          <input
            ref={inputRef}
            type="file"
            name={name}
            // HEIC entra no seletor mesmo sem o servidor aceitá-lo: a conversão
            // acontece aqui, e o que sobe é sempre um JPEG.
            accept={`${accept},${PREPARABLE_ACCEPT}`}
            onChange={(event) => void choose(event.target.files?.[0])}
            className="sr-only"
          />

          {file ? (
            <div className="flex flex-col gap-1.5 rounded-sm border border-line-subtle bg-sunken/40 p-2.5">
              <span className="break-all text-xs font-medium text-ink-2" title={file.name}>
                {file.name}
              </span>
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <span className="tabular-nums font-mono text-[11px]">{formatBytes(file.size)}</span>
                <button
                  type="button"
                  onClick={() => {
                    write(inputRef.current, null);
                    setFile(null);
                    setNote(null);
                  }}
                  className="font-semibold text-danger-ink hover:underline"
                >
                  Descartar
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">
              JPEG, PNG, WebP ou HEIC · até {Math.round(maxBytes / 1024 / 1024)} MB. Enviar uma nova
              substitui a atual.
            </p>
          )}

          {note && <p className="text-xs font-medium text-ink-2">{note}</p>}
          {error && (
            <p role="alert" className="text-xs font-semibold text-danger-ink">
              {error}
            </p>
          )}

          {currentUrl && !file && (
            <label className="flex items-center gap-2 text-xs font-semibold text-danger-ink">
              <RadixCheckbox
                name="removerCapa"
                value="1"
                checked={remove}
                onCheckedChange={(checked) => setRemove(checked as boolean)}
                className="!text-danger-ink !border-danger-ink data-[state=checked]:!bg-danger-ink"
              />
              Remover a capa atual
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Escreve o arquivo no `<input type="file">`.
 *
 * O input é o que o formulário envia, e sua `FileList` não é atribuível
 * diretamente — só através de um `DataTransfer`. É o mesmo caminho que o
 * `FileDrop` usa, e é o que permite arrastar-e-soltar e conversão sem trocar
 * o envio comum de formulário por upload via XHR.
 */
function write(input: HTMLInputElement | null, file: File | null) {
  if (!input) return;
  const transfer = new DataTransfer();
  if (file) transfer.items.add(file);
  input.files = transfer.files;
}
