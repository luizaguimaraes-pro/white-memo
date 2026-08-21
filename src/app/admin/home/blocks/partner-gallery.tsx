'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Building2, Plus, Trash2, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { BlockDefinition } from './types';
import { AlignField, ImageUploadField, SelectField, TextField } from './fields';
import { PreviewBand, PreviewHeading, PreviewMissing } from './previews';
import { parseMediaFraming } from '@/lib/media/framing';

export const partnerGalleryBlock: BlockDefinition<'partner-gallery'> = {
  label: 'Patrocinadores & Clientes',
  icon: Building2,
  create: () => ({
    type: 'partner-gallery',
    title: 'Patrocinadores & Clientes',
    columns: 4,
    display: 'grid',
    itemStyle: 'clean',
    grayscale: false,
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

        <SelectField<'clean' | 'card'>
          label="Estilo dos Itens"
          value={section.itemStyle ?? 'clean'}
          onChange={(itemStyle) => onChange({ itemStyle })}
          options={[
            { value: 'clean', label: 'Apenas Logo (Fundo Transparente)' },
            { value: 'card', label: 'Cartão (Box com borda e fundo)' },
          ]}
        />

        <SelectField<'color' | 'grayscale'>
          label="Efeito de Cores"
          value={section.grayscale ? 'grayscale' : 'color'}
          onChange={(v) => onChange({ grayscale: v === 'grayscale' })}
          options={[
            { value: 'color', label: 'Cores originais' },
            { value: 'grayscale', label: 'Monocromático (ganha cor ao passar o mouse)' },
          ]}
        />

        <SelectField<'grid' | 'carousel'>
          label="Modo de Exibição"
          value={section.display ?? 'grid'}
          onChange={(display) => onChange({ display })}
          options={[
            { value: 'grid', label: 'Grade (Grid)' },
            { value: 'carousel', label: 'Carrossel (Horizontal)' },
          ]}
        />

        <SelectField
          label={section.display === 'carousel' ? 'Itens visíveis por vez' : 'Colunas'}
          value={String(section.columns ?? 4)}
          onChange={(v) => onChange({ columns: Number(v) as 2 | 3 | 4 | 5 | 6 })}
          options={[
            { value: '2', label: '2 colunas' },
            { value: '3', label: '3 colunas' },
            { value: '4', label: '4 colunas' },
            { value: '5', label: '5 colunas' },
            { value: '6', label: '6 colunas' },
          ]}
        />

        <div className="mt-4 flex items-center justify-between border-t border-line-subtle pt-4">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Patrocinadores & Clientes ({logos.length})
          </span>
          <button
            type="button"
            onClick={addLogo}
            className="flex items-center gap-1 rounded-pill bg-action px-3 py-1 text-xs font-semibold text-on-action hover:bg-action-hover cursor-pointer"
          >
            <Plus size={13} />
            Adicionar empresa
          </button>
        </div>

        {logos.map((logo, index) => (
          <div
            key={index}
            className="mt-3 rounded-card border border-line-subtle bg-sunken p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink">Empresa #{index + 1}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveLogo(index, 'up')}
                  className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                  title="Mover para cima"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  disabled={index === logos.length - 1}
                  onClick={() => moveLogo(index, 'down')}
                  className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                  title="Mover para baixo"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => removeLogo(index)}
                  className="rounded p-1 text-red-600 hover:text-red-700 ml-1 cursor-pointer"
                  title="Excluir"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <ImageUploadField
              label="Capa / Logo / Ícone da Empresa"
              value={logo.image?.src}
              subCategory="patrocinadores"
              onChange={(src) => updateLogo(index, { image: { src: src ?? '', alt: logo.label } })}
            />
            <TextField
              label="Nome da Empresa / Cliente"
              value={logo.label}
              onChange={(label) => updateLogo(index, { label })}
            />
            <TextField
              label="Link do Site (ao clicar)"
              value={logo.href}
              onChange={(href) => updateLogo(index, { href })}
              help="Ex: https://empresa.com.br"
            />
          </div>
        ))}
      </>
    );
  },

  Preview: ({ section }) => {
    const logos = section.logos ?? [];
    const columns = section.columns ?? 4;
    const isClean = (section.itemStyle ?? 'clean') === 'clean';
    const isGrayscale = section.grayscale ?? false;
    const display = section.display ?? 'grid';

    const [startIndex, setStartIndex] = useState(0);
    const [shiftPx, setShiftPx] = useState(0);
    const [isSliding, setIsSliding] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);

    const total = logos.length;
    const numColumns = columns ?? 4;

    const nextSlide = () => {
      if (isSliding || total <= 1) return;
      const cardWidth = cardRef.current ? cardRef.current.offsetWidth + 16 : 220;
      setIsSliding(true);
      setShiftPx(-cardWidth);
      setTimeout(() => {
        setStartIndex((prev) => (prev + 1) % total);
        setShiftPx(0);
        setIsSliding(false);
      }, 280);
    };

    const prevSlide = () => {
      if (isSliding || total <= 1) return;
      const cardWidth = cardRef.current ? cardRef.current.offsetWidth + 16 : 220;
      setIsSliding(true);
      setShiftPx(cardWidth);
      setTimeout(() => {
        setStartIndex((prev) => (prev - 1 + total) % total);
        setShiftPx(0);
        setIsSliding(false);
      }, 280);
    };

    if (logos.length === 0) {
      return (
        <PreviewMissing>
          Bloco de Patrocinadores & Clientes vazio — adicione empresas no painel lateral de propriedades.
        </PreviewMissing>
      );
    }

    const colsClass =
      columns === 2
        ? 'grid-cols-2'
        : columns === 3
          ? 'grid-cols-2 sm:grid-cols-3'
          : columns === 5
            ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
            : columns === 6
              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4';

    const itemWidth =
      columns === 2
        ? 'w-[85%] sm:w-[calc(50%-0.5rem)]'
        : columns === 3
          ? 'w-[85%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.67rem)]'
          : columns === 5
            ? 'w-[85%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.67rem)] xl:w-[calc(20%-0.8rem)]'
            : columns === 6
              ? 'w-[85%] sm:w-[calc(50%-0.5rem)] md:w-[calc(33.333%-0.67rem)] lg:w-[calc(16.666%-0.83rem)]'
              : 'w-[85%] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]';

    const renderItem = (item: (typeof logos)[number], idx: number, isReference = false) => {
      const { cleanUrl, style: framingStyle } = parseMediaFraming(item.image?.src);
      const containerClass = isClean
        ? 'flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center p-3 rounded-2xl transition-all duration-300 hover:scale-105'
        : 'flex aspect-[16/10] sm:aspect-[4/3] w-full items-center justify-center rounded-2xl border border-line bg-surface p-4 shadow-xs transition-all duration-300 hover:shadow-md hover:border-line-strong';

      const imgClass = `max-h-full max-w-full object-contain transition-all duration-300 ${
        isGrayscale ? 'grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100' : ''
      }`;

      return (
        <div key={idx} ref={isReference ? cardRef : undefined} className={`group ${containerClass}`}>
          {item.image?.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cleanUrl || item.image.src}
              alt={item.label || ''}
              style={framingStyle}
              className={imgClass}
            />
          ) : (
            <div className="flex size-full items-center justify-center rounded-xl bg-surface-2 p-2 text-center text-xs font-bold text-ink-muted border border-dashed border-line">
              {item.label || `Empresa ${idx + 1}`}
            </div>
          )}
        </div>
      );
    };

    if (display === 'carousel') {
      const bufferCount = Math.max(numColumns + 3, 6);
      const visibleLogos = Array.from({ length: bufferCount }, (_, k) => {
        const idx = (startIndex - 1 + k + total * 100) % total;
        return { item: logos[idx], origIndex: idx, key: `partner-${k}-${idx}` };
      });

      return (
        <PreviewBand>
          <PreviewHeading
            title={section.title}
            description={section.description}
            align={section.align}
          />

          <div className="group/preview-carousel relative overflow-hidden py-1">
            <div
              className="flex gap-4"
              style={{
                transform: `translateX(calc(-1 * (var(--card-w, 25%) + 16px) + ${shiftPx}px))`,
                transition: isSliding ? 'transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
              }}
            >
              {visibleLogos.map(({ item, origIndex, key }, index) => (
                <div key={key} className={`shrink-0 ${itemWidth}`}>
                  {renderItem(item, origIndex, index === 1)}
                </div>
              ))}
            </div>

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Item anterior"
                  className="absolute top-1/2 left-1 md:left-2 z-20 flex size-9 md:size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-md transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Próximo item"
                  className="absolute top-1/2 right-1 md:right-2 z-20 flex size-9 md:size-10 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-surface/95 backdrop-blur-md text-ink shadow-md transition-all hover:bg-action hover:text-on-action hover:border-action hover:scale-105 active:scale-95 cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
        </PreviewBand>
      );
    }

    return (
      <PreviewBand>
        <PreviewHeading
          title={section.title}
          description={section.description}
          align={section.align}
        />
        <div className={`grid gap-4 md:gap-6 ${colsClass}`}>
          {logos.map((item, idx) => renderItem(item, idx))}
        </div>
      </PreviewBand>
    );
  },
};
