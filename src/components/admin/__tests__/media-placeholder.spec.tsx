// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MediaType } from '@/generated/prisma';
import { MediaPlaceholder } from '../media-placeholder';

describe('MediaPlaceholder Component', () => {
  it('renderiza com o glifo de DOCUMENTO por padrão', () => {
    const { container } = render(<MediaPlaceholder kind={MediaType.DOCUMENTO} label="PDF" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.textContent).toContain('PDF');
  });

  it('renderiza com o glifo de VIDEO', () => {
    const { container } = render(<MediaPlaceholder kind={MediaType.VIDEO} label="MP4" />);
    expect(container.textContent).toContain('MP4');
  });

  it('renderiza com o glifo de AUDIO', () => {
    const { container } = render(<MediaPlaceholder kind={MediaType.AUDIO} label="MP3" />);
    expect(container.textContent).toContain('MP3');
  });

  it('renderiza com o glifo de LIVRO', () => {
    const { container } = render(<MediaPlaceholder kind={MediaType.LIVRO} label="LIVRO" />);
    expect(container.textContent).toContain('LIVRO');
  });

  it('renderiza com o glifo de MULTIMIDIA', () => {
    const { container } = render(<MediaPlaceholder kind={MediaType.MULTIMIDIA} label="MIX" />);
    expect(container.textContent).toContain('MIX');
  });

  it('mantém retrocompatibilidade com strings literais de tipo', () => {
    const { container } = render(<MediaPlaceholder kind="VIDEO" label="MP4" />);
    expect(container.textContent).toContain('MP4');
  });
});
