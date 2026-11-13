'use client';

import { useEffect, useState } from 'react';
import {
  LuArrowDown as ArrowDown,
  LuArrowUp as ArrowUp,
  LuClock as Clock,
  LuLayoutGrid as LayoutGrid,
  LuList as List,
  LuPlus as Plus,
  LuRows3 as Rows3,
  LuSparkles as Sparkles,
  LuTrash2 as Trash2,
} from 'react-icons/lu';
import type { HighlightCard } from '@/lib/brand/contract';
import type { BlockDefinition } from './types';
import {
  AlignField,
  NumberField,
  RichField,
  SelectField,
  TextField,
  ImageUploadField,
  SectionBadgeFields,
  SectionActionFields,
} from './fields';
import { CardGridPreview, PreviewBand, PreviewHeading, PreviewMissing } from './previews';
import { CollectionsPicker, GroupPicker } from './pickers';
import { getFeaturedCollectionsPreview, getGroupCollectionsPreview } from '../actions';

/**
 * Componente que carrega a prévia real das coleções (fixadas ou em destaque).
 */
function FeaturedCollectionsPreview({
  section,
}: {
  section: {
    title?: string;
    description?: string;
    align?: 'left' | 'center' | 'right';
    action?: { label: string; href: string };
    badge?: string;
    showBadge?: boolean;
    badgeIcon?: import('@/lib/brand/contract').SectionBadgeIcon;
    badgeVariant?: import('@/lib/brand/contract').SectionBadgeVariant;
    badgeHref?: string;
    limit?: number;
    columns?: number;
    display?: 'grid' | 'carousel';
    cardStyle?: 'card' | 'cover-only';
    slugs?: string[];
  };
}) {
  const [cards, setCards] = useState<Array<{
    title: string;
    description?: string;
    href?: string;
    image?: { src: string; alt?: string };
    itemsCount?: number;
    eyebrow?: string;
  }> | null>(null);

  useEffect(() => {
    let active = true;
    getFeaturedCollectionsPreview(section.slugs, section.limit ?? 6)
      .then((cols) => {
        if (!active) return;
        setCards(
          cols.map((c) => ({
            title: c.title,
            description: c.description ?? undefined,
            href: `/c/${c.slug}`,
            image: c.coverUrl ? { src: c.coverUrl, alt: c.title } : undefined,
            itemsCount: c._count?.items ?? 0,
            eyebrow: c.eyebrow ?? undefined,
          })),
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [section.slugs, section.limit]);

  return (
    <PreviewBand>
      <PreviewHeading
        title={section.title}
        badge={section.badge}
        showBadge={section.showBadge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        description={section.description}
        align={section.align}
        action={section.action}
      />
      <CardGridPreview
        count={section.limit ?? 4}
        columns={section.columns}
        display={section.display}
        cardStyle={section.cardStyle}
        customCards={cards ?? undefined}
      />
    </PreviewBand>
  );
}

/**
 * Blocos alimentados pelo acervo.
 *
 * A prévia mostra esqueleto, não conteúdo: o que preenche estas seções vem do
 * banco por componente de servidor, e trazer isso para o editor levaria o
 * Prisma para o pacote do navegador. O que o curador confere aqui é o
 * enquadramento — título, alinhamento, quantidade —, não o acervo.
 */

function columnsField<C extends number>(
  value: C | undefined,
  onChange: (columns: C) => void,
  include5And6 = false,
) {
  const options = [
    { value: '2', label: '2 colunas' },
    { value: '3', label: '3 colunas' },
    { value: '4', label: '4 colunas' },
    ...(include5And6
      ? [
          { value: '5', label: '5 colunas' },
          { value: '6', label: '6 colunas' },
        ]
      : []),
  ];
  return (
    <SelectField
      label="Colunas"
      value={String(value ?? 4)}
      onChange={(v) => onChange(Number(v) as C)}
      options={options}
    />
  );
}

export const featuredCollectionsBlock: BlockDefinition<'featured-collections'> = {
  label: 'Grade de coleções',
  icon: LayoutGrid,
  create: () => ({ type: 'featured-collections', title: 'Destaques', display: 'grid' }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={['Coleções', 'Acervo Temático', 'Explorar', 'Em Destaque']}
        onChange={(patch) => onChange(patch)}
      />
      <TextField label="Título" value={section.title} onChange={(title) => onChange({ title })} />
      <RichField
        label="Descrição"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      <SectionActionFields
        action={section.action}
        onChange={(action) => onChange({ action })}
        defaultLabelPlaceholder="Ex: Ver vídeos das Homenagens"
        defaultHrefPlaceholder="Ex: /#homenagens"
        help="Botão de ação (CTA) exibido abaixo do título e descrição da seção."
      />
      <SelectField<'card' | 'cover-only'>
        label="Estilo dos Itens"
        value={section.cardStyle ?? 'card'}
        onChange={(cardStyle) => onChange({ cardStyle })}
        options={[
          { value: 'card', label: 'Cartão padrão' },
          { value: 'cover-only', label: 'Apenas capa' },
        ]}
      />
      <SelectField<'grid' | 'carousel'>
        label="Modo de Exibição"
        value={section.display ?? 'grid'}
        onChange={(display) => onChange({ display })}
        options={[
          { value: 'grid', label: 'Grade' },
          { value: 'carousel', label: 'Carrossel' },
        ]}
      />
      <NumberField
        label="Quantidade"
        value={section.limit}
        onChange={(limit) => onChange({ limit })}
        help="Em branco, usa o padrão da seção."
      />
      {columnsField(section.columns, (columns) => onChange({ columns }), true)}
      <CollectionsPicker
        slugs={section.slugs ?? []}
        onChange={(slugs) => onChange({ slugs: slugs?.length ? slugs : undefined })}
      />
    </>
  ),

  Preview: ({ section }) => <FeaturedCollectionsPreview section={section} />,
};

export const groupShowcaseBlock: BlockDefinition<'group-showcase'> = {
  label: 'Vitrine de um grupo',
  icon: Sparkles,
  create: () => ({ type: 'group-showcase', title: 'Nova vitrine', groupSlug: '', display: 'grid' }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={['Grupo', 'Temas', 'Destaque']}
        onChange={(patch) => onChange(patch)}
      />
      <TextField label="Título" value={section.title} onChange={(title) => onChange({ title })} />
      <RichField
        label="Descrição"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      <SectionActionFields
        action={section.action}
        onChange={(action) => onChange({ action })}
        defaultLabelPlaceholder="Ex: Ver vídeos das Homenagens"
        defaultHrefPlaceholder="Ex: /#homenagens"
        help="Botão de ação (CTA) exibido abaixo do título e descrição da seção."
      />
      <SelectField<'grid' | 'carousel'>
        label="Modo de Exibição"
        value={section.display ?? 'grid'}
        onChange={(display) => onChange({ display })}
        options={[
          { value: 'grid', label: 'Grade' },
          { value: 'carousel', label: 'Carrossel' },
        ]}
      />
      <NumberField label="Quantidade" value={section.limit} onChange={(limit) => onChange({ limit })} />
      {columnsField(section.columns, (columns) => onChange({ columns }))}
      <GroupPicker slug={section.groupSlug} onChange={(groupSlug) => onChange({ groupSlug })} />
    </>
  ),

  Preview: ({ section }) =>
    section.groupSlug ? (
      <GroupShowcasePreview section={section} />
    ) : (
      <PreviewMissing>Vitrine sem grupo escolhido — não vai aparecer na home.</PreviewMissing>
    ),
};

function GroupShowcasePreview({
  section,
}: {
  section: {
    title?: string;
    description?: string;
    align?: 'left' | 'center' | 'right';
    action?: { label: string; href: string };
    badge?: string;
    showBadge?: boolean;
    badgeIcon?: import('@/lib/brand/contract').SectionBadgeIcon;
    badgeVariant?: import('@/lib/brand/contract').SectionBadgeVariant;
    badgeHref?: string;
    groupSlug: string;
    limit?: number;
    columns?: number;
    display?: 'grid' | 'carousel';
  };
}) {
  const [cards, setCards] = useState<Array<{
    title: string;
    description?: string;
    href?: string;
    image?: { src: string; alt?: string };
    itemsCount?: number;
    eyebrow?: string;
  }> | null>(null);

  useEffect(() => {
    let active = true;
    getGroupCollectionsPreview(section.groupSlug, section.limit ?? 6)
      .then((cols) => {
        if (!active) return;
        setCards(
          cols.map((c) => ({
            title: c.title,
            description: c.description ?? undefined,
            href: `/c/${c.slug}?g=${section.groupSlug}`,
            image: c.coverUrl ? { src: c.coverUrl, alt: c.title } : undefined,
            itemsCount: c._count?.items ?? 0,
            eyebrow: c.eyebrow ?? undefined,
          })),
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [section.groupSlug, section.limit]);

  return (
    <PreviewBand>
      <PreviewHeading
        title={section.title}
        badge={section.badge}
        showBadge={section.showBadge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        description={section.description}
        align={section.align}
        action={section.action}
      />
      <CardGridPreview
        count={cards?.length || section.limit || 4}
        columns={section.columns}
        display={section.display}
        customCards={cards ?? undefined}
      />
    </PreviewBand>
  );
}

export const collectionRowsBlock: BlockDefinition<'collection-rows'> = {
  label: 'Linhas por coleção',
  icon: List,
  create: () => ({ type: 'collection-rows', title: 'Novas faixas', groupSlug: '' }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={['Categorias', 'Explorar', 'Acervo']}
        onChange={(patch) => onChange(patch)}
      />
      <TextField label="Título" value={section.title} onChange={(title) => onChange({ title })} />
      <RichField
        label="Descrição"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      <NumberField label="Quantidade de faixas" value={section.limit} onChange={(limit) => onChange({ limit })} />
      <NumberField
        label="Itens por faixa"
        value={section.itemsPerRow}
        onChange={(itemsPerRow) => onChange({ itemsPerRow })}
      />
      <GroupPicker slug={section.groupSlug} onChange={(groupSlug) => onChange({ groupSlug })} />
    </>
  ),

  Preview: ({ section }) =>
    section.groupSlug ? (
      <PreviewBand>
        <PreviewHeading
          title={section.title}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
          description={section.description}
          align={section.align}
        />
        <div className="space-y-8">
          <CardGridPreview count={6} columns={3} display="carousel" />
        </div>
      </PreviewBand>
    ) : (
      <PreviewMissing>Faixas sem grupo escolhido — não vão aparecer na home.</PreviewMissing>
    ),
};

export const recentItemsBlock: BlockDefinition<'recent-items'> = {
  label: 'Adicionados recentemente',
  icon: Clock,
  create: () => ({ type: 'recent-items', title: 'Novidades no acervo', display: 'grid' }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={['Novidades', 'Recém Adicionados', 'Últimos Itens']}
        onChange={(patch) => onChange(patch)}
      />
      <TextField label="Título" value={section.title} onChange={(title) => onChange({ title })} />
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
      <NumberField
        label="Quantidade"
        value={section.limit}
        onChange={(limit) => onChange({ limit })}
        help="Padrão: 8 itens mais recentes."
      />
      {columnsField(section.columns, (columns) => onChange({ columns }), true)}
    </>
  ),

  Preview: ({ section }) => (
    <PreviewBand>
      <PreviewHeading
        title={section.title}
        badge={section.badge}
        showBadge={section.showBadge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        align={section.align}
        action={{ label: 'Buscar no acervo', href: '/busca' }}
      />
      <CardGridPreview
        count={section.limit ?? 8}
        columns={section.columns ?? 4}
        display={section.display}
      />
    </PreviewBand>
  ),
};

/**
 * `highlights` é o único bloco cujo conteúdo é escrito à mão, e não consultado
 * no acervo: cada cartão tem destino livre — um grupo, uma busca filtrada, um
 * site externo. É como a home de um centro de memória costuma abrir, e é por
 * isso que os cartões precisam de editor próprio em vez de viverem só no
 * arquivo do cliente.
 */
export const highlightsBlock: BlockDefinition<'highlights'> = {
  label: 'Destaques com destino livre',
  icon: Rows3,
  create: () => ({ type: 'highlights', title: 'Destaques', cards: [], display: 'grid' }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={['Destaques', 'Acervo', 'Em Foco', 'Seleção Especial']}
        onChange={(patch) => onChange(patch)}
      />
      <TextField label="Título" value={section.title} onChange={(title) => onChange({ title })} />
      <RichField
        label="Descrição"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
      <SectionActionFields
        action={section.action}
        onChange={(action) => onChange({ action })}
        defaultLabelPlaceholder="Ex: Ver vídeos das Homenagens"
        defaultHrefPlaceholder="Ex: /#homenagens"
        help="Botão de ação (CTA) exibido abaixo do título e descrição da seção."
      />
      <SelectField<'card' | 'cover-only'>
        label="Estilo dos Itens"
        value={section.cardStyle ?? 'card'}
        onChange={(cardStyle) => onChange({ cardStyle })}
        options={[
          { value: 'card', label: 'Cartão padrão' },
          { value: 'cover-only', label: 'Apenas capa' },
        ]}
      />
      <SelectField<'grid' | 'carousel'>
        label="Modo de Exibição"
        value={section.display ?? 'grid'}
        onChange={(display) => onChange({ display })}
        options={[
          { value: 'grid', label: 'Grade' },
          { value: 'carousel', label: 'Carrossel' },
        ]}
      />
      {/* O contrato deste bloco aceita 2 a 6 colunas */}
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
      <HighlightCardsEditor
        cards={section.cards}
        onChange={(cards) => onChange({ cards })}
      />
    </>
  ),

  Preview: ({ section }) => (
    <PreviewBand bordered={false}>
      <PreviewHeading
        title={section.title}
        badge={section.badge}
        showBadge={section.showBadge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        description={section.description}
        align={section.align}
      />
      <CardGridPreview
        count={section.cards.length || 4}
        columns={section.columns ?? 4}
        display={section.display}
        cardStyle={section.cardStyle}
        customCards={section.cards}
      />
    </PreviewBand>
  ),
};

/**
 * Cartões do bloco de destaques.
 *
 * Cada um é título, destino e imagem opcional. O destino é texto livre de
 * propósito: pode ser `/g/fundos`, `/busca?tipo=VIDEO` ou um site de outra
 * instituição — restringir a uma lista de coleções tiraria justamente o que
 * distingue este bloco da grade de coleções.
 */
function HighlightCardsEditor({
  cards,
  onChange,
}: {
  cards: HighlightCard[];
  onChange: (cards: HighlightCard[]) => void;
}) {
  function patch(index: number, changes: Partial<HighlightCard>) {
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
        Cartões {cards.length > 0 && <span className="text-ink-muted">({cards.length})</span>}
      </label>

      {cards.length === 0 && (
        <p className="mb-2 text-[10px] text-ink-muted">
          Nenhum cartão ainda. Sem pelo menos um, o bloco não aparece na home.
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {cards.map((card, index) => (
          <li key={index} className="rounded-sm border border-line-subtle bg-surface-2 p-2.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold tracking-wide text-ink-muted uppercase">
                Cartão {index + 1}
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

            <div className="flex flex-col gap-2">
              <TextField
                label="Título"
                value={card.title}
                placeholder="Informe o título do cartão"
                help="Informe o nome ou rótulo de destaque deste cartão arquivístico."
                onChange={(title) => patch(index, { title })}
              />
              <TextField
                label="Destino"
                value={card.href}
                onChange={(href) => patch(index, { href })}
                placeholder="Informe o link de destino"
                help={
                  card.href?.startsWith('http')
                    ? 'Informe o endereço externo (abrirá em nova aba).'
                    : 'Informe a rota interna da aplicação para onde o cartão direciona.'
                }
              />
              <TextField
                label="Descrição"
                value={card.description}
                placeholder="Informe a descrição do cartão"
                help="Informe um resumo explicativo sobre o conjunto referenciado pelo cartão."
                onChange={(description) => patch(index, { description })}
              />
              <ImageUploadField
                label="Capa / Imagem do Destaque"
                value={card.image?.src}
                subCategory="destaques"
                onChange={(src) =>
                  patch(index, { image: src ? { src, alt: card.image?.alt ?? card.title } : undefined })
                }
              />
              {card.image?.src && (
                <TextField
                  label="Texto alternativo"
                  value={card.image.alt}
                  onChange={(alt) => patch(index, { image: { src: card.image!.src, alt } })}
                  help="Obrigatório quando há imagem — é o que o leitor de tela anuncia."
                />
              )}
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => onChange([...cards, { title: 'Novo destaque', href: '/' }])}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-sm border border-dashed border-line py-2 text-xs font-semibold text-ink-2 hover:bg-surface-2"
      >
        <Plus size={13} />
        Acrescentar cartão
      </button>
    </div>
  );
}
