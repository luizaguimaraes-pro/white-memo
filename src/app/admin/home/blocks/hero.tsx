'use client';

import {
  LuImage as ImageIcon,
  LuSearch as SearchIcon,
  LuArrowRight as ArrowRight,
  LuSparkles as Sparkles,
  LuType as Type,
  LuMousePointerClick as MousePointerClick,
  LuSlidersVertical as Sliders,
  LuLayers as Layers,
  LuPalette as Palette,
} from 'react-icons/lu';
import type { BlockDefinition } from './types';
import {
  AlignField,
  TextField,
  RichField,
  ImageUploadField,
  SelectField,
  BooleanField,
  FieldGroup,
  FocalPointControl,
  ColorField,
  ContrastWarning,
} from './fields';
import type {
  MemoriaConfig,
  HeroHeight,
  HeroOverlay,
  ImageFit,
  BannerContainer,
  BackgroundStyle,
  GradientDirection,
  TextColorMode,
} from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';
import { resolveSurface, contrastWarning } from '@/lib/brand/surface';

const DEGRADE_AUTO = {
  background:
    'linear-gradient(180deg, color-mix(in oklab, var(--t-action-primary-bg) 10%, var(--t-surface-page)) 0%, color-mix(in oklab, var(--t-accent-500, var(--t-action-primary-bg)) 5%, var(--t-surface-page)) 75%, var(--t-surface-page) 100%)',
};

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
  return (
    _ctx ?? {
      config: { institution: { name: 'Instituição', tagline: 'Descrição', organization: 'Organização' } } as MemoriaConfig,
      skin: { layout: { hero: 'banner' } } as SkinPreset,
    }
  );
}

