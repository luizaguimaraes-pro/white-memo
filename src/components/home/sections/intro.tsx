import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';
import { parseMediaFraming } from '@/lib/media/framing';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

/** Texto de abertura: quem é a instituição e o que o visitante encontra. */
export const Intro: SectionComponent<'intro'> = ({ section }) => {
  const showBorder = section.showBorder !== false;
  const isCenter = section.align === 'center';
  const hasImage = Boolean(section.image?.src);
  const position = section.imagePosition ?? 'right';
  const widthSize = section.imageWidth ?? 'md';
  const fit = section.imageFit ?? 'cover';
  const radius = section.imageRadius ?? 'md';
  const aspect = section.imageAspect ?? 'auto';

  // Classes de arredondamento
  const radiusClasses = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-lg',
    lg: 'rounded-2xl',
    full: 'rounded-full',
  }[radius] ?? 'rounded-lg';

  // Classes de proporção
  const aspectClasses = {
    auto: 'aspect-auto',
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
  }[aspect] ?? 'aspect-auto';

  // Classes de largura quando ao lado (desktop)
  const imageWidthColClasses = {
    sm: 'md:w-1/4',
    md: 'md:w-1/3 lg:w-2/5',
    lg: 'md:w-1/2',
    full: 'w-full',
  }[widthSize] ?? 'md:w-1/3';

  // Classes de largura quando empilhado (top ou bottom)
  const imageWidthStackedClasses = {
    sm: 'max-w-xs',
    md: 'max-w-md',
    lg: 'max-w-xl',
    full: 'max-w-full',
  }[widthSize] ?? 'max-w-md';

  const imageElement = hasImage ? (
    <div
      className={`overflow-hidden border border-line-subtle/40 bg-surface-2 ${radiusClasses} ${
        position === 'top' || position === 'bottom'
          ? `w-full ${imageWidthStackedClasses} ${isCenter ? 'mx-auto' : ''}`
          : `w-full ${imageWidthColClasses} shrink-0`
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={section.image!.src}
        alt={section.image!.alt || section.title || ''}
        className={`w-full h-full ${aspectClasses} ${
          fit === 'contain' ? 'object-contain' : 'object-cover'
        }`}
        style={parseMediaFraming(section.image?.src).style}
        loading="lazy"
      />
    </div>
  ) : null;

  const textElement = (
    <div className={`flex-1 min-w-0 ${isCenter ? 'text-center' : 'text-left'}`}>
      {section.title && (
        <div className={isCenter ? 'flex flex-col items-center' : ''}>
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action shadow-xs" />
          <h2 className="mb-4 w-full text-xl sm:text-2xl md:text-3xl font-display font-bold text-ink break-words [overflow-wrap:anywhere]">
            {section.title}
          </h2>
        </div>
      )}
      <div
        className="w-full min-w-0 text-left [&_p]:!text-left [&_h2]:!text-left [&_h3]:!text-left text-[0.9375rem] sm:text-base md:text-lg leading-relaxed text-ink-2 font-normal prose prose-sm sm:prose-base lg:prose-lg !max-w-none prose-p:my-2.5 break-words [overflow-wrap:anywhere] [&_a]:[overflow-wrap:anywhere] [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(section.body) }}
      />
    </div>
  );

  return (
    <Band
      section={section}
      className={!section.title && !showBorder ? 'py-5 sm:py-6 md:py-8' : 'py-8 sm:py-12 md:py-16'}
    >
      <div
        className={`max-w-5xl mx-auto ${
          showBorder
            ? 'rounded-card border border-line bg-raised/60 backdrop-blur-sm p-5 sm:p-8 md:p-10 shadow-xs'
            : ''
        }`}
      >
        {!hasImage ? (
          textElement
        ) : position === 'top' ? (
          <div className="flex flex-col gap-6 sm:gap-8">
            {imageElement}
            {textElement}
          </div>
        ) : position === 'bottom' ? (
          <div className="flex flex-col gap-6 sm:gap-8">
            {textElement}
            {imageElement}
          </div>
        ) : position === 'left' ? (
          <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8 lg:gap-12">
            {imageElement}
            {textElement}
          </div>
        ) : (
          /* right */
          <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-8 lg:gap-12">
            {textElement}
            {imageElement}
          </div>
        )}
      </div>
    </Band>
  );
};
