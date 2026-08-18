'use client';

import { Building2, Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import type { BlockDefinition } from './types';
import { AlignField, ImageUploadField, SelectField, TextField } from './fields';
import { PreviewBand, PreviewHeading, PreviewMissing } from './previews';

export const partnerGalleryBlock: BlockDefinition<'partner-gallery'> = {
  label: 'Galeria de parceiros e logos',
  icon: Building2,
  create: () => ({
    type: 'partner-gallery',
    title: 'Entidades Associadas e Parceiros',
    columns: 4,
    logos: [],
  }),

  Editor: ({ section, onChange }) => {
    const logos = section.logos ?? [];

    const addLogo = () => {
      onChange({
        logos: [...logos, { image: { src: '', alt: '' }, label: '', href: '' }],
      });
    };

    const updateLogo = (
      index: number,
      patch: Partial<{ image: { src: string; alt?: string }; label: string; href: string }>
    ) => {
      const updated = logos.map((item, i) =>
        i === index
          ? {
              ...item,
              ...patch,
              image: patch.image ? { ...item.image, ...patch.image } : item.image,
            }
          : item
      );
      onChange({ logos: updated });
    };

    const removeLogo = (index: number) => {
      onChange({ logos: logos.filter((_, i) => i !== index) });
    };

    const moveLogo = (index: number, direction: 'up' | 'down') => {
      const target = direction === 'up' ? index - 1 : index + 1;
      if (target < 0 || target >= logos.length) return;
      const copy = [...logos];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      onChange({ logos: copy });
    };

    return (
      <>
        <TextField
          label="Título da Seção"
          value={section.title}
          onChange={(title) => onChange({ title })}
        />
        <TextField
          label="Descrição"
          value={section.description}
          onChange={(description) => onChange({ description })}
        />
        <AlignField value={section.align} onChange={(align) => onChange({ align })} />
        <SelectField
          label="Colunas"
          value={String(section.columns ?? 4) as '3' | '4' | '5' | '6'}
          onChange={(v) => onChange({ columns: Number(v) as 3 | 4 | 5 | 6 })}
          options={[
            { value: '3', label: '3 colunas' },
            { value: '4', label: '4 colunas' },
            { value: '5', label: '5 colunas' },
            { value: '6', label: '6 colunas' },
          ]}
        />

        <div className="mt-4 flex items-center justify-between border-t border-line-subtle pt-4">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Logos da Galeria ({logos.length})
          </span>
          <button
            type="button"
            onClick={addLogo}
            className="flex items-center gap-1 rounded-pill bg-action px-3 py-1 text-xs font-semibold text-on-action hover:bg-action-hover"
          >
            <Plus size={13} />
            Adicionar logo
          </button>
        </div>

        {logos.map((logo, index) => (
          <div
            key={index}
            className="mt-3 rounded-card border border-line-subtle bg-sunken p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink">Logo #{index + 1}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveLogo(index, 'up')}
                  className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30"
                  title="Mover para cima"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  disabled={index === logos.length - 1}
                  onClick={() => moveLogo(index, 'down')}
                  className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30"
                  title="Mover para baixo"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => removeLogo(index)}
                  className="rounded p-1 text-red-600 hover:text-red-700 ml-1"
                  title="Excluir"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <ImageUploadField
              label="Arquivo da Logo"
              value={logo.image?.src}
              onChange={(src) => updateLogo(index, { image: { src: src ?? '', alt: logo.label } })}
            />
            <TextField
              label="Nome / Rótulo da Entidade"
              value={logo.label}
              onChange={(label) => updateLogo(index, { label })}
            />
            <TextField
              label="Link externo (opcional)"
              value={logo.href}
              onChange={(href) => updateLogo(index, { href })}
              help="URL de destino ao clicar no logo (ex: https://site.org.br)"
            />
          </div>
        ))}
      </>
    );
  },

  Preview: ({ section }) => {
    const logos = section.logos ?? [];

    if (logos.length === 0) {
      return (
        <PreviewMissing>
          Galeria de parceiros vazia — adicione logos no painel de propriedades.
        </PreviewMissing>
      );
    }

    return (
      <PreviewBand>
        <PreviewHeading
          title={section.title}
          description={section.description}
          align={section.align}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {logos.map((item, idx) => (
            <div
              key={idx}
              className="flex h-20 items-center justify-center rounded-card border border-line bg-raised p-3 shadow-2xs"
            >
              {item.image?.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.image.src}
                  alt={item.label || ''}
                  className="max-h-12 w-auto max-w-[85%] object-contain"
                />
              ) : (
                <span className="text-xs text-ink-muted font-medium">{item.label || 'Logo'}</span>
              )}
            </div>
          ))}
        </div>
      </PreviewBand>
    );
  },
};
