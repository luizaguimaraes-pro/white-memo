'use client';

import { useEffect, useRef } from 'react';

/**
 * Baixa e DECODIFICA antecipadamente as imagens dos spreads vizinhos.
 *
 * Sem isso, ao virar a página o navegador só então baixava/decodificava a imagem
 * (flash branco na folha 3D). Manter a referência ao HTMLImageElement segura o bitmap
 * decodificado no cache do navegador enquanto a página estiver na vizinhança.
 */
export function useImagePreloader(srcs: readonly string[]): void {
  const poolRef = useRef(new Map<string, HTMLImageElement>());
  const key = srcs.join('\n');

  useEffect(() => {
    if (typeof Image === 'undefined') return;
    const pool = poolRef.current;
    const wanted = new Set(key ? key.split('\n') : []);

    for (const src of pool.keys()) {
      if (!wanted.has(src)) pool.delete(src);
    }
    for (const src of wanted) {
      if (pool.has(src)) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      if (typeof img.decode === 'function') img.decode().catch(() => undefined);
      pool.set(src, img);
    }
  }, [key]);

  useEffect(() => {
    const pool = poolRef.current;
    return () => pool.clear();
  }, []);
}
