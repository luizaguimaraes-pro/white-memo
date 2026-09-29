# Plano de implementação — Páginas personalizáveis

> Documento de trabalho. Alvo: agente/dev no VS Code.
> Repositório: `white-memo` · Branch base: `main`

---

## 0. Contexto

O painel já tem um construtor de páginas completo: `/admin/home` (drag-and-drop,
paleta de blocos, painel de propriedades, prévia ao vivo). Ele está amarrado a
três constantes:

| Amarra | Onde |
|---|---|
| Chave fixa `home_sections` no `SystemSetting` | `src/app/admin/home/actions.ts:14` |
| Rota fixa `/` | `src/app/(publico)/page.tsx` |
| Tipo chamado `HomeSection` | `src/lib/brand/contract.ts` |

**Objetivo:** liberar esse construtor para páginas arbitrárias, criadas e
publicadas pela curadoria, sem deploy — e ampliar o catálogo de blocos até que
páginas institucionais completas (galeria de personalidades, "sobre", exposição,
transparência) sejam montáveis no painel, sem código.

Ver o **Anexo C** para a referência visual que orienta as etapas 3 e 4.

**Separação exigida pelo produto:** "Página inicial" e "Páginas" são duas coisas
distintas para o curador. A home é única, não tem endereço editável, não pode
ser apagada. As páginas são várias, com endereço, rascunho/publicado e exclusão.
Elas compartilham apenas a *mecânica* do editor — nunca a tela, o menu ou o
armazenamento.

**Paleta de blocos:** a de "Páginas" é um superconjunto da de "Página inicial".
Todo bloco da home existe nas páginas; alguns blocos existem só nas páginas.

---

## 1. Regras do projeto (ler antes de escrever código)

1. **`AGENTS.md` é obrigatório.** Esta versão do Next tem breaking changes em
   relação ao conhecimento de treinamento. Leia o guia pertinente em
   `node_modules/next/dist/docs/` antes de criar rota, layout ou server action.
2. **Nada específico de cliente em `src/`.** Sem nomes ou marcas de clientes específicos, sem cor
   literal de marca. Cor escolhida pelo curador é *dado*, vem do banco — não é
   constante no componente. Ver o cabeçalho de `src/lib/brand/contract.ts`.
3. **Tokens semânticos.** Componente usa `text-ink`, `bg-raised`, `border-line`.
   Cor crua só quando o valor vem do banco, e sempre via `style`/CSS var.
4. **Comentários em pt-BR**, na densidade dos arquivos vizinhos: explicam *por
   que*, não *o que*. Veja `src/components/home/types.ts` como referência.
5. **Testes com Vitest**, em `__tests__/` ao lado do arquivo. `npm test`.
6. **Um bloco = um arquivo + uma linha em cada registro.** Nenhum `switch`
   cresce. Ver anexo A.
7. **Retrocompatibilidade é critério de aceite**, não detalhe: campo ausente
   tem de produzir exatamente o comportamento de hoje.

---

## 2. Etapas e dependências

| # | Etapa | Depende de | Tamanho |
|---|---|---|---|
| 1 | Base: contraste e superfície | — | P |
| 2 | Hero com fundo escolhível | 1 | M |
| 3 | Bloco "Cartões temáticos" | 1, 2 | M |
| 4 | Bloco "Grade de pessoas" | — | M |
| 5 | Modelo `Page` + rota pública | — | M |
| 6 | Painel: menu "Páginas" | 5 | G |
| 7 | Encanamento (sitemap, navegação) | 5, 6 | P |

Ordem recomendada: **1 → 2 → 3 → 4 → 5 → 6 → 7**.

As etapas 1–4 entregam valor sozinhas (melhoram a home que já existe) e podem
ir a produção antes de 5–7 existirem.

---

## Etapa 1 — Base: contraste e superfície

**Objetivo:** uma função única de contraste, usada por todo bloco que tiver
fundo colorido. Sem isso, cada bloco reinventa a regra e uma delas fica errada.

### Arquivos

- **criar** `src/lib/brand/surface.ts`
- **criar** `src/lib/brand/__tests__/surface.spec.ts`
- **editar** `src/lib/brand/contract.ts` — acrescentar os tipos compartilhados

### Contrato (em `contract.ts`)

