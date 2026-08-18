// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MediaPlaceholder } from '../media-placeholder';

describe('MediaPlaceholder Component', () => {
  it('renderiza com o glifo de DOCUMENTO por padrão', () => {
    const { container } = render(<MediaPlaceholder kind="DOCUMENTO" label="PDF" />);
    expect(container.querySelector('svg')).not.toBeNull();
    expect(container.textContent).toContain('PDF');
  });

  it('renderiza com o glifo de VIDEO', () => {
    const { container } = render(<MediaPlaceholder kind="VIDEO" label="MP4" />);
    expect(container.textContent).toContain('MP4');
  });

  it('renderiza com o glifo de AUDIO', () => {
    const { container } = render(<MediaPlaceholder kind="AUDIO" label="MP3" />);
    expect(container.textContent).toContain('MP3');
  });
});
