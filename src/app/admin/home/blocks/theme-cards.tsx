import type React from 'react';
import {
  LuLayers as Layers,
  LuPlus as Plus,
  LuTrash2 as Trash2,
  LuArrowUp as ArrowUp,
  LuArrowDown as ArrowDown,
  LuPalette as Palette,
  LuType as Type,
  LuImage as ImageIcon,
  LuExternalLink as LinkIcon,
} from 'react-icons/lu';
import type {
  ThemeCard,
  BackgroundStyle,
  GradientDirection,
  TextColorMode,
  ThemeCardImageLayout,
  ThemeCardImageWidth,
  ThemeCardImageAlign,
  ThemeCardMobileLayout,
} from '@/lib/brand/contract';
import type { BlockDefinition } from './types';
import {
  TextField,
  RichField,
  AlignField,
  SelectField,
  BooleanField,
  ColorField,
  ContrastWarning,
  ImageUploadField,
  SliderField,
  SectionBadgeFields,
} from './fields';
import { ThemeCards } from '@/components/home/sections/theme-cards';
import { contrastWarning } from '@/lib/brand/surface';

/**
 * Bloco de Cartões Temáticos no editor da home.
 */
export const themeCardsBlock: BlockDefinition<'theme-cards'> = {
  label: 'Cartões temáticos',
  icon: Layers,

  create: () => ({
    type: 'theme-cards',
    title: 'Eixos Temáticos',
    columns: 2,
    display: 'grid',
    cards: [
      {
        badge: 'Eixo 1',
        title: 'Memória e Sociedade',
        description: 'Explore documentos e registros que contam a história da participação social.',
        background: { style: 'solid', color: '#8B1E24' },
        text: { textMode: 'auto' },
        button: { label: 'Conhecer acervo', href: '/busca' },
        clickable: true,
      },
      {
        badge: 'Eixo 2',
        title: 'Democracia e Cidadania',
        description: 'Fotografias, depoimentos e marcos da construção democrática.',
        background: { style: 'solid', color: '#1E293B' },
        text: { textMode: 'auto' },
        button: { label: 'Acessar registros', href: '/busca' },
        clickable: true,
      },
    ],
  }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={['Eixos', 'Temas', 'Explorar', 'Acervo']}
        onChange={(patch) => onChange(patch)}
      />
      <TextField
        label="Título da Seção"
        value={section.title}
        placeholder="Informe o título da seção"
        onChange={(title) => onChange({ title })}
      />
      <RichField
        label="Descrição da Seção"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      <SelectField<'grid' | 'carousel'>
        label="Modo de Exibição"
        value={section.display ?? 'grid'}
        onChange={(display) => onChange({ display })}
        options={[
          { value: 'grid', label: 'Grade (Grid)' },
          { value: 'carousel', label: 'Carrossel (Horizontal)' },
        ]}
      />
      <SelectField<'2' | '3' | '4'>
        label={section.display === 'carousel' ? 'Itens visíveis por vez' : 'Colunas por linha'}
        value={String(section.columns ?? 2) as '2' | '3' | '4'}
        onChange={(v) => onChange({ columns: Number(v) as 2 | 3 | 4 })}
        options={[
          { value: '2', label: '2 cartões por linha' },
          { value: '3', label: '3 cartões por linha' },
          { value: '4', label: '4 cartões por linha' },
        ]}
      />
      <ThemeCardsListEditor
        cards={section.cards || []}
        onChange={(cards) => onChange({ cards })}
      />
    </>
  ),

  Preview: ({ section }) => {
    if (!section.cards || section.cards.length === 0) {
      return (
        <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-line bg-surface-2 p-4 text-xs text-ink-muted">
          Nenhum cartão temático configurado ainda.
        </div>
      );
    }
    return <ThemeCards section={section} />;
  },
};