```ts
export type BackgroundStyle = 'auto' | 'solid' | 'gradient' | 'image';
export type GradientDirection = 'to-b' | 'to-br' | 'to-r' | 'to-tr';

/** Como a curadoria decide a cor do texto sobre um fundo escolhido. */
export type TextColorMode = 'auto' | 'light' | 'dark' | 'custom';

/**
 * Fundo de uma superfície (faixa do hero, cartão temático, futuramente
 * qualquer bloco).
 *
 * `style` ausente significa `auto`: o degradê de marca que o hero já desenha
 * hoje. Isso é o que mantém intactas as composições existentes.
 */
export interface SurfaceBackground {
  style?: BackgroundStyle;
  /** Cor única (solid) ou primeira parada (gradient). Hex. */
  color?: string;
  /** Segunda parada do degradê. Hex. */
  colorTo?: string;
  direction?: GradientDirection;
  /** Brilho difuso de marca ("aurora glow"). Padrão: true em `auto`. */
  glow?: boolean;
  /** Textura de pontos. Padrão: true em `auto`. */
  texture?: boolean;
}

/** Cor do texto sobre a superfície. `auto` calcula pelo fundo. */
export interface SurfaceText {
  textMode?: TextColorMode;
  /** Só usado quando `textMode === 'custom'`. Hex. */
  textColor?: string;
}
```

### API de `surface.ts`

Usar `culori` (já instalado) para conversão e luminância.

```ts
/** Luminância relativa WCAG (0 a 1). */
export function relativeLuminance(hex: string): number;

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: string, b: string): number;

/** True quando o fundo pede texto claro. Limiar: luminância < 0.5. */
export function isDarkBackground(hex: string): boolean;

/**
 * Cor efetiva do fundo de uma superfície, para fins de contraste.
 *
 * Em degradê, avalia a média das duas paradas: um degradê vinho→creme não
 * tem resposta certa, e a média erra menos que escolher uma ponta.
 */
export function effectiveBackgroundColor(
  bg: SurfaceBackground | undefined,
  fallback: string,
): string | null;

export interface ResolvedSurface {
  /** Valor pronto para `style.background`. Null = usar o padrão do bloco. */
  background: string | null;
  /** Cor do texto principal. */
  ink: string;
  /** Texto secundário — mesma cor com opacidade reduzida. */
  inkMuted: string;
  /** Borda/divisor sobre a superfície. */
  line: string;
  /** True quando o texto resolvido é claro. Decide variantes de botão. */
  onDark: boolean;
}

/** Resolve fundo + texto de uma vez. É a única porta que os blocos usam. */
export function resolveSurface(
  bg: SurfaceBackground | undefined,
  text: SurfaceText | undefined,
  opts?: { hasImage?: boolean },
): ResolvedSurface;

/** Para o aviso no editor. Retorna null quando está adequado. */
export function contrastWarning(
  bg: SurfaceBackground | undefined,
  text: SurfaceText | undefined,
): { ratio: number; message: string } | null;
```

Regras de `resolveSurface`:

- `style: 'image'` **ou** `opts.hasImage` → `onDark: true` (há overlay escuro),
  `background: null`.
- `style` ausente ou `'auto'` → `background: null` (o bloco desenha o degradê
  de marca que já existe), `onDark: false`.
- `'solid'` → `background: color`.
- `'gradient'` → `linear-gradient(<direção>, color, colorTo)`.
- `textMode: 'auto'` (ou ausente) → `isDarkBackground(effectiveBackgroundColor)`.
- `'light'` → branco · `'dark'` → tinta escura · `'custom'` → `textColor`.
- `inkMuted` = `ink` a 75% · `line` = `ink` a 15%. Usar `color-mix` em CSS ou
  `culori` no servidor — manter consistente com o resto do projeto.

### Critérios de aceite

- [ ] `resolveSurface(undefined, undefined)` devolve `background: null` e
      `onDark: false` — o caso "nada configurado" não muda nada.
- [ ] Fundo `#8B1E24` (vinho) com `textMode: 'auto'` → `onDark: true`.
- [ ] Fundo `#F0E0B0` (creme) com `textMode: 'auto'` → `onDark: false`.
- [ ] `textMode: 'dark'` sobre fundo vinho devolve tinta escura **e**
      `contrastWarning` retorna aviso — o curador manda, o sistema avisa.

