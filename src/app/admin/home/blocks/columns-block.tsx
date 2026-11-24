'use client';

import { LuColumns2 as ColumnsIcon } from 'react-icons/lu';
import type { BlockDefinition } from './types';
import type { ColumnSlot, ColumnsRatio } from '@/lib/brand/contract';
import {
  AlignField,
  BooleanField,
  ImageUploadField,
  RichField,
  SelectField,
  TextField,
} from './fields';
import { parseMediaFraming } from '@/lib/media/framing';
import { sanitizeRichHtml } from '@/lib/security/sanitize-html';

const RATIO_OPTIONS: readonly { readonly value: ColumnsRatio; readonly label: string }[] = [
  { value: '50-50', label: '2 Colunas Iguais (50% / 50%)' },
  { value: '33-67', label: '2 Colunas Assimétricas (1/3 + 2/3)' },
  { value: '67-33', label: '2 Colunas Assimétricas (2/3 + 1/3)' },
  { value: '33-33-33', label: '3 Colunas Iguais (33% / 33% / 33%)' },
] as const;

function ensureSlotsCount(items: readonly ColumnSlot[] | undefined, ratio: ColumnsRatio): ColumnSlot[] {
  const target = ratio === '33-33-33' ? 3 : 2;
  const current = Array.isArray(items) ? [...items] : [];
  while (current.length < target) {
    const idx = current.length + 1;
    current.push({
      title: `Coluna ${idx}`,
      body: `<p>Conteúdo da coluna ${idx}…</p>`,
      imageAspect: 'video',
    });
  }
  return current.slice(0, target);
}

function getPreviewAspectClass(aspect?: ColumnSlot['imageAspect']): string {
  switch (aspect) {
    case 'square':
      return 'aspect-square';
    case 'portrait':
      return 'aspect-[3/4]';
    default:
      return 'aspect-video';
  }
}

