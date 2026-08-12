'use client';

import { Type, Heading, AlignLeft } from 'lucide-react';
import type { BlockDefinition } from './types';
import { AlignField, AreaField, RichField, TextField } from './fields';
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
}: {
  title?: string;
  body: string;
  align?: 'left' | 'center';
  narrow?: boolean;
}) {
  return (
    <section
      className={`container-memo my-12 ${narrow ? 'max-w-3xl' : 'max-w-4xl'} ${
        align === 'center' ? 'text-center' : ''
      }`}
    >
      {title && <h2 className="font-display mb-4 text-2xl font-bold text-ink">{title}</h2>}
      <div
        className="prose prose-sm sm:prose-base max-w-none text-ink-2"
        dangerouslySetInnerHTML={{ __html: body }}
      />
    </section>
  );
}

export const introBlock: BlockDefinition<'intro'> = {
  label: 'Introdução',
  icon: Type,
  create: () => ({ type: 'intro', title: 'Introdução', body: '<p>Texto de abertura…</p>' }),
  Editor: ({ section, onChange }) => (
    <BodyEditor
      title={section.title}
      body={section.body}
      align={section.align}
      onChange={onChange}
    />
  ),
  Preview: ({ section }) => (
    <BodyPreview title={section.title} body={section.body} align={section.align} />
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