### Testes (`surface.spec.ts`)

Cobrir: os quatro `textMode`; `auto` em fundo claro e escuro; degradê com
paradas de luminâncias opostas; ausência total de configuração; hex inválido
(não pode lançar — cair no fallback, como `normalizeHexColor` já faz em
`src/lib/brand/color-utils.ts`).

---

## Etapa 2 — Hero com fundo escolhível

**Objetivo:** o hero passa a aceitar cor sólida ou degradê, com ou sem foto, e
a cor do texto vira campo.

### Situação atual

`src/components/home/sections/hero.tsx` decide **toda** a cor de texto por um
booleano `hasImage` (linha 29). São 15 usos; 12 são escolha de cor:

`131` (selo) · `139` (ponto do selo) · `150` (título) · `167` (subtítulo) ·
`178` (caixa de busca) · `203`, `215` (CTA primário) · `233`, `245` (CTA
secundário) · `262` (borda dos números) · `267`, `270` (números)

Os outros três são estruturais e **permanecem**: `72` (degradê padrão), `85`
(renderizar ou não a `<img>`).

### Refatoração exigida

Trocar as 12 ternárias por variáveis CSS declaradas na `<section>`. Isso é o
que torna o bloco sustentável: hoje acrescentar um estado de cor custa 12
edições; depois, zero.

```tsx
const surface = resolveSurface(section.background, section.text, { hasImage });

<section
  style={{
    ...(surface.background ? { background: surface.background } : DEGRADE_AUTO),
    '--surface-ink': surface.ink,
    '--surface-ink-muted': surface.inkMuted,
    '--surface-line': surface.line,
  } as React.CSSProperties}
>
```

E nos filhos: `text-[color:var(--surface-ink)]`,
`text-[color:var(--surface-ink-muted)]`, `border-[color:var(--surface-line)]`.

`surface.onDark` continua decidindo **variante**, não cor: botão primário sólido
claro vs. sólido de marca; vidro escuro vs. claro na caixa de busca.

### Contrato

Acrescentar ao membro `hero` de `HomeSectionBody` em `contract.ts`:

```ts
background?: SurfaceBackground;
text?: SurfaceText;
```

Os campos de imagem existentes (`image`, `imageFit`, `focalPoint`,
`imageScale`, `overlay`) permanecem. Quando `background.style !== 'image'` e
não há `image.src`, `overlay` é ignorado.

### Editor

`src/app/admin/home/blocks/hero.tsx` — novo `FieldGroup` **"Fundo"**, entre
"Identidade e Textos" e "Botões de Ação":

- `SelectField` "Estilo de fundo": Automático (padrão) · Cor sólida · Degradê ·
  Imagem
- `'solid'` → `ColorField` "Cor"
- `'gradient'` → `ColorField` "Cor inicial", `ColorField` "Cor final",
  `SelectField` "Direção" (↓ · ↘ · →)
- `'image'` → move para cá os campos de imagem que já existem
- `'solid' | 'gradient'` → `BooleanField` "Brilho de marca",
  `BooleanField` "Textura"
- Sempre: `SelectField` "Cor do texto" (Automático · Claro · Escuro · Cor
  livre) e, em `custom`, um `ColorField`
- Abaixo do grupo, `<ContrastWarning>` quando `contrastWarning()` retornar

### Campos novos em `src/app/admin/home/blocks/fields.tsx`

```tsx
/**
 * Seletor de cor com amostras do tema.
 *
 * Abre com a paleta da marca já pronta porque cor livre em toda página é como
 * uma identidade visual se desfaz — mas aceita hex, que é o que o `PersonRole`
 * já faz nas etiquetas de cargo.
 */
export function ColorField(props: {
  label: string;
  value?: string;
  onChange: (hex: string | undefined) => void;
  /** Amostras sugeridas. Vêm do tema compilado. */
  swatches?: string[];
  help?: string;
}): JSX.Element;

/** Aviso de contraste. Não bloqueia salvamento. */
export function ContrastWarning(props: { ratio: number; message: string }): JSX.Element | null;
```

As amostras saem do tema já disponível no editor via `HeroBlockContext`
(`config`, `skin`) — ver `setHeroBlockContext` em `blocks/hero.tsx:43`.

