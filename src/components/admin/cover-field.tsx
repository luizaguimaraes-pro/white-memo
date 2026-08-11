'use client';

import { useEffect, useMemo, useState } from 'react';

/**
 * Capa de grupo ou coleção.
 *
 * Uma imagem só, substituível. Quando não há capa definida, o acervo público
 * usa a arte gerada na marca do cliente — então este campo é sempre opcional:
 * uma coleção sem imagem escolhida continua apresentável.
 */
export function CoverField({
  name,
  currentUrl,
  accept,
  maxBytes,
}: {
  name: string;
  currentUrl: string | null;
  accept: string;
  maxBytes: number;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [remove, setRemove] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // A capa atual só desaparece da tela quando o curador pede para removê-la ou
  // escolhe outra — trocar a imagem não pode parecer que apagou a anterior sem
  // aviso.
  const showing = preview ?? (remove ? null : currentUrl);

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-semibold text-ink-2">Capa</span>

      <div className="flex items-start gap-4">
        <div className="grid aspect-[4/3] w-32 shrink-0 place-items-center overflow-hidden rounded-sm border border-line-subtle bg-sunken">
          {showing ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={showing} alt="" className="size-full object-cover" />
          ) : (
            <span className="px-2 text-center text-[11px] leading-tight text-ink-muted">
              Sem capa — o sistema gera uma na marca do cliente
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input
            type="file"
            name={name}
            accept={accept}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setRemove(false);
            }}
            className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-pill file:border-0 file:bg-action file:px-4 file:py-2 file:text-sm file:font-semibold file:text-on-action hover:file:bg-action-hover"
          />

          <p className="text-xs text-ink-muted">
            Imagem até {Math.round(maxBytes / 1024 / 1024)} MB. Enviar uma nova substitui a atual.
          </p>

          {currentUrl && !file && (
            <label className="flex items-center gap-2 text-xs font-semibold text-danger-ink">
              <input
                type="checkbox"
                name="removerCapa"
                value="1"
                checked={remove}
                onChange={(event) => setRemove(event.target.checked)}
                className="size-3.5 accent-[var(--t-status-danger-fg)]"
              />
              Remover a capa atual
            </label>
          )}
        </div>
      </div>
    </div>
  );
}
