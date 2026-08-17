'use client';

import { Image as ImageIcon } from 'lucide-react';
import type { BlockDefinition } from './types';
import { AlignField, TextField, AreaField, ImageUploadField } from './fields';
import type { MemoriaConfig } from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';

/**
 * Contexto do tenant injetado pelo Server Component pai.
 * Como este módulo é 'use client', não pode importar o tenant resolver.
 */
export interface HeroBlockContext {
  config: MemoriaConfig;
  skin: SkinPreset;
}

let _ctx: HeroBlockContext | null = null;

/** Chamado pelo Server Component antes de renderizar o HomeEditor. */
export function setHeroBlockContext(ctx: HeroBlockContext) {
  _ctx = ctx;
}

function ctx(): HeroBlockContext {
  // Fallback seguro: se o contexto não foi injetado, usa defaults.
  return _ctx ?? {
    config: { institution: { name: 'Instituição', tagline: 'Descrição', organization: 'Organização' } } as MemoriaConfig,
    skin: { layout: { hero: 'banner' } } as SkinPreset,
  };
}

export const heroBlock: BlockDefinition<'hero'> = {
  label: 'Hero (banner principal)',
  icon: ImageIcon,

  create: () => ({ type: 'hero', title: 'Novo banner principal', align: 'center' }),

  Editor: ({ section, onChange }) => (
    <>
      <TextField
        label="Título"
        value={section.title}
        onChange={(title) => onChange({ title })}
        help={`Em branco, usa o nome da instituição: "${ctx().config.institution.name}".`}
      />
      <AreaField
        label="Subtítulo"
        value={section.subtitle}
        onChange={(subtitle) => onChange({ subtitle })}
        help={`Em branco, usa a assinatura: "${ctx().config.institution.tagline}".`}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      <ImageUploadField
        label="Imagem de fundo (Upload)"
        value={section.image?.src}
        onChange={(src) => onChange({ image: src ? { src, alt: '' } : undefined })}
        help="O arquivo é armazenado na pasta home/ no MinIO e registrado no banco de dados."
      />
    </>
  ),

  Preview: ({ section }) => {
    const { config, skin } = ctx();
    const fullBleed = skin.layout.hero === 'full-bleed';
    const compact = skin.layout.hero === 'compact';
    const centered = section.align === 'center' || (fullBleed && section.align !== 'left');
    const hasImage = Boolean(section.image?.src);

    return (
      <section
        className={
          fullBleed
            ? 'relative isolate flex min-h-[60vh] flex-col justify-center overflow-hidden border-b border-line-subtle py-20'
            : `relative isolate overflow-hidden border-b border-line-subtle ${compact ? 'py-12' : 'py-20 md:py-24'}`
        }
      >
        {hasImage && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={section.image!.src}
              alt=""
              aria-hidden
              className="absolute inset-0 -z-20 size-full object-cover"
            />
            <div aria-hidden className="absolute inset-0 -z-10 bg-ink/70" />
          </>
        )}

        <div className={`container-memo ${centered ? 'flex flex-col items-center text-center' : ''}`}>
          <span
            className={`mb-6 inline-flex items-center gap-2 rounded-pill px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur ${
              hasImage
                ? 'border border-white/20 bg-black/40 text-white'
                : 'border border-line-subtle bg-raised/70 text-ink-2'
            }`}
          >
            <span aria-hidden className={`size-1.5 rounded-pill ${hasImage ? 'bg-white' : 'bg-accent'}`} />
            {config.institution.organization}
          </span>

          <h1
            className={`font-display font-extrabold tracking-tight text-balance ${
              hasImage ? 'text-white' : ''
            } ${fullBleed ? 'text-5xl md:text-7xl lg:max-w-4xl' : compact ? 'text-3xl' : 'text-5xl md:text-6xl'}`}
          >
            {section.title || config.institution.name}
          </h1>

          {(section.subtitle || config.institution.tagline) && (
            <p
              className={`mt-6 text-lg leading-relaxed ${hasImage ? 'text-white/90' : 'text-ink-2'} ${
                fullBleed ? 'max-w-3xl md:text-xl' : 'max-w-2xl'
              }`}
            >
              {section.subtitle || config.institution.tagline}
            </p>
          )}

          {section.cta && (
            <div
              className={`mt-8 inline-flex items-center rounded-pill px-8 py-4 text-sm font-semibold tracking-wide shadow-raised ${
                hasImage ? 'bg-white text-ink' : 'bg-action text-on-action'
              }`}
            >
              {section.cta.label}
            </div>
          )}
        </div>
      </section>
    );
  },
};