### Critérios de aceite

- [ ] Hero salvo antes desta etapa renderiza **pixel a pixel** como hoje.
- [ ] Fundo sólido escuro sem foto: título, subtítulo, selo, botões, números e
      bordas todos legíveis, sem ajuste manual.
- [ ] `textMode: 'dark'` sobre fundo escuro produz texto escuro (obedece) e
      exibe o aviso no editor (avisa).
- [ ] Com foto, o comportamento atual (overlay, ponto focal, escala) é idêntico.
- [ ] Nenhuma cor literal nova no componente — tudo via token ou CSS var.

### Testes

`src/components/home/sections/__tests__/sections.spec.tsx` já existe: acrescentar
casos de hero com `background` sólido claro, sólido escuro e ausente.

---

## Etapa 3 — Bloco "Cartões temáticos" (`theme-cards`)

**Objetivo:** cartões de destino livre com fundo colorido, selo, ilustração
decorativa e botão próprio. Ver Anexo C.

Não estender `highlights` (`src/components/home/sections/highlights.tsx`): ele é
cartão com foto em cima, e acrescentar oito campos que só valem num estilo faz o
formulário mentir sobre o que está em uso.

### Contrato

```ts
export interface ThemeCard {
  badge?: string;
  showBadge?: boolean;
  title: string;
  description?: string;
  background?: SurfaceBackground;
  text?: SurfaceText;
  /** Arte decorativa, não conteúdo: sai do fluxo de leitura e é aria-hidden. */
  illustration?: ImageRef;
  illustrationPosition?: 'right' | 'left' | 'bottom-right';
  /** 0 a 100. Padrão 100. */
  illustrationOpacity?: number;
  button?: { label: string; href: string; external?: boolean };
  /** Cartão inteiro clicável, além do botão. Padrão: true. */
  clickable?: boolean;
}
```

Novo membro de `HomeSectionBody`:

```ts
| {
    type: 'theme-cards';
    title?: string;
    description?: string;
    columns?: 2 | 3 | 4;
    display?: 'grid' | 'carousel';
    cards: ThemeCard[];
  }
```

### Arquivos

- **criar** `src/components/home/sections/theme-cards.tsx`
- **criar** `src/app/admin/home/blocks/theme-cards.tsx`
- **editar** `src/components/home/registry.ts` — uma linha
- **editar** `src/app/admin/home/blocks/registry.ts` — `HOME_BLOCKS`,
  `BLOCK_CATEGORY_MAP` (`'media'`), `PALETTE_ORDER`
- **editar** `src/app/admin/home/actions.ts` —
  `ingestExternalImagesInSections`: caso `theme-cards`, ilustrações,
  `subCategory: 'cartoes'`

### Renderização

Reaproveitar `Band`, `SectionHeader`, `GRID_COLUMNS`
(`src/components/home/band.tsx`) e `Carousel`, `Slide`
(`src/components/home/carousel.tsx`) — mesma estrutura de `highlights`.

Por cartão: `resolveSurface(card.background, card.text)` e as mesmas CSS vars da
etapa 2. Degradê suave automático quando `style: 'solid'` (mesma cor com leve
variação de luminosidade), que é o efeito da referência.

Acessibilidade: com `clickable`, um único `<Link>` com `after:absolute
after:inset-0` sobre o cartão (padrão já usado em `highlights.tsx:96`) — não
aninhar o botão dentro do link.

### Critérios de aceite

- [ ] Reproduz a referência: selo com ponto, título serifado, descrição,
      ilustração à direita em marca d'água, botão com rótulo próprio e seta.
- [ ] Fundo escuro e fundo claro, ambos legíveis sem ajuste manual.
- [ ] Ilustração é `aria-hidden` e não entra na ordem de leitura.
- [ ] Sem cartões, o bloco não renderiza nada (como `highlights` faz).

---

## Etapa 4 — Bloco "Grade de pessoas" (`people-grid`)

**Objetivo:** grade de personalidades do acervo, filtrada por cargo e ordenada
por mandato — o corpo de uma página tipo "galeria de presidentes".

### Dados

`Person`, `PersonRole` (`title`, `period`, `color`, `position`) —
`prisma/schema.prisma:188` e `:214`.

