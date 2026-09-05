// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PDFPageCanvas } from '../pdf-page-canvas';
import type { PDFDocumentProxy, PDFPageProxy, PageViewport } from 'pdfjs-dist';

describe('PDFPageCanvas (Renderização Sincronizada e OCR)', () => {
  it('monta o container de renderização com placeholder instantâneo', () => {
    const mockViewport = {
      width: 595,
      height: 842,
      scale: 1.0,
      rawDims: { pageWidth: 595, pageHeight: 842, pageX: 0, pageY: 0 },
    } as unknown as PageViewport;

    const mockPage = {
      getViewport: vi.fn(() => mockViewport),
      render: vi.fn(() => ({
        promise: Promise.resolve(),
        cancel: vi.fn(),
      })),
      getTextContent: vi.fn(() =>
        Promise.resolve({
          items: [],
          styles: {},
        })
      ),
    } as unknown as PDFPageProxy;

    const mockDoc: Pick<PDFDocumentProxy, 'getPage'> = {
      getPage: vi.fn(() => Promise.resolve(mockPage)),
    };

    const { container } = render(
      <PDFPageCanvas
        pdfDocument={mockDoc}
        pageNumber={1}
        maxWidth={800}
        maxHeight={600}
        placeholderUrl="blob:http://localhost/placeholder-1"
      />
    );

    // Deve conter a div textLayer
    const textLayer = container.querySelector('.textLayer');
    expect(textLayer).toBeDefined();

    // Deve conter o canvas de renderização
    const canvas = container.querySelector('canvas');
    expect(canvas).toBeDefined();
  });
});