function ThemeCardsListEditor({
  cards,
  onChange,
}: {
  cards: ThemeCard[];
  onChange: (cards: ThemeCard[]) => void;
}) {
  function patch(index: number, changes: Partial<ThemeCard>) {
    onChange(cards.map((card, i) => (i === index ? { ...card, ...changes } : card)));
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= cards.length) return;
    const next = [...cards];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="rounded-md border border-line-subtle bg-surface p-3">
      <label className="mb-2 block text-xs font-semibold text-ink-2">
        Cartões Temáticos {cards.length > 0 && <span className="text-ink-muted">({cards.length})</span>}
      </label>

      {cards.length === 0 && (
        <p className="mb-2 text-[10px] text-ink-muted">
          Nenhum cartão cadastrado. Adicione pelo menos um para o bloco aparecer no site.
        </p>
      )}

      <ul className="flex flex-col gap-4">
        {cards.map((card, index) => {
          const bgStyle: BackgroundStyle = card.background?.style ?? 'solid';
          const textMode: TextColorMode = card.text?.textMode ?? 'auto';
          const warning = contrastWarning(card.background, card.text);

          return (
            <li
              key={index}
              className="rounded-lg border border-line-subtle bg-surface-2 p-3.5 shadow-xs"
            >
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-line-subtle pb-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
                  <span className="size-2 rounded-full bg-action" />
                  Cartão {index + 1}: {card.title || 'Sem título'}
                </span>
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label="Mover para cima"
                    className="rounded-sm p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === cards.length - 1}
                    aria-label="Mover para baixo"
                    className="rounded-sm p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(cards.filter((_, i) => i !== index))}
                    aria-label="Remover cartão"
                    className="rounded-sm p-1 text-danger-ink hover:bg-danger"
                  >
                    <Trash2 size={12} />
                  </button>
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {/* 1. Conteúdo */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      Textos & Rótulos
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <TextField
                      label="Selo (etiqueta)"
                      value={card.badge}
                      placeholder="Ex: Eixo 1"
                      onChange={(badge) => patch(index, { badge })}
                    />
                    <BooleanField
                      label="Exibir selo"
                      value={card.showBadge ?? true}
                      onChange={(showBadge) => patch(index, { showBadge })}
                    />
                  </div>
                  <TextField
                    label="Título"
                    value={card.title}
                    placeholder="Título de destaque"
                    onChange={(title) => patch(index, { title })}
                  />
                  <TextField
                    label="Descrição"
                    value={card.description}
                    placeholder="Resumo ou descrição do eixo"
                    onChange={(description) => patch(index, { description })}
                  />
                </div>

                {/* 2. Botão e Destino */}
                <div className="space-y-2 border-t border-line-subtle pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                    <LinkIcon size={11} /> Destino & Botão
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <TextField
                      label="Rótulo do Botão"
                      value={card.button?.label}
                      placeholder="Ex: Conhecer acervo"
                      onChange={(label) =>
                        patch(index, {
                          button: {
                            label,
                            href: card.button?.href ?? '',
                            external: card.button?.external,
                            variant: card.button?.variant,
                          },
                        })
                      }
                    />
                    <TextField
                      label="Destino (URL ou rota)"
                      value={card.button?.href}
                      placeholder="Ex: /g/memorias ou https://"
                      onChange={(href) =>
                        patch(index, {
                          button: {
                            href,
                            label: card.button?.label ?? 'Acessar',
                            external: card.button?.external,
                            variant: card.button?.variant,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <SelectField<'auto' | 'solid' | 'outline' | 'subtle'>
                      label="Estilo do Botão"
                      value={card.button?.variant ?? 'auto'}
                      onChange={(variant) =>
                        patch(index, {
                          button: {
                            href: card.button?.href ?? '',
                            label: card.button?.label ?? 'Acessar',
                            external: card.button?.external,
                            variant,
                          },
                        })
                      }
                      options={[
                        { value: 'auto', label: 'Automático' },
                        { value: 'solid', label: 'Sólido (alto contraste)' },
                        { value: 'outline', label: 'Contorno em destaque' },
                        { value: 'subtle', label: 'Translúcido (vidro)' },
                      ]}
                    />
                    <BooleanField
                      label="Abrir em nova aba"
                      value={card.button?.external ?? false}
                      onChange={(external) =>
                        patch(index, {
                          button: {
                            href: card.button?.href ?? '',
                            label: card.button?.label ?? 'Acessar',
                            external,
                            variant: card.button?.variant,
                          },
                        })
                      }
                    />
                  </div>
                  <BooleanField
                    label="Cartão inteiro clicável"
                    value={card.clickable ?? true}
                    onChange={(clickable) => patch(index, { clickable })}
                  />
                </div>

                {/* 3. Fundo da Superfície */}
                <div className="space-y-2 border-t border-line-subtle pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                    <Palette size={11} /> Fundo da Superfície
                  </span>
                  <SelectField<BackgroundStyle>
                    label="Estilo do Fundo"
                    value={bgStyle}
                    onChange={(style) =>
                      patch(index, {
                        background: {
                          ...card.background,
                          style,
                        },
                      })
                    }
                    options={[
                      { value: 'solid', label: 'Cor sólida' },
                      { value: 'gradient', label: 'Degradê' },
                      { value: 'auto', label: 'Padrão da plataforma' },
                    ]}
                  />

                  {bgStyle === 'solid' && (
                    <ColorField
                      label="Cor do Fundo"
                      value={card.background?.color ?? '#8B1E24'}
                      onChange={(color) =>
                        patch(index, {
                          background: {
                            ...card.background,
                            style: 'solid',
                            color: color ?? '#8B1E24',
                          },
                        })
                      }
                    />
                  )}

                  {bgStyle === 'gradient' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <ColorField
                          label="Cor Inicial"
                          value={card.background?.color ?? '#8B1E24'}
                          onChange={(color) =>
                            patch(index, {
                              background: {
                                ...card.background,
                                style: 'gradient',
                                color: color ?? '#8B1E24',
                              },
                            })
                          }
                        />
                        <ColorField
                          label="Cor Final"
                          value={card.background?.colorTo ?? '#1E293B'}
                          onChange={(colorTo) =>
                            patch(index, {
                              background: {
                                ...card.background,
                                style: 'gradient',
                                colorTo: colorTo ?? '#1E293B',
                              },
                            })
                          }
                        />
                      </div>
                      <SelectField<GradientDirection>
                        label="Direção do Degradê"
                        value={card.background?.direction ?? 'to-br'}
                        onChange={(direction) =>
                          patch(index, {
                            background: {
                              ...card.background,
                              direction,
                            },
                          })
                        }
                        options={[
                          { value: 'to-b', label: 'Vertical (↓)' },
                          { value: 'to-br', label: 'Diagonal (↘)' },
                          { value: 'to-r', label: 'Horizontal (→)' },
                          { value: 'to-tr', label: 'Diagonal invertida (↗)' },
                        ]}
                      />
                    </div>
                  )}
                </div>

                {/* 4. Cores do Texto & Contraste */}
                <div className="space-y-2 border-t border-line-subtle pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                    <Type size={11} /> Cor do Texto & Contraste
                  </span>
                  <SelectField<TextColorMode>
                    label="Modo de Cor do Texto"
                    value={textMode}
                    onChange={(mode) =>
                      patch(index, {
                        text: {
                          ...card.text,
                          textMode: mode,
                        },
                      })
                    }
                    options={[
                      { value: 'auto', label: 'Automático (contraste ideal)' },
                      { value: 'light', label: 'Sempre claro' },
                      { value: 'dark', label: 'Sempre escuro' },
                      { value: 'custom', label: 'Personalizado' },
                    ]}
                  />

                  {textMode === 'custom' && (
                    <ColorField
                      label="Cor Personalizada do Texto"
                      value={card.text?.textColor ?? '#FFFFFF'}
                      onChange={(textColor) =>
                        patch(index, {
                          text: {
                            ...card.text,
                            textMode: 'custom',
                            textColor: textColor ?? '#FFFFFF',
                          },
                        })
                      }
                    />
                  )}

                  <ContrastWarning
                    ratio={warning?.ratio ?? 21}
                    message={warning?.message ?? ''}
                  />
                </div>

                {/* 5. Ilustração & Imagem do Cartão */}
                <div className="space-y-3 border-t border-line-subtle pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted flex items-center gap-1">
                    <ImageIcon size={11} /> Ilustração & Imagem do Cartão
                  </span>
                  <ImageUploadField
                    label="Arte / Imagem de destaque"
                    value={card.illustration?.src}
                    subCategory="cartoes"
                    onChange={(src) =>
                      patch(index, {
                        illustration: src ? { src, alt: card.illustration?.alt ?? '' } : undefined,
                      })
                    }
                  />

                  {card.illustration?.src && (
                    <div className="space-y-2.5">
                      {(() => {
                        const currentLayout: ThemeCardImageLayout = card.imageLayout ?? 'side';
                        return (
                          <>
                            <SelectField<ThemeCardImageLayout>
                              label="Disposição da Imagem"
                              value={currentLayout}
                              onChange={(imageLayout) => patch(index, { imageLayout })}
                              options={[
                                { value: 'side', label: 'Ao lado do texto' },
                                { value: 'top', label: 'No topo (destaque acima do texto)' },
                                { value: 'bottom', label: 'No rodapé (abaixo do texto)' },
                                { value: 'overlay', label: 'Sobreposta (marca d’água no fundo)' },
                              ]}
                            />

                            {currentLayout === 'side' ? (
                              <>
                                <SelectField<ThemeCardMobileLayout>
                                  label="Comportamento no Celular (Mobile)"
                                  value={card.mobileLayout ?? 'side'}
                                  onChange={(mobileLayout) => patch(index, { mobileLayout })}
                                  options={[
                                    { value: 'side', label: 'Manter lado a lado no celular (com selo no topo)' },
                                    { value: 'stack', label: 'Empilhar no topo no celular' },
                                  ]}
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <SelectField<'right' | 'left'>
                                    label="Posição Lateral"
                                    value={card.illustrationPosition === 'left' ? 'left' : 'right'}
                                    onChange={(illustrationPosition) => patch(index, { illustrationPosition })}
                                    options={[
                                      { value: 'right', label: 'Direita →' },
                                      { value: 'left', label: '← Esquerda' },
                                    ]}
                                  />
                                  <SelectField<ThemeCardImageWidth>
                                    label="Largura da Imagem"
                                    value={card.imageWidth ?? 'md'}
                                    onChange={(imageWidth) => patch(index, { imageWidth })}
                                    options={[
                                      { value: 'sm', label: 'Compacta (24%)' },
                                      { value: 'md', label: 'Média (32%)' },
                                      { value: 'lg', label: 'Ampla / Grande (40%)' },
                                      { value: 'xl', label: 'Grande destaque (46%)' },
                                    ]}
                                  />
                                </div>
                                <SelectField<ThemeCardImageAlign>
                                  label="Alinhamento Vertical"
                                  value={card.imageAlign ?? 'start'}
                                  onChange={(imageAlign) => patch(index, { imageAlign })}
                                  options={[
                                    { value: 'start', label: 'Topo (alinhado ao título)' },
                                    { value: 'center', label: 'Centro vertical' },
                                  ]}
                                />
                              </>
                            ) : currentLayout === 'top' || currentLayout === 'bottom' ? (
                              <SelectField<ThemeCardImageWidth>
                                label="Tamanho da Imagem"
                                value={card.imageWidth ?? 'md'}
                                onChange={(imageWidth) => patch(index, { imageWidth })}
                                options={[
                                  { value: 'sm', label: 'Compacta' },
                                  { value: 'md', label: 'Média (padrão)' },
                                  { value: 'lg', label: 'Grande' },
                                  { value: 'xl', label: 'Extra grande' },
                                ]}
                              />
                            ) : currentLayout === 'overlay' ? (
                              <SelectField<'right' | 'left' | 'bottom-right'>
                                label="Posição da Marca d'água"
                                value={card.illustrationPosition ?? 'right'}
                                onChange={(illustrationPosition) => patch(index, { illustrationPosition })}
                                options={[
                                  { value: 'right', label: 'Direita (centro)' },
                                  { value: 'bottom-right', label: 'Canto inferior direito' },
                                  { value: 'left', label: 'Esquerda' },
                                ]}
                              />
                            ) : null}

                            <SliderField
                              label="Opacidade da Imagem"
                              value={card.illustrationOpacity ?? 100}
                              min={0}
                              max={100}
                              step={5}
                              onChange={(illustrationOpacity) => patch(index, { illustrationOpacity })}
                              ticks={{
                                minLabel: '0%',
                                midLabel: '50%',
                                maxLabel: '100%',
                              }}
                            />
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() =>
          onChange([
            ...cards,
            {
              title: `Novo Eixo ${cards.length + 1}`,
              description: 'Breve descrição sobre o conteúdo deste eixo.',
              badge: `Eixo ${cards.length + 1}`,
              background: { style: 'solid', color: '#1E293B' },
              text: { textMode: 'auto' },
              button: { label: 'Acessar', href: '/busca' },
              clickable: true,
            },
          ])
        }
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-sm border border-dashed border-line py-2 text-xs font-semibold text-ink-2 hover:bg-surface-2 cursor-pointer transition-colors"
      >
        <Plus size={13} />
        Acrescentar cartão temático
      </button>
    </div>
  );
}
