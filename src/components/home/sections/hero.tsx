import Link from 'next/link';
import { getTenantConfig, getTenantSkin } from '@/lib/brand/tenant';
import type { SectionComponent } from '@/components/home/types';

/**
 * Hero. A estrutura vem da skin — full-bleed, banner ou compacto —, o conteúdo
 * vem da configuração, e o texto cai para o nome e o tagline da instituição
 * quando a seção não traz os seus. Uma home nunca abre vazia.
 */
export const Hero: SectionComponent<'hero'> = async ({ section }) => {
  const config = await getTenantConfig();
  const skin = await getTenantSkin();
  const fullBleed = skin.layout.hero === 'full-bleed';
  const compact = skin.layout.hero === 'compact';
  
  const alignCenter = section.align === 'center' || (fullBleed && section.align !== 'left');
  const hasImage = Boolean(section.image?.src);

  return (
    <section
      id={section.id}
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
            className="absolute inset-0 -z-20 size-full object-cover"
            aria-hidden
          />
          <div aria-hidden className="absolute inset-0 -z-10 bg-ink/70" />
        </>
      )}

      <div className={`container-memo ${alignCenter ? 'flex flex-col items-center text-center' : ''}`}>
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
          } ${
            fullBleed ? 'text-5xl md:text-7xl lg:max-w-4xl' : compact ? 'text-3xl' : 'text-5xl md:text-6xl'
          }`}
        >
          {section.title ?? config.institution.name}
        </h1>

        {(section.subtitle ?? config.institution.tagline) && (
          <p
            className={`mt-6 text-lg leading-relaxed ${
              hasImage ? 'text-white/90' : 'text-ink-2'
            } ${fullBleed ? 'max-w-3xl md:text-xl' : 'max-w-2xl'}`}
          >
            {section.subtitle ?? config.institution.tagline}
          </p>
        )}

        {section.cta && (
          <Link
            href={section.cta.href}
            className={`mt-8 inline-flex items-center rounded-pill px-8 py-4 text-sm font-semibold tracking-wide shadow-raised transition-all hover:scale-105 ${
              hasImage
                ? 'bg-white text-ink hover:bg-white/90'
                : 'bg-action text-on-action hover:bg-action-hover'
            }`}
          >
            {section.cta.label}
          </Link>
        )}
      </div>
    </section>
  );
};
