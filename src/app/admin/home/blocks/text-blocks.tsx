'use client';

import {
  LuType as Type,
  LuHeading as Heading,
  LuAlignLeft as AlignLeft,
} from 'react-icons/lu';
import type { BlockDefinition } from './types';
import { AlignField, AreaField, BooleanField, ImageUploadField, RichField, SelectField, TextField } from './fields';
import { PreviewMissing } from './previews';
import { parseMediaFraming } from '@/lib/media/framing';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

/**
 * Blocos de texto puro e editorial.
 */

function BodyEditor({
  title,
  body,
  align,
  onChange,
}: {
  title: string | undefined;
  body: string;
  align: 'left' | 'center' | 'right' | undefined;
  onChange: (patch: { title?: string; body?: string; align?: 'left' | 'center' | 'right' }) => void;
}) {
  return (
    <>
      <TextField label="Título" value={title} onChange={(value) => onChange({ title: value })} />
      <RichField label="Corpo do texto" value={body} onChange={(value) => onChange({ body: value })} />
      <AlignField value={align} onChange={(value) => onChange({ align: value })} />
    </>
  );
}

function BodyPreview({
  title,
  body,
  align,
  narrow,
  isCard,
  image,
  imagePosition = 'right',
  imageWidth = 'md',
  imageFit = 'cover',
  imageRadius = 'md',
  imageAspect = 'auto',
}: {
  title?: string;
  body: string;
  align?: 'left' | 'center' | 'right';
  narrow?: boolean;
  isCard?: boolean;
  image?: { src: string; alt?: string };
  imagePosition?: 'left' | 'right' | 'top' | 'bottom';
  imageWidth?: 'sm' | 'md' | 'lg' | 'full';
  imageFit?: 'cover' | 'contain';
  imageRadius?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  imageAspect?: 'auto' | 'square' | 'video' | 'portrait';
}) {
  const isCenter = align === 'center';
  const hasImage = Boolean(image?.src);

  const radiusClasses = {
    none: 'rounded-none',
    sm: 'rounded-sm',
    md: 'rounded-lg',
    lg: 'rounded-2xl',
    full: 'rounded-full',
  }[imageRadius] ?? 'rounded-lg';

  const aspectClasses = {
    auto: 'aspect-auto',
    square: 'aspect-square',
    video: 'aspect-video',
    portrait: 'aspect-[3/4]',
  }[imageAspect] ?? 'aspect-auto';

  const widthColClasses = {
    sm: 'md:w-1/4',
    md: 'md:w-1/3 lg:w-2/5',
    lg: 'md:w-1/2',
    full: 'w-full',
  }[imageWidth] ?? 'md:w-1/3';

  const widthStackedClasses = {
    sm: 'max-w-xs',
    md: 'max-w-md',
    lg: 'max-w-xl',
    full: 'max-w-full',
  }[imageWidth] ?? 'max-w-md';

  const imageEl = hasImage ? (
    <div
      className={`overflow-hidden border border-line bg-surface-2 ${radiusClasses} ${
        imagePosition === 'top' || imagePosition === 'bottom'
          ? `w-full ${widthStackedClasses} ${isCenter ? 'mx-auto' : ''}`
          : `w-full ${widthColClasses} shrink-0`
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image!.src}
        alt={image!.alt || title || ''}
        className={`w-full h-full ${aspectClasses} ${imageFit === 'contain' ? 'object-contain' : 'object-cover'}`}
        style={parseMediaFraming(image?.src).style}
      />
    </div>
  ) : null;

  const textEl = (
    <div className={`flex-1 min-w-0 ${isCenter ? 'text-center' : 'text-left'}`}>
      {title && (
        <div className={isCenter ? 'flex flex-col items-center' : ''}>
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action shadow-xs" />
          <h2 className="mb-4 text-2xl md:text-3xl font-display font-bold text-ink">{title}</h2>
        </div>
      )}
      <div
        className="w-full min-w-0 text-left [&_p]:!text-left [&_h2]:!text-left [&_h3]:!text-left text-[0.9375rem] sm:text-base md:text-lg leading-relaxed text-ink-2 font-normal prose prose-sm sm:prose-base !max-w-none prose-p:my-2"
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(body) }}
      />
    </div>
  );

  return (
    <section className="container-memo my-8">
      <div
        className={`${narrow ? 'max-w-3xl' : 'max-w-5xl'} ${
          isCenter ? 'mx-auto' : ''
        } ${
          isCard
            ? 'rounded-card border border-line bg-raised/60 backdrop-blur-sm p-6 sm:p-10 md:p-12 shadow-xs'
            : ''
        }`}
      >
        {!hasImage ? (
          textEl
        ) : imagePosition === 'top' ? (
          <div className="flex flex-col gap-6">
            {imageEl}
            {textEl}
          </div>
        ) : imagePosition === 'bottom' ? (
          <div className="flex flex-col gap-6">
            {textEl}
            {imageEl}
          </div>
        ) : imagePosition === 'left' ? (
          <div className="flex flex-col md:flex-row items-center gap-6 lg:gap-10">
            {imageEl}
            {textEl}
          </div>
        ) : (
          /* right */
          <div className="flex flex-col md:flex-row items-center gap-6 lg:gap-10">
            {textEl}
            {imageEl}
          </div>
        )}
      </div>
    </section>
  );
}

export const introBlock: BlockDefinition<'intro'> = {
  label: 'Introdução',
  icon: Type,
  create: () => ({
    type: 'intro',
    title: 'Sobre nós',
    body: '<p>Texto de apresentação e introdução da instituição…</p>',
    showBorder: true,
    imagePosition: 'right',
    imageWidth: 'md',
    imageFit: 'cover',
    imageRadius: 'md',
    imageAspect: 'auto',
  }),
  Editor: ({ section, onChange }) => (
    <div className="space-y-4">
      <BodyEditor
        title={section.title}
        body={section.body}
        align={section.align}
        onChange={onChange}
      />

      <div className="rounded-xl border border-line bg-surface-2 p-3 space-y-3">
        <label className="block text-xs font-bold uppercase tracking-wider text-ink-2">
          Imagem / Ilustração (Opcional)
        </label>
        <ImageUploadField
          label="Arquivo ou Link da Imagem"
          value={section.image?.src}
          subCategory="intro"
          onChange={(src) =>
            onChange({
              image: src ? { src, alt: section.image?.alt ?? section.title ?? '' } : undefined,
            })
          }
        />

        {section.image?.src && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-line-subtle">
            <SelectField
              label="Posição da Imagem"
              value={section.imagePosition ?? 'right'}
              onChange={(imagePosition) => onChange({ imagePosition })}
              options={[
                { value: 'left', label: 'À Esquerda do texto' },
                { value: 'right', label: 'À Direita do texto' },
                { value: 'top', label: 'Acima do texto (Topo)' },
                { value: 'bottom', label: 'Abaixo do texto (Rodapé)' },
              ]}
            />
            <SelectField
              label="Tamanho / Largura da Imagem"
              value={section.imageWidth ?? 'md'}
              onChange={(imageWidth) => onChange({ imageWidth })}
              options={[
                { value: 'sm', label: 'Pequeno (25% - 30%)' },
                { value: 'md', label: 'Médio (35% - 40%)' },
                { value: 'lg', label: 'Grande (50%)' },
                { value: 'full', label: 'Largura Total (100%)' },
              ]}
            />
            <SelectField
              label="Ajuste / Enquadramento"
              value={section.imageFit ?? 'cover'}
              onChange={(imageFit) => onChange({ imageFit })}
              options={[
                { value: 'cover', label: 'Preencher Proporcional (Cover)' },
                { value: 'contain', label: 'Conter Sem Cortes (Contain)' },
              ]}
            />
            <SelectField
              label="Proporção da Imagem"
              value={section.imageAspect ?? 'auto'}
              onChange={(imageAspect) => onChange({ imageAspect })}
              options={[
                { value: 'auto', label: 'Natural / Automático' },
                { value: 'square', label: 'Quadrada (1:1)' },
                { value: 'video', label: 'Paisagem (16:9)' },
                { value: 'portrait', label: 'Retrato (3:4)' },
              ]}
            />
            <SelectField
              label="Cantos Arredondados"
              value={section.imageRadius ?? 'md'}
              onChange={(imageRadius) => onChange({ imageRadius })}
              options={[
                { value: 'none', label: 'Reto (0px)' },
                { value: 'sm', label: 'Suave (4px)' },
                { value: 'md', label: 'Médio (8px)' },
                { value: 'lg', label: 'Arredondado (16px)' },
                { value: 'full', label: 'Circular / Pílula' },
              ]}
            />
            <TextField
              label="Texto Alternativo (Alt)"
              value={section.image.alt}
              onChange={(alt) =>
                onChange({
                  image: { src: section.image!.src, alt },
                })
              }
              placeholder="Informe a descrição da imagem para acessibilidade"
              help="Informe o texto descritivo alternativo (alt) para leitores de tela e acessibilidade."
            />
          </div>
        )}
      </div>

      <BooleanField
        label="Exibir Borda (Cartão)"
        value={section.showBorder !== false}
        onChange={(showBorder) => onChange({ showBorder })}
        help="Envolve a introdução em um cartão destacado com borda e fundo suave."
      />
    </div>
  ),
  Preview: ({ section }) => (
    <BodyPreview
      title={section.title}
      body={section.body}
      align={section.align}
      isCard={section.showBorder !== false}
      image={section.image}
      imagePosition={section.imagePosition}
      imageWidth={section.imageWidth}
      imageFit={section.imageFit}
      imageRadius={section.imageRadius}
      imageAspect={section.imageAspect}
    />
  ),
};

export const richTextBlock: BlockDefinition<'rich-text'> = {
  label: 'Texto livre',
  icon: AlignLeft,
  create: () => ({ type: 'rich-text', title: '', body: '<p>Texto…</p>' }),
  Editor: ({ section, onChange }) => (
    <BodyEditor
      title={section.title}
      body={section.body}
      align={section.align}
      onChange={onChange}
    />
  ),
  Preview: ({ section }) => (
    <BodyPreview title={section.title} body={section.body} align={section.align} narrow />
  ),
};

export const sectionTitleBlock: BlockDefinition<'section-title'> = {
  label: 'Título de bloco',
  icon: Heading,
  create: () => ({ type: 'section-title', title: 'Novo bloco temático' }),

  Editor: ({ section, onChange }) => (
    <>
      <TextField label="Título" value={section.title} onChange={(title) => onChange({ title })} />
      <AreaField
        label="Subtítulo"
        value={section.subtitle}
        onChange={(subtitle) => onChange({ subtitle })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
    </>
  ),

  Preview: ({ section }) => {
    if (!section.title) {
      return <PreviewMissing>Título de bloco sem texto.</PreviewMissing>;
    }

    const alignClass =
      section.align === 'center'
        ? 'text-center'
        : section.align === 'right'
          ? 'text-right'
          : 'text-left';

    const subtitleAlignClass =
      section.align === 'center'
        ? 'mx-auto max-w-5xl text-left'
        : section.align === 'right'
          ? 'ml-auto max-w-5xl text-right'
          : 'max-w-5xl text-left';

    return (
      <div className="container-memo pt-8 pb-2 sm:pt-12 md:pt-14">
        <div className={`min-w-0 ${alignClass}`}>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl md:text-4xl break-words [overflow-wrap:anywhere]">
            {section.title}
          </h2>
          {section.subtitle && (
            <p
              className={`mt-2 sm:mt-3 text-[0.9375rem] sm:text-base md:text-lg leading-relaxed text-ink-2 break-words [overflow-wrap:anywhere] ${subtitleAlignClass}`}
            >
              {section.subtitle}
            </p>
          )}
        </div>
      </div>
    );
  },
};
