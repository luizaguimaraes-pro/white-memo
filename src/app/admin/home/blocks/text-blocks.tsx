'use client';

import { Type, Heading, AlignLeft } from 'lucide-react';
import type { BlockDefinition } from './types';
import { AlignField, AreaField, BooleanField, RichField, TextField } from './fields';
import { PreviewMissing } from './previews';

/**
 * Blocos de texto puro.
 *
 * `intro` e `rich-text` são o mesmo formulário sobre tipos diferentes do
 * contrato, então dividem editor e prévia — mas continuam sendo duas entradas
 * no registro, porque o lado público os renderiza diferente (`intro` é bloco
 * de abertura centrado, `rich-text` é corpo de leitura estreito).
 */

function BodyEditor({
  title,
  body,
  align,
  onChange,
}: {
  title: string | undefined;
  body: string;
  align: 'left' | 'center' | undefined;
  onChange: (patch: { title?: string; body?: string; align?: 'left' | 'center' }) => void;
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
}: {
  title?: string;
  body: string;
  align?: 'left' | 'center';
  narrow?: boolean;
  isCard?: boolean;
}) {
  const isCenter = align === 'center';
  const content = (
    <>
      {title && (
        <div className={isCenter ? 'flex flex-col items-center' : ''}>
          <span aria-hidden className="mb-3 block h-1 w-10 rounded-pill bg-action shadow-xs" />
          <h2 className="mb-4 text-2xl md:text-3xl font-display font-bold text-ink">{title}</h2>
        </div>
      )}
      <div
        className="text-base md:text-lg leading-relaxed text-ink-2 font-normal prose prose-sm sm:prose-base max-w-none prose-p:my-2"
        dangerouslySetInnerHTML={{ __html: body || '' }}
      />
    </>
  );

  return (
    <section className="container-memo my-8">
      {isCard ? (
        <div
          className={`max-w-4xl rounded-card border border-line bg-raised/60 backdrop-blur-sm p-6 sm:p-10 md:p-12 shadow-xs ${
            isCenter ? 'mx-auto text-center' : 'text-left'
          }`}
        >
          {content}
        </div>
      ) : (
        <div
          className={`${narrow ? 'max-w-3xl' : 'max-w-4xl'} ${
            isCenter ? 'mx-auto text-center' : 'text-left'
          }`}
        >
          {content}
        </div>
      )}
    </section>
  );
}

export const introBlock: BlockDefinition<'intro'> = {
  label: 'Introdução',
  icon: Type,
  create: () => ({ type: 'intro', title: 'Introdução', body: '<p>Texto de abertura…</p>', showBorder: true }),
  Editor: ({ section, onChange }) => (
    <>
      <BodyEditor
        title={section.title}
        body={section.body}
        align={section.align}
        onChange={onChange}
      />
      <BooleanField
        label="Exibir Borda (Cartão)"
        value={section.showBorder !== false}
        onChange={(showBorder) => onChange({ showBorder })}
        help="Envolve o texto de introdução em um cartão destacado com borda e fundo suave."
      />
    </>
  ),
  Preview: ({ section }) => (
    <BodyPreview
      title={section.title}
      body={section.body}
      align={section.align}
      isCard={section.showBorder !== false}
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

  Preview: ({ section }) =>
    section.title ? (
      <div className={`container-memo my-12 ${section.align === 'center' ? 'text-center' : ''}`}>
        <h2 className="font-display text-3xl font-bold text-ink">{section.title}</h2>
        {section.subtitle && <p className="mt-2 max-w-2xl text-lg text-ink-2">{section.subtitle}</p>}
      </div>
    ) : (
      <PreviewMissing>Título de bloco sem texto.</PreviewMissing>
    ),
};