### Contrato

```ts
| {
    type: 'people-grid';
    title?: string;
    description?: string;
    /** Filtra pelo título do cargo em PersonRole. Vazio = todas. */
    roleTitles?: string[];
    /** Lista curada; tem precedência sobre `roleTitles`. */
    slugs?: string[];
    order?: 'mandate' | 'name' | 'manual';
    columns?: 2 | 3 | 4 | 5 | 6;
    cardStyle?: 'card' | 'portrait' | 'minimal';
    showRole?: boolean;
    showPeriod?: boolean;
    limit?: number;
  }
```

### Arquivos

- **editar** `src/lib/queries.ts` — `getPeopleForGrid(opts)`, filtrando
  `status: PublishStatus.PUBLICADO`
- **editar** `src/lib/home/repository.ts` — `PersonSummary` e `getPeople` na
  porta `HomeRepository` (as seções não falam com o Prisma; ver o comentário no
  topo do arquivo)
- **criar** `src/components/acervo/person-card.tsx` — extrair o cartão que hoje
  está embutido em `src/app/(publico)/p/page.tsx:52-90`, e fazer **aquela página
  passar a usá-lo** (senão viram dois cartões que divergem)
- **criar** `src/components/home/sections/people-grid.tsx`
- **criar** `src/app/admin/home/blocks/people-grid.tsx` — seletor de cargos
  (carregado do banco via server action, padrão de
  `searchCollections` em `admin/home/actions.ts`) e seletor de pessoas
  (reaproveitar `src/components/admin/person-picker.tsx`)
- **editar** os dois registros + `BLOCK_CATEGORY_MAP` (`'acervo'`) +
  `PALETTE_ORDER`

### Critérios de aceite

- [ ] `roleTitles: ['Presidente']` devolve só quem tem esse cargo, ordenado por
      período do mandato.
- [ ] Pessoa sem foto cai nas iniciais (comportamento de `p/page.tsx:73`).
- [ ] A cor da etiqueta de cargo (`PersonRole.color`) aparece no cartão.
- [ ] `/p` continua idêntica após a extração do cartão.

---

## Etapa 5 — Modelo `Page` + rota pública

### Prisma

`prisma/schema.prisma`:

```prisma
/// Página montada pela curadoria no painel. O conteúdo é a mesma lista de
/// seções da home — o que muda é que aqui existem várias, com endereço e
/// ciclo de publicação próprios.
model Page {
  id          String        @id @default(cuid())
  slug        String        @unique
  title       String
  description String?
  /// Lista de PageSection. Json pelo mesmo motivo de `home_sections`: a forma
  /// do conteúdo é contrato de quem grava, não do banco.
  sections    Json          @default("[]")
  status      PublishStatus @default(RASCUNHO)
  publishedAt DateTime?
  coverUrl    String?
  /// Exibe no menu do site sem exigir edição manual da navegação.
  showInNav   Boolean       @default(false)
  position    Int           @default(0)
  /// Oculta cabeçalho e rodapé globais — para páginas que trazem os próprios.
  hideSiteChrome Boolean    @default(false)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([status, position])
}
```

Migração: `prisma/migrations/20260922120000_paginas_personalizaveis/`.

### Renomeação do tipo

No mesmo commit, em `src/lib/brand/contract.ts`:

```ts
export type PageSection = PageSectionBase & PageSectionBody;
/** @deprecated Use PageSection. Alias mantido durante a transição. */
export type HomeSection = PageSection;
```

Renomear `HomeSectionBase`/`HomeSectionBody` para `PageSection*` com alias
equivalente. Não fazer o *rename* em massa dos ~20 arquivos consumidores nesta
etapa — os aliases seguram, e misturar renomeação com funcionalidade torna a
revisão impossível.

### Acesso a dados

**criar** `src/lib/pages.ts`:

```ts
/** Cacheado por request: layout e page consultam a mesma linha. */
export const getPageBySlug = cache(async (slug: string): Promise<Page | null>);
export async function listPages(opts?: { status?: PublishStatus }): Promise<Page[]>;
```

**criar** `src/lib/pages/reserved-slugs.ts`:

