// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  useImageStageViewModel,
  resetImageStageCache,
  type ImageStageFile,
} from '../use-image-stage-view-model';

class MockImage {
  static instances: MockImage[] = [];
  decoding = 'auto';
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private _src = '';

  constructor() {
    MockImage.instances.push(this);
  }

  get src(): string {
    return this._src;
  }

  set src(value: string) {
    this._src = value;
  }

  decode(): Promise<void> {
    return Promise.resolve();
  }
}

describe('useImageStageViewModel (MVVM)', () => {
  const files: ImageStageFile[] = [
    {
      id: 'img-1',
      url: '/api/media/items/asset-1.jpg',
      thumbnailUrl: '/api/media/items/thumbs/asset-1.webp',
      mimeType: 'image/jpeg',
      fileName: 'asset-1.jpg',
    },
    {
      id: 'img-2',
      url: '/api/media/items/asset-2.jpg',
      thumbnailUrl: '/api/media/items/thumbs/asset-2.webp',
      mimeType: 'image/jpeg',
      fileName: 'asset-2.jpg',
    },
    {
      id: 'img-3',
      url: '/api/media/items/asset-3.jpg',
      thumbnailUrl: '/api/media/items/thumbs/asset-3.webp',
      mimeType: 'image/jpeg',
      fileName: 'asset-3.jpg',
    },
  ];

  beforeEach(() => {
    resetImageStageCache();
    MockImage.instances = [];
    vi.stubGlobal('Image', MockImage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('pré-carrega imagens adjacentes automaticamente e entrega troca instantânea (0ms) quando já decodificadas', () => {
    const { result, rerender } = renderHook(
      ({ index }) =>
        useImageStageViewModel({
          files,
          currentIndex: index,
          isActiveImage: true,
        }),
      { initialProps: { index: 0 } },
    );

    // Exibe preview progressivo da miniatura imediatamente enquanto a imagem 0 carrega
    expect(result.current.displaySrc).toBe('/api/media/items/webp/asset-1.webp');
    expect(result.current.previewSrc).toBe('/api/media/items/thumbs/asset-1.webp');
    expect(result.current.showProgressivePreview).toBe(true);

    // Deve ter pré-carregado os vizinhos (img-2 e img-3)
    const preloadedSrcs = MockImage.instances.map((i) => i.src);
    expect(preloadedSrcs).toContain('/api/media/items/webp/asset-2.webp');
    expect(preloadedSrcs).toContain('/api/media/items/webp/asset-3.webp');

    // Simula conclusão do pré-carregamento da imagem 2 em background
    const img2Preload = MockImage.instances.find((i) => i.src === '/api/media/items/webp/asset-2.webp');
    act(() => {
      img2Preload?.onload?.();
    });

    // Ao mudar para a imagem 2, já entra pronta (isMainLoaded = true, sem delay nem preview intermediário)
    rerender({ index: 1 });
    expect(result.current.displaySrc).toBe('/api/media/items/webp/asset-2.webp');
    expect(result.current.isMainLoaded).toBe(true);
    expect(result.current.showProgressivePreview).toBe(false);
  });

  it('memoriza fallback quando /webp/ falha para evitar duplo roundtrip em visitas futuras', () => {
    const { result, rerender } = renderHook(
      ({ index }) =>
        useImageStageViewModel({
          files,
          currentIndex: index,
          isActiveImage: true,
        }),
      { initialProps: { index: 0 } },
    );

    expect(result.current.displaySrc).toBe('/api/media/items/webp/asset-1.webp');

    // Simula erro 404 na versão WebP → cai para URL original
    act(() => {
      result.current.handleMainError();
    });
    expect(result.current.displaySrc).toBe('/api/media/items/asset-1.jpg');

    // Vai para outro slide e volta para o 0: já resolve direto para a URL original sem tentar /webp/ novamente
    rerender({ index: 1 });
    rerender({ index: 0 });
    expect(result.current.displaySrc).toBe('/api/media/items/asset-1.jpg');
  });
});
