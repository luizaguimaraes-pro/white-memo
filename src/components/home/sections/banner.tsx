import Link from 'next/link';
import type { SectionComponent } from '@/components/home/types';

/**
 * Banner institucional.
 *
 * Suporta largura total (full-bleed) ou em caixa (boxed com cantos arredondados),
 * ajuste proporcional (cover / contain), ponto focal customizado (X e Y) e escala de zoom.
 */
export const Banner: SectionComponent<'banner'> = ({ section }) => {
  if (!section.image?.src) {
    return null;
  }

  const isBoxed = section.container === 'boxed';
  const fitClass = section.fit === 'contain' ? 'object-contain' : 'object-cover';
  const focalX = section.focalPoint?.x ?? (section.position === 'top' ? 50 : section.position === 'bottom' ? 50 : 50);
  const focalY = section.focalPoint?.y ?? (section.position === 'top' ? 0 : section.position === 'bottom' ? 100 : 50);
  const objectPosition = `${focalX}% ${focalY}%`;
  const imageTransform = section.imageScale && section.imageScale !== 100 ? `scale(${section.imageScale / 100})` : undefined;

  const image = (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={section.image.src}
      alt={section.image.alt || ''}
      width={section.image.width}
      height={section.image.height}
      style={{ objectPosition, transform: imageTransform }}
      className={`h-auto w-full ${fitClass} ${
        isBoxed ? 'rounded-2xl shadow-raised max-h-[260px] sm:max-h-[420px] md:max-h-[480px]' : ''
      }`}
    />
  );

  const inner = section.href ? (
    <Link
      href={section.href}
      target={section.external ? '_blank' : undefined}
      rel={section.external ? 'noreferrer' : undefined}
      className="block w-full transition-transform hover:scale-[1.005]"
    >
      {image}
    </Link>
  ) : (
    image
  );

  return (
    <section
      id={section.id}
      className={`w-full overflow-hidden ${isBoxed ? 'my-4 sm:my-6 container-memo' : 'mb-4 sm:mb-6'} ${section.id ? 'scroll-mt-24' : ''}`}
    >
      {inner}
    </section>
  );
};