```ts
/**
 * Rota estática vence rota dinâmica no Next. Uma página com slug `busca`
 * simplesmente não abriria, e o curador não teria como descobrir por quê —
 * por isso a recusa acontece no cadastro, com mensagem, e não no deploy.
 */
export const RESERVED_SLUGS = new Set([
  'admin', 'api', 'busca', 'c', 'g', 'p', 'item', 'contribuir',
  'linha-do-tempo', 'entrar', 'cadastro', 'confirmar-conta',
  'esqueci-senha', 'redefinir-senha', 'sitemap.xml', 'robots.txt',
  'manifest.webmanifest', 'favicon.ico',
]);
```

### Rota

Grupo próprio, para que o layout possa esconder cabeçalho e rodapé:

- **criar** `src/app/(pagina)/[slug]/page.tsx`
- **criar** `src/app/(pagina)/[slug]/layout.tsx`

> ⚠️ `[slug]` só pode existir em **um** grupo de rotas. Não criar
> `(publico)/[slug]`, ou o Next acusa conflito.

`layout.tsx` lê `getPageBySlug(params.slug)` e renderiza `SiteHeader`/
`SiteFooter` conforme `hideSiteChrome`. Como `getPageBySlug` é `cache()`, layout
e page compartilham a mesma consulta.

`page.tsx`:

- `notFound()` quando não existe ou `status !== PUBLICADO`
- `generateMetadata` com `title`/`description` da página
- renderiza `<PageSections sections={page.sections} repo={acervoRepository} />`
- `export const revalidate = 60` (igual à home)

**Consultar `node_modules/next/dist/docs/` para a assinatura correta de
`params`, `generateMetadata` e `generateStaticParams` nesta versão.**

### Critérios de aceite

- [ ] Página publicada abre em `/<slug>`; rascunho devolve 404.
- [ ] `/busca`, `/p`, `/c/xxx`, `/admin` continuam funcionando.
- [ ] `hideSiteChrome: true` remove cabeçalho e rodapé globais.
- [ ] Slug reservado é recusado no cadastro com mensagem explicando.

---

## Etapa 6 — Painel: menu "Páginas"

A maior etapa. Duas metades: extrair o editor e construir o CRUD.

### 6a. Extrair `PageEditor`

`src/app/admin/home/home-editor.tsx` (693 linhas) importa
`saveHomeSections`/`resetHomeSections` diretamente (linha 46). Virar props.

- **criar** `src/components/admin/page-editor/` com o conteúdo de
  `home-editor.tsx`, `properties-sidebar.tsx`, `visual-builder-preview.tsx` e
  `blocks/`
- `src/app/admin/home/` passa a ser um invólucro fino que injeta as actions do
  `SystemSetting`

```ts
export interface PageEditorProps {
  initialSections: PageSection[];
  config: MemoriaConfig;
  skin: SkinPreset;
  onSave: (json: string) => Promise<unknown>;
  /** Ausente = página comum. Presente = home, que pode voltar ao arquivo. */
  onReset?: () => Promise<unknown>;
  previewUrl: string;
  /** Pasta no armazenamento: 'home' ou `pages/${slug}`. */
  mediaScope: string;
  /** Qual catálogo de blocos oferecer. */
  palette: 'home' | 'page';
}
```

### 6b. Escopo dos blocos

Em `BlockDefinition` (`blocks/types.ts`):

```ts
/** Onde o bloco é oferecido. Padrão: 'both'. */
scope?: 'both' | 'page-only';
```

A paleta de "Páginas" mostra tudo; a de "Página inicial" esconde `page-only`.
Os blocos das etapas 3 e 4 nascem `'both'`. `navigation-bar` e `footer`
permanecem `'both'` — em página que os use, a curadoria liga `hideSiteChrome`.

### 6c. Generalizar o armazenamento de mídia

`src/app/admin/home/actions.ts` tem `'home'` escrito à mão em cinco chamadas de
`storeFiles`. Extrair para `src/lib/page-sections/ingest.ts`:

```ts
export async function ingestExternalImages(
  sections: PageSection[],
  scope: string,   // 'home' | `pages/${slug}`
): Promise<PageSection[]>;

export function extractMediaUrls(sections: unknown, scope: string): Set<string>;
```

> Sem isso, imagem de qualquer página vai para a pasta da home e a limpeza de
> órfãs apaga arquivo de página alheia.