export const columnsBlock: BlockDefinition<'columns'> = {
  label: 'Colunas Lado a Lado',
  icon: ColumnsIcon,
  create: () => ({
    type: 'columns',
    title: '',
    subtitle: '',
    ratio: '50-50',
    cardStyle: 'card',
    verticalAlign: 'stretch',
    items: [
      {
        title: 'Primeira Coluna',
        body: '<p>Adicione texto, imagem ou botão de ação nesta coluna lateral.</p>',
        imageAspect: 'video',
      },
      {
        title: 'Segunda Coluna',
        body: '<p>Combine texto explicativo e imagens lado a lado com responsividade automática.</p>',
        imageAspect: 'video',
      },
    ],
  }),
  Editor: ({ section, onChange }) => {
    const ratio = section.ratio ?? '50-50';
    const slots = ensureSlotsCount(section.items, ratio);

    const updateSlot = (index: number, patch: Partial<ColumnSlot>) => {
      const next = slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot));
      onChange({ items: next });
    };

    return (
      <div className="space-y-4">
        <TextField
          label="Título da seção (opcional)"
          value={section.title}
          onChange={(title) => onChange({ title })}
        />
        <TextField
          label="Subtítulo da seção (opcional)"
          value={section.subtitle}
          onChange={(subtitle) => onChange({ subtitle })}
        />
        <AlignField value={section.align} onChange={(align) => onChange({ align })} />

        <div className="rounded-xl border border-line bg-surface-2 p-3 space-y-3">
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-2">
            Estrutura das Colunas
          </span>
          <SelectField
            label="Proporção e Quantidade"
            value={ratio}
            options={[...RATIO_OPTIONS]}
            onChange={(nextRatio) => {
              const typedRatio = nextRatio as ColumnsRatio;
              onChange({
                ratio: typedRatio,
                items: ensureSlotsCount(section.items, typedRatio),
              });
            }}
          />
          <div className="grid grid-cols-2 gap-2">
            <SelectField
              label="Estilo Visual"
              value={section.cardStyle ?? 'card'}
              options={[
                { value: 'card', label: 'Cartões com borda' },
                { value: 'clean', label: 'Colunas limpas' },
              ]}
              onChange={(val) => onChange({ cardStyle: val as 'card' | 'clean' })}
            />
            <SelectField
              label="Alinhamento Vertical"
              value={section.verticalAlign ?? 'stretch'}
              options={[
                { value: 'stretch', label: 'Mesma altura' },
                { value: 'start', label: 'Topo' },
                { value: 'center', label: 'Centralizado' },
              ]}
              onChange={(val) => onChange({ verticalAlign: val as 'start' | 'center' | 'stretch' })}
            />
          </div>
        </div>

        <div className="space-y-4">
          {slots.map((slot, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-line bg-raised p-3.5 space-y-3 shadow-2xs"
            >
              <div className="flex items-center justify-between border-b border-line-subtle pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-action">
                  Coluna {idx + 1}
                </span>
              </div>

              <TextField
                label="Título da coluna"
                value={slot.title}
                onChange={(title) => updateSlot(idx, { title })}
              />

              <RichField
                label="Texto da coluna"
                value={slot.body ?? ''}
                onChange={(body) => updateSlot(idx, { body })}
              />

              <ImageUploadField
                label="Imagem da coluna (opcional)"
                value={slot.image?.src}
                subCategory="colunas"
                onChange={(src) =>
                  updateSlot(idx, {
                    image: src ? { src, alt: slot.image?.alt ?? slot.title ?? '' } : undefined,
                  })
                }
              />

              {slot.image?.src && (
                <SelectField
                  label="Proporção da imagem"
                  value={slot.imageAspect ?? 'video'}
                  options={[
                    { value: 'video', label: 'Horizontal (16:9)' },
                    { value: 'square', label: 'Quadrada (1:1)' },
                    { value: 'portrait', label: 'Vertical (3:4)' },
                  ]}
                  onChange={(val) =>
                    updateSlot(idx, {
                      imageAspect: val as ColumnSlot['imageAspect'],
                    })
                  }
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <TextField
                  label="Texto do botão (opcional)"
                  value={slot.button?.label}
                  placeholder="Ex: Saiba mais"
                  onChange={(label) =>
                    updateSlot(idx, {
                      button: label
                        ? { label, href: slot.button?.href || '#', external: slot.button?.external }
                        : undefined,
                    })
                  }
                />
                <TextField
                  label="Link do botão"
                  value={slot.button?.href}
                  placeholder="/busca ou https://..."
                  onChange={(href) =>
                    updateSlot(idx, {
                      button:
                        href || slot.button?.label
                          ? {
                              label: slot.button?.label || 'Saiba mais',
                              href,
                              external: slot.button?.external,
                            }
                          : undefined,
                    })
                  }
                />
              </div>

              {slot.button?.label && (
                <BooleanField
                  label="Abrir link em nova aba"
                  value={Boolean(slot.button?.external)}
                  onChange={(external) =>
                    updateSlot(idx, {
                      button: {
                        label: slot.button?.label || 'Saiba mais',
                        href: slot.button?.href || '#',
                        external,
                      },
                    })
                  }
                />
              )}
            </div>
          ))}
        </div>
      </div>
    );
  },
  Preview: ({ section }) => {
    const ratio = section.ratio ?? '50-50';
    const cardStyle = section.cardStyle ?? 'card';
    const verticalAlign = section.verticalAlign ?? 'stretch';
    const slots = ensureSlotsCount(section.items, ratio);
    const isCenter = section.align === 'center';

    const alignClass =
      verticalAlign === 'center'
        ? 'items-center'
        : verticalAlign === 'start'
          ? 'items-start'
          : 'items-stretch';

    const gridColsClass =
      ratio === '33-33-33' || ratio === '33-67' || ratio === '67-33'
        ? 'md:grid-cols-3'
        : 'md:grid-cols-2';

    return (
      <section className="container-memo my-8">
        {(section.title || section.subtitle) && (
          <div className={`mb-6 ${isCenter ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl text-left'}`}>
            {section.title && (
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-ink">
                {section.title}
              </h2>
            )}
            {section.subtitle && (
              <p className="mt-2 text-left text-base text-ink-muted">{section.subtitle}</p>
            )}
          </div>
        )}

        <div className={`grid grid-cols-1 gap-6 ${gridColsClass} ${alignClass}`}>
          {slots.map((slot, idx) => {
            const spanClass =
              ratio === '33-67'
                ? idx === 0
                  ? 'md:col-span-1'
                  : 'md:col-span-2'
                : ratio === '67-33'
                  ? idx === 0
                    ? 'md:col-span-2'
                    : 'md:col-span-1'
                  : '';
            const framing = parseMediaFraming(slot.image?.src);

            return (
              <div
                key={idx}
                className={`flex flex-col justify-between ${spanClass} ${
                  cardStyle === 'card'
                    ? 'rounded-card border border-line-subtle bg-raised p-6 shadow-2xs'
                    : ''
                }`}
              >
                <div>
                  {slot.image?.src && (
                    <div
                      className={`mb-4 overflow-hidden rounded-xl border border-line-subtle bg-sunken ${getPreviewAspectClass(
                        slot.imageAspect,
                      )}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={framing.cleanUrl || slot.image.src}
                        alt={slot.image.alt || slot.title || ''}
                        style={framing.style}
                        className="size-full object-cover"
                      />
                    </div>
                  )}

                  {slot.title && (
                    <h3 className="mb-2 text-lg font-bold text-ink">{slot.title}</h3>
                  )}

                  {slot.body && (
                    <div
                      className="prose prose-sm max-w-none text-ink-2 prose-p:my-1.5"
                      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(slot.body) }}
                    />
                  )}
                </div>

                {slot.button?.label && (
                  <div className="mt-5 pt-1">
                    <span className="inline-flex items-center rounded-pill bg-action px-4 py-2 text-xs font-semibold text-on-action">
                      {slot.button.label}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  },
};