export const heroBlock: BlockDefinition<'hero'> = {
  label: 'Hero (banner principal)',
  icon: ImageIcon,

  create: () => ({
    type: 'hero',
    title: '',
    subtitle: '',
    align: 'center',
    showBadge: true,
    height: 'medium',
    overlay: 'gradient',
    imageFit: 'cover',
    focalPoint: { x: 50, y: 50 },
    imageScale: 100,
    containerStyle: 'full',
  }),

  Editor: ({ section, onChange }) => (
    <div className="space-y-4">
      {/* 1. Estrutura de Texto e Identidade */}
      <FieldGroup title="Identidade e Textos" icon={Type} description="Títulos e assinatura institucional">
        <BooleanField
          label="Exibir Badge Superior"
          value={section.showBadge !== false}
          onChange={(showBadge) => onChange({ showBadge })}
        />

        {section.showBadge !== false && (
          <TextField
            label="Texto do Badge"
            value={section.badge}
            placeholder="Informe o texto do badge"
            help="Informe o texto da etiqueta institucional exibida acima do título."
            onChange={(badge) => onChange({ badge })}
          />
        )}

        <TextField
          label="Título Principal"
          value={section.title}
          placeholder="Informe o título principal"
          help="Informe o título de apresentação em destaque na página inicial."
          onChange={(title) => onChange({ title })}
        />

        <RichField
          label="Subtítulo / Descrição"
          value={section.subtitle}
          onChange={(subtitle) => onChange({ subtitle })}
        />
      </FieldGroup>

      {/* 2. Fundo da Superfície */}
      {(() => {
        const bg = section.background;
        const currentStyle: BackgroundStyle = bg?.style ?? (section.image?.src ? 'image' : 'auto');
        const textMode: TextColorMode = section.text?.textMode ?? 'auto';
        const warning = contrastWarning(bg, section.text);
        const tenantCtx = ctx();
        const swatches = Array.from(
          new Set(
            [
              tenantCtx.config.brand.primary,
              ...(tenantCtx.config.brand.secondary ? [tenantCtx.config.brand.secondary] : []),
              '#8B1E24',
              '#1E293B',
              '#0F172A',
              '#F0E0B0',
              '#F8FAFC',
              '#FFFFFF',
            ]
              .filter((c): c is string => typeof c === 'string' && Boolean(c.trim()))
              .map((c) => c.trim().toUpperCase()),
          ),
        );

        return (
          <FieldGroup title="Fundo da Superfície" icon={Palette} description="Cores, degradês, imagem e contraste de leitura">
            <SelectField<BackgroundStyle>
              label="Estilo de Fundo"
              value={currentStyle}
              onChange={(style) =>
                onChange({
                  background: {
                    ...section.background,
                    style,
                  },
                })
              }
              options={[
                { value: 'auto', label: 'Automático (Degradê de marca padrão)' },
                { value: 'solid', label: 'Cor sólida' },
                { value: 'gradient', label: 'Degradê' },
                { value: 'image', label: 'Imagem' },
              ]}
              help="Escolha o tratamento visual de fundo para esta seção."
            />

            {currentStyle === 'solid' && (
              <>
                <ColorField
                  label="Cor de Fundo"
                  value={bg?.color}
                  swatches={swatches}
                  onChange={(color) =>
                    onChange({
                      background: {
                        ...section.background,
                        style: 'solid',
                        color,
                      },
                    })
                  }
                  help="Selecione uma cor da paleta ou informe um valor hexadecimal."
                />
                <BooleanField
                  label="Brilho de Marca (Aurora Glow)"
                  value={bg?.glow ?? false}
                  onChange={(glow) =>
                    onChange({
                      background: {
                        ...section.background,
                        glow,
                      },
                    })
                  }
                  help="Efeito de iluminação difusa avermelhada baseado na cor institucional."
                />
                <BooleanField
                  label="Textura de Pontos"
                  value={bg?.texture !== false}
                  onChange={(texture) =>
                    onChange({
                      background: {
                        ...section.background,
                        texture,
                      },
                    })
                  }
                  help="Padrão geométrico suave pontilhado sobre a superfície."
                />
              </>
            )}

            {currentStyle === 'gradient' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ColorField
                    label="Cor Inicial"
                    value={bg?.color}
                    swatches={swatches}
                    onChange={(color) =>
                      onChange({
                        background: {
                          ...section.background,
                          style: 'gradient',
                          color,
                        },
                      })
                    }
                  />
                  <ColorField
                    label="Cor Final"
                    value={bg?.colorTo}
                    swatches={swatches}
                    onChange={(colorTo) =>
                      onChange({
                        background: {
                          ...section.background,
                          style: 'gradient',
                          colorTo,
                        },
                      })
                    }
                  />
                </div>
                <SelectField<GradientDirection>
                  label="Direção do Degradê"
                  value={bg?.direction ?? 'to-b'}
                  onChange={(direction) =>
                    onChange({
                      background: {
                        ...section.background,
                        style: 'gradient',
                        direction,
                      },
                    })
                  }
                  options={[
                    { value: 'to-b', label: '↓ Vertical (de cima para baixo)' },
                    { value: 'to-br', label: '↘ Diagonal (para o canto inferior direito)' },
                    { value: 'to-r', label: '→ Horizontal (da esquerda para a direita)' },
                    { value: 'to-tr', label: '↗ Diagonal (para o canto superior direito)' },
                  ]}
                />
                <BooleanField
                  label="Brilho de Marca (Aurora Glow)"
                  value={bg?.glow ?? false}
                  onChange={(glow) =>
                    onChange({
                      background: {
                        ...section.background,
                        glow,
                      },
                    })
                  }
                  help="Efeito de iluminação difusa avermelhada baseado na cor institucional."
                />
                <BooleanField
                  label="Textura de Pontos"
                  value={bg?.texture !== false}
                  onChange={(texture) =>
                    onChange({
                      background: {
                        ...section.background,
                        texture,
                      },
                    })
                  }
                />
              </>
            )}

            {(currentStyle === 'image' || Boolean(section.image?.src)) && (
              <>
                <ImageUploadField
                  label="Imagem de Fundo (Upload MinIO)"
                  value={section.image?.src}
                  subCategory="hero"
                  onChange={(src) =>
                    onChange({
                      image: src ? { src, alt: '' } : undefined,
                      ...(src ? { background: { ...section.background, style: 'image' } } : {}),
                    })
                  }
                />

                {section.image?.src && (
                  <>
                    <SelectField<ImageFit>
                      label="Ajuste no Container (Enquadramento)"
                      value={section.imageFit ?? 'cover'}
                      onChange={(imageFit) => onChange({ imageFit })}
                      options={[
                        { value: 'cover', label: 'Preencher Container (Cover - proporcional)' },
                        { value: 'contain', label: 'Ajustar ao Container (Contain - sem cortes)' },
                      ]}
                    />

                    <FocalPointControl
                      imageUrl={section.image?.src}
                      focalPoint={section.focalPoint}
                      imageScale={section.imageScale}
                      fitMode={section.imageFit ?? 'cover'}
                      onChangeFocalPoint={(focalPoint) => onChange({ focalPoint })}
                      onChangeScale={(imageScale) => onChange({ imageScale })}
                      onChangeFitMode={(imageFit) => onChange({ imageFit })}
                    />

                    <SelectField<HeroOverlay>
                      label="Contraste da Imagem (Overlay)"
                      value={section.overlay ?? 'gradient'}
                      onChange={(overlay) => onChange({ overlay })}
                      options={[
                        { value: 'none', label: 'Sem contraste (Original / Sem overlay)' },
                        { value: 'gradient', label: 'Gradiente Suave (Recomendado)' },
                        { value: 'subtle', label: 'Suave (40%)' },
                        { value: 'medium', label: 'Escurecimento Médio (60%)' },
                        { value: 'dark', label: 'Escurecimento Intenso (80%)' },
                      ]}
                    />
                  </>
                )}
              </>
            )}

            {/* Controle de Cor do Texto */}
            <SelectField<TextColorMode>
              label="Cor do Texto"
              value={textMode}
              onChange={(mode) =>
                onChange({
                  text: {
                    ...section.text,
                    textMode: mode,
                  },
                })
              }
              options={[
                { value: 'auto', label: 'Automático (calculado pelo contraste)' },
                { value: 'light', label: 'Claro (branco)' },
                { value: 'dark', label: 'Escuro (tinta)' },
                { value: 'custom', label: 'Cor livre personalizada' },
              ]}
              help="Garante leitura clara e contraste com o fundo escolhido."
            />

            {textMode === 'custom' && (
              <ColorField
                label="Cor Livre do Texto"
                value={section.text?.textColor}
                swatches={['#FFFFFF', '#F8FAFC', '#F0E0B0', '#111827', '#1E293B', '#8B1E24']}
                onChange={(textColor) =>
                  onChange({
                    text: {
                      ...section.text,
                      textColor,
                    },
                  })
                }
              />
            )}

            {warning && <ContrastWarning ratio={warning.ratio} message={warning.message} />}
          </FieldGroup>
        );
      })()}

      {/* 3. Ações e Botões (CTAs) */}
      <FieldGroup title="Botões de Ação (CTAs)" icon={MousePointerClick} description="Links de destaque no banner">
        {/* Botão Primário */}
        <div className="space-y-2.5 rounded-lg border border-line bg-surface p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-action text-[10px] font-bold text-on-action">
              1
            </span>
            <span>Botão Principal (Destaque)</span>
          </div>

          <TextField
            label="Texto do Botão"
            value={section.cta?.label}
            placeholder="Informe o texto do botão principal"
            help="Informe o rótulo da ação em destaque exibida no banner principal."
            onChange={(label) =>
              onChange({
                cta: label ? { label, href: section.cta?.href || '/busca' } : undefined,
              })
            }
          />

          {section.cta?.label && (
            <TextField
              label="Link de Destino"
              value={section.cta?.href}
              placeholder="Informe o link de destino"
              help="Informe a rota interna ou endereço de destino do botão principal."
              onChange={(href) =>
                onChange({
                  cta: { label: section.cta!.label, href: href || '/busca' },
                })
              }
            />
          )}
        </div>

        {/* Botão Secundário */}
        <div className="space-y-2.5 rounded-lg border border-line bg-surface p-3.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-line-strong text-[10px] font-bold text-ink">
              2
            </span>
            <span>Botão Secundário (Opcional)</span>
          </div>

          <TextField
            label="Texto do Botão"
            value={section.secondaryCta?.label}
            placeholder="Informe o texto do botão secundário"
            help="Informe o rótulo da ação secundária opcional."
            onChange={(label) =>
              onChange({
                secondaryCta: label
                  ? { label, href: section.secondaryCta?.href || '/colecoes' }
                  : undefined,
              })
            }
          />

          {section.secondaryCta?.label && (
            <TextField
              label="Link de Destino"
              value={section.secondaryCta?.href}
              placeholder="Informe o link de destino"
              help="Informe a rota interna ou endereço de destino do botão secundário."
              onChange={(href) =>
                onChange({
                  secondaryCta: {
                    label: section.secondaryCta!.label,
                    href: href || '/colecoes',
                  },
                })
              }
            />
          )}
        </div>
      </FieldGroup>

      {/* 4. Dimensões e Enquadramento do Banner */}
      <FieldGroup title="Aparência e Dimensões" icon={Layers} description="Enquadramento, altura e alinhamento do banner">
        <SelectField<BannerContainer>
          label="Estilo do Container"
          value={section.containerStyle ?? 'full'}
          onChange={(containerStyle) => onChange({ containerStyle })}
          options={[
            { value: 'full', label: 'Largura Total da Tela (Full-width)' },
            { value: 'boxed', label: 'Em Cartão / Caixa (Contido no Layout)' },
          ]}
        />

        <SelectField<HeroHeight>
          label="Altura do Banner"
          value={section.height ?? 'medium'}
          onChange={(height) => onChange({ height })}
          options={[
            { value: 'compact', label: 'Compacto (~360px)' },
            { value: 'medium', label: 'Médio / Editorial (~500px)' },
            { value: 'large', label: 'Grande (~600px)' },
            { value: 'fullscreen', label: 'Imersivo / Tela Cheia (~85vh)' },
          ]}
        />

        <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      </FieldGroup>

      {/* 5. Recursos Integrados (Pesquisa no Banner) */}
      <FieldGroup title="Recursos Embutidos" icon={Sliders} description="Barra de busca e facilidades">
        <BooleanField
          label="Barra de Pesquisa no Hero"
          value={Boolean(section.showSearch)}
          onChange={(showSearch) => onChange({ showSearch })}
        />

        {section.showSearch && (
          <TextField
            label="Placeholder do Campo de Busca"
            value={section.searchPlaceholder}
            placeholder="Pesquise por títulos, documentos, datas, locais…"
            onChange={(searchPlaceholder) => onChange({ searchPlaceholder })}
          />
        )}
      </FieldGroup>
    </div>
  ),

  Preview: ({ section }) => {
    const { skin } = ctx();
    const isCompact = section.height ? section.height === 'compact' : skin.layout.hero === 'compact';
    const isLarge = section.height === 'large';
    const isFullscreen = section.height ? section.height === 'fullscreen' : skin.layout.hero === 'full-bleed';
    const isBoxed = section.containerStyle === 'boxed';

    const centered = section.align === 'center' || (isFullscreen && section.align !== 'left');
    const hasImage = Boolean(section.image?.src);
    const surface = resolveSurface(section.background, section.text, { hasImage });

    const fitClass = section.imageFit === 'contain' ? 'object-contain' : 'object-cover';

    // Cálculo do ponto focal exato com suporte a presets legados
    const focalX = section.focalPoint?.x ?? (section.imagePosition === 'top' ? 50 : section.imagePosition === 'bottom' ? 50 : 50);
    const focalY = section.focalPoint?.y ?? (section.imagePosition === 'top' ? 0 : section.imagePosition === 'bottom' ? 100 : 50);
    const objectPosition = `${focalX}% ${focalY}%`;
    const imageTransform = section.imageScale && section.imageScale !== 100 ? `scale(${section.imageScale / 100})` : undefined;

    const overlayClass = (() => {
      switch (section.overlay) {
        case 'none':
          return 'bg-transparent';
        case 'subtle':
          return 'bg-black/40 backdrop-blur-[1px]';
        case 'medium':
          return 'bg-black/60 backdrop-blur-[2px]';
        case 'dark':
          return 'bg-black/80 backdrop-blur-[2px]';
        case 'gradient':
          return 'bg-gradient-to-t from-black/95 via-black/60 to-black/35 backdrop-blur-[1.5px]';
        default:
          return 'bg-ink/75 backdrop-blur-[2px]';
      }
    })();

    const paddingClass = isFullscreen
      ? 'min-h-[70vh] py-20 flex flex-col justify-center'
      : isLarge
      ? 'min-h-[540px] py-20'
      : isCompact
      ? 'min-h-[300px] py-10'
      : 'min-h-[440px] py-16';

    const badgeText = section.showBadge === false ? null : (section.badge?.trim() || null);
    const titleText = section.title?.trim() || null;
    const subtitleText = section.subtitle?.trim() || null;

    const bannerPreview = (
      <section
        className={`relative isolate overflow-hidden transition-all ${
          isBoxed
            ? `rounded-2xl border border-line-subtle shadow-md ${paddingClass}`
            : `border-b border-line-subtle ${paddingClass}`
        }`}
        style={
          {
            ...(!hasImage
              ? surface.background
                ? { background: surface.background }
                : DEGRADE_AUTO
              : undefined),
            '--surface-ink': surface.ink,
            '--surface-ink-muted': surface.inkMuted,
            '--surface-line': surface.line,
          } as React.CSSProperties
        }
      >
        {hasImage ? (
          <>
            {section.imageFit === 'contain' && (
              <div
                aria-hidden
                className="absolute inset-0 -z-30 size-full bg-cover bg-center blur-2xl opacity-40 scale-110"
                style={{ backgroundImage: `url(${section.image!.src})` }}
              />
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={section.image!.src}
              alt=""
              aria-hidden
              style={{ objectPosition, transform: imageTransform }}
              className={`absolute inset-0 -z-20 size-full ${fitClass} transition-transform duration-150`}
            />
            <div aria-hidden className={`absolute inset-0 -z-10 ${overlayClass}`} />
          </>
        ) : (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            {(section.background?.glow ?? (!section.background?.style || section.background.style === 'auto')) && (
              <div
                className="absolute -top-28 left-1/2 -translate-x-1/2 h-[450px] w-[850px] max-w-full rounded-full blur-3xl opacity-35"
                style={{
                  background:
                    'radial-gradient(ellipse at center, var(--t-action-primary-bg) 0%, var(--t-accent-500, var(--t-action-primary-bg)) 45%, transparent 80%)',
                }}
              />
            )}
            {(section.background?.texture ?? true) && (
              <div
                className="absolute inset-0 opacity-[0.035]"
                style={{
                  backgroundImage: 'radial-gradient(var(--t-text-primary) 1.2px, transparent 1.2px)',
                  backgroundSize: '24px 24px',
                }}
              />
            )}
          </div>
        )}

        <div className={`container-memo relative z-10 ${centered ? 'flex flex-col items-center text-center' : ''}`}>
          {/* Badge */}
          {badgeText && (
            <span
              className={`mb-4 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur border border-[color:var(--surface-line)] shadow-xs ${
                surface.onDark
                  ? 'bg-black/40 text-[color:var(--surface-ink)]'
                  : 'bg-raised/85 text-[color:var(--surface-ink-muted)]'
              }`}
            >
              <span
                aria-hidden
                className={`size-1.5 rounded-full ${surface.onDark ? 'bg-white' : 'bg-action shadow-[0_0_8px_var(--t-action-primary-bg)]'}`}
              />
              <span>{badgeText}</span>
            </span>
          )}

          {/* Título */}
          {titleText && (
            <h1
              className={`font-display font-black tracking-tight text-balance text-[color:var(--surface-ink)] ${isFullscreen ? 'text-4xl md:text-6xl max-w-4xl' : isCompact ? 'text-3xl max-w-3xl' : 'text-4xl md:text-5xl max-w-4xl'}`}
            >
              {titleText}
            </h1>
          )}

          {/* Subtítulo */}
          {subtitleText && (
            <div
              className={`mt-4 text-base leading-relaxed text-[color:var(--surface-ink-muted)] ${surface.onDark ? 'prose-invert' : ''} ${
                isFullscreen ? 'max-w-3xl' : 'max-w-2xl'
              } prose prose-sm sm:prose-base max-w-none prose-p:my-1`}
              dangerouslySetInnerHTML={{ __html: subtitleText }}
            />
          )}

          {/* Busca Embutida na Prévia */}
          {section.showSearch && (
            <div className={`mt-6 w-full ${centered ? 'mx-auto max-w-xl' : 'max-w-xl'}`}>
              <div
                className={`flex items-center gap-2.5 rounded-2xl p-2.5 backdrop-blur-md shadow-sm border ${
                  surface.onDark ? 'bg-white/15 border-white/25 text-white' : 'bg-surface border-[color:var(--surface-line)] text-ink'
                }`}
              >
                <SearchIcon size={18} className="text-ink-muted ml-2 shrink-0" />
                <span className="text-xs text-ink-muted truncate">
                  {section.searchPlaceholder || 'Pesquise por títulos, documentos, datas…'}
                </span>
              </div>
            </div>
          )}

          {/* CTAs */}
          {(section.cta || section.secondaryCta) && (
            <div className={`mt-6 flex flex-wrap items-center gap-3 ${centered ? 'justify-center' : 'justify-start'}`}>
              {section.cta && (
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold tracking-wide shadow-md ${
                    surface.onDark ? 'bg-white text-ink' : 'bg-action text-on-action'
                  }`}
                >
                  <span>{section.cta.label}</span>
                  <ArrowRight size={14} />
                </div>
              )}

              {section.secondaryCta && (
                <div
                  className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-bold tracking-wide border ${
                    surface.onDark
                      ? 'border border-[color:var(--surface-line)] bg-black/30 text-[color:var(--surface-ink)]'
                      : 'border border-[color:var(--surface-line)] bg-surface text-[color:var(--surface-ink)]'
                  }`}
                >
                  <span>{section.secondaryCta.label}</span>
                  <Sparkles size={13} className="text-action" />
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    );

    if (isBoxed) {
      return <div className="container-memo my-4">{bannerPreview}</div>;
    }

    return bannerPreview;
  },
};