Atenção ao replicar: hoje a auditoria e o cálculo de órfãs usam `parsed`, e não
`ingestedSections` (`actions.ts`, `saveHomeSections`). Ao generalizar, usar o
resultado da ingestão nos dois.

### 6d. Telas

- **criar** `src/app/admin/paginas/page.tsx` — listagem (espelhar
  `src/app/admin/colecoes/client.tsx`): título, endereço, status, ações
- **criar** `src/app/admin/paginas/client.tsx`
- **criar** `src/app/admin/paginas/actions.ts` — `createPage`, `updatePageMeta`,
  `savePageSections`, `deletePage`, `publishPage`. Toda mutação passa por
  `authorize()` (`CAN_EDIT`), como em `admin/home/actions.ts:23`
- **criar** `src/app/admin/paginas/[id]/page.tsx` — `PageEditor` com as actions
  da tabela
- **criar** `src/lib/schemas/page.ts` — Zod: slug (minúsculo, hífen, não
  reservado, único), título obrigatório

### 6e. Encaixes

- `src/components/admin/admin-sidebar.tsx`: `AdminRoute.Pages = '/admin/paginas'`
  (enum na linha 65), item na seção **Geral**, logo abaixo de "Página inicial",
  ícone `HiOutlineDocumentDuplicate`
- `src/lib/constants.ts`: `AuditEntity.Page` (linha 99) e as ações
  `PAGINA_CRIADA`, `PAGINA_ATUALIZADA`, `PAGINA_REMOVIDA`, `PAGINA_PUBLICADA`

### Critérios de aceite

- [ ] `/admin/home` funciona exatamente como antes da extração — mesma paleta,
      mesmo salvamento, mesmo "restaurar padrão".
- [ ] "Página inicial" **não** tem endereço, status nem exclusão.
- [ ] "Páginas" tem criar, duplicar, publicar, despublicar, excluir.
- [ ] Imagem enviada numa página vai para `pages/<slug>/`.
- [ ] Excluir página remove as mídias dela e registra na auditoria.

---

## Etapa 7 — Encanamento

- `src/app/sitemap.ts`: incluir `Page` publicadas (hoje cobre grupos, coleções,
  pessoas e itens — a lista estática está na linha 25)
- `revalidatePath('/' + slug)` em todo salvamento de página
- Bloco `navigation-bar` (`blocks/navigation-bar.tsx`): no seletor de destino,
  acrescentar "Escolher página" ao lado das opções atuais
- Páginas com `showInNav` entram no menu padrão do site

---

## Anexo A — Checklist de bloco novo

1. Membro novo na união `PageSectionBody` (`src/lib/brand/contract.ts`)
2. Componente público em `src/components/home/sections/<nome>.tsx`
3. Linha em `src/components/home/registry.ts`
4. Definição do editor em `src/app/admin/home/blocks/<nome>.tsx`
   (`label`, `icon`, `create`, `Editor`, `Preview`, `scope`)
5. Linha em `HOME_BLOCKS`, entrada em `BLOCK_CATEGORY_MAP`, posição em
   `PALETTE_ORDER`
6. Se o bloco tiver imagem: caso novo em `ingestExternalImages`
7. Teste em `src/components/home/sections/__tests__/sections.spec.tsx`

Nenhum `switch` cresce. Nenhuma página é editada. Se a sua alteração pede mais
que isso, o desenho está errado — pare e reveja.

## Anexo B — Comandos

```
npm test              # Vitest
npm run lint
npm run theme:check   # cor literal fora de token
npx prisma migrate dev --name paginas_personalizaveis
```

---

## Anexo C — Referência visual

As etapas 3 e 4 têm como alvo um tipo de página que o cliente já conhece de
outra instalação: uma abertura com dois cartões coloridos de destino livre
(selo curto, título serifado, descrição, ilustração em marca d'água à direita,
botão com rótulo próprio e seta) seguida de uma grade de personalidades com
cargo e período.

**Isso é alvo de capacidade, não de migração.** Não existe página a converter
neste repositório: o critério é que a curadoria consiga montar algo equivalente
no painel, arrastando blocos. Se algum detalhe da referência não couber nos
blocos das etapas 3 e 4, ele vira um bloco novo pelo checklist do Anexo A — não
um arquivo escrito à mão.
