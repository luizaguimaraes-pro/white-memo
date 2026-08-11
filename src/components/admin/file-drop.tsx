'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatBytes } from '@/components/admin/ui';

/**
 * Seleção de arquivos com arrastar-e-soltar.
 *
 * O `<input type="file">` não permite remover um arquivo específico da seleção,
 * o que obriga o curador a recomeçar quando erra um item no meio de um lote de
 * trinta digitalizações. Por isso mantemos a lista em estado e reescrevemos o
 * `FileList` do input via DataTransfer a cada mudança — o formulário continua
 * sendo um formulário comum, sem upload por XHR paralelo.
 */
export function FileDrop({
  name,
  accept,
  maxBytes,
}: {
  name: string;
  accept: string;
  maxBytes: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  function sync(next: File[]) {
    const transfer = new DataTransfer();
    next.forEach((file) => transfer.items.add(file));
    if (inputRef.current) inputRef.current.files = transfer.files;
    setFiles(next);
  }

  function add(incoming: FileList | null) {
    if (!incoming?.length) return;
    const existing = new Set(files.map((f) => `${f.name}:${f.size}`));
    const merged = [...files];
    for (const file of Array.from(incoming)) {
      if (!existing.has(`${file.name}:${file.size}`)) merged.push(file);
    }
    sync(merged);
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          add(event.dataTransfer.files);
        }}
        className={`rounded-card border-2 border-dashed p-8 text-center transition-colors ${
          dragging ? 'border-focus bg-brand-soft' : 'border-line bg-page'
        }`}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="mx-auto size-8 text-ink-muted"
        >
          <path d="M12 16V4m0 0L8 8m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
        </svg>

        <p className="mt-3 text-sm font-semibold text-ink">
          Arraste os arquivos ou{' '}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="text-link underline underline-offset-4"
          >
            escolha do computador
          </button>
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Imagens, PDF, vídeo e áudio · até {Math.round(maxBytes / 1024 / 1024)} MB por arquivo
        </p>

        <input
          ref={inputRef}
          name={name}
          type="file"
          multiple
          accept={accept}
          onChange={(event) => add(event.target.files)}
          className="sr-only"
        />
      </div>

      {files.length > 0 && (
        <ul className="flex flex-col gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex items-center gap-3 rounded-sm border border-line-subtle bg-raised px-3 py-2"
            >
              <Preview file={file} />
              <span className="min-w-0 flex-1 truncate text-sm">{file.name}</span>
              <span className="shrink-0 text-xs text-ink-muted tabular-nums">
                {formatBytes(file.size)}
              </span>
              <button
                type="button"
                onClick={() => sync(files.filter((_, i) => i !== index))}
                className="shrink-0 rounded-sm px-2 py-1 text-xs font-semibold text-danger-ink hover:bg-danger"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Preview({ file }: { file: File }) {
  const isImage = file.type.startsWith('image/');

  // O object URL é criado uma vez por arquivo e revogado ao desmontar. Sem o
  // revoke, um lote grande de digitalizações mantém todas as imagens presas na
  // memória da aba até o recarregamento.
  const url = useMemo(() => (isImage ? URL.createObjectURL(file) : null), [file, isImage]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className="size-10 shrink-0 rounded-sm object-cover" />;
  }

  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-sm bg-sunken text-[10px] font-bold text-ink-muted"
    >
      {(file.name.split('.').pop() ?? '?').slice(0, 4).toUpperCase()}
    </span>
  );
}
