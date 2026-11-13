import { useEffect, useState } from 'react';
import {
  LuUsers as Users,
  LuSearch as Search,
  LuX as X,
  LuArrowUp as ArrowUp,
  LuArrowDown as ArrowDown,
  LuTrash2 as Trash2,
  LuPlus as Plus,
  LuCheck as Check,
  LuBriefcase as Briefcase,
  LuCalendar,
} from 'react-icons/lu';
import { DoveIcon } from '@/components/acervo/person-card';
import type { BlockDefinition, SectionOf } from './types';
import {
  AreaField,
  TextField,
  RichField,
  AlignField,
  SelectField,
  BooleanField,
  SectionBadgeFields,
  SectionActionFields,
} from './fields';
import { PreviewBand, PreviewHeading, CardGridPreview } from './previews';
import {
  getDistinctPersonRoleTitles,
  searchPeople,
  getPeopleBySlugs,
} from '../actions';

const BADGE_SUGGESTIONS = [
  'Personalidades',
  'Biografias',
  'Patronos',
  'Lideranças',
  'Equipe',
  'Pesquisadores',
  'História Viva',
] as const;

/**
 * Bloco Grade de Pessoas / Personalidades no editor da home.
 */
export const peopleGridBlock: BlockDefinition<'people-grid'> = {
  label: 'Grade de pessoas',
  icon: Users,

  create: () => ({
    type: 'people-grid',
    title: 'Galeria de Personalidades',
    badge: '',
    showBadge: false,
    badgeIcon: 'dot',
    badgeVariant: 'subtle',
    columns: 4,
    cardStyle: 'card',
    showRole: true,
    showPeriod: true,
    descriptionLines: 4,
    order: 'manual',
    limit: 12,
    slugs: [],
  }),

  Editor: ({ section, onChange }) => (
    <>
      <SectionBadgeFields
        showBadge={section.showBadge}
        badge={section.badge}
        badgeIcon={section.badgeIcon}
        badgeVariant={section.badgeVariant}
        badgeHref={section.badgeHref}
        suggestions={BADGE_SUGGESTIONS}
        onChange={(patch) => onChange(patch)}
      />

      <AreaField
        label="Título"
        value={section.title}
        placeholder="Informe o título da seção"
        rows={2}
        onChange={(title) => onChange({ title })}
        help="Pressione Enter ou use <br/> para quebrar a linha do título."
      />
      <AlignField
        label="Posição do Título"
        value={section.align}
        onChange={(align) => onChange({ align })}
      />
      <RichField
        label="Descrição"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />

      <SectionActionFields
        action={section.action}
        onChange={(action) => onChange({ action })}
        defaultLabelPlaceholder="Ex: Conheça todas as personalidades"
        defaultHrefPlaceholder="Ex: /p ou /busca"
      />

      <CuratedPeopleSelector
        slugs={section.slugs ?? []}
        onChange={(slugs) => onChange({ slugs })}
      />

      <SelectField<'card' | 'horizontal' | 'portrait' | 'minimal'>
        label="Estilo do Cartão"
        value={section.cardStyle ?? 'card'}
        onChange={(cardStyle) => {
          onChange({
            cardStyle,
            columns: cardStyle === 'horizontal' && (section.columns === 4 || !section.columns) ? 2 : section.columns,
            descriptionLines: cardStyle === 'horizontal' && section.descriptionLines === undefined ? 0 : section.descriptionLines,
          });
        }}
        options={[
          { value: 'card', label: 'Cartão padrão (vertical)' },
          { value: 'horizontal', label: 'Cartão horizontal (deitado)' },
          { value: 'portrait', label: 'Retrato (3:4)' },
          { value: 'minimal', label: 'Lista compacta' },
        ]}
      />

      {section.cardStyle === 'horizontal' && (
        <div className="rounded-xl border border-line-subtle bg-surface-2/40 p-3.5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-ink">
            Ajustes do Cartão Horizontal
          </p>

          <SelectField<'compact' | 'normal' | 'expanded'>
            label="Tamanho do Cartão"
            value={section.cardSize ?? 'normal'}
            onChange={(cardSize) => onChange({ cardSize })}
            options={[
              { value: 'compact', label: 'Compacto (máx. 560px, foto e texto menores)' },
              { value: 'normal', label: 'Padrão (máx. 672px)' },
              { value: 'expanded', label: 'Expandido (máx. 768px, destaque amplo)' },
            ]}
            help="Define a largura máxima e proporção geral do cartão na grade."
          />

          <SelectField<'narrow' | 'medium' | 'wide'>
            label="Largura da Foto"
            value={section.photoWidth ?? 'medium'}
            onChange={(photoWidth) => onChange({ photoWidth })}
            options={[
              { value: 'narrow', label: 'Estreita (w-32 a w-36)' },
              { value: 'medium', label: 'Média (w-36 a w-44)' },
              { value: 'wide', label: 'Ampla (w-44 a w-52)' },
            ]}
            help="Mantém a proporção 3:4 perfeita sem esticar nem achatar o rosto."
          />
        </div>
      )}

      <SelectField<'1' | '2' | '3' | '4' | '5' | '6'>
        label="Colunas"
        value={String(section.columns ?? (section.cardStyle === 'horizontal' ? 2 : 4)) as '1' | '2' | '3' | '4' | '5' | '6'}
        onChange={(v) => onChange({ columns: Number(v) as 1 | 2 | 3 | 4 | 5 | 6 })}
        options={
          section.cardStyle === 'horizontal'
            ? [
                { value: '1', label: '1 coluna (largura total - cartão bem deitado)' },
                { value: '2', label: '2 colunas (lado a lado - recomendado)' },
              ]
            : [
                { value: '2', label: '2 colunas' },
                { value: '3', label: '3 colunas' },
                { value: '4', label: '4 colunas (padrão)' },
                { value: '5', label: '5 colunas' },
                { value: '6', label: '6 colunas' },
              ]
        }
      />

      <SelectField<'manual' | 'mandate' | 'name'>
        label="Critério de Ordenação"
        value={section.order ?? 'manual'}
        onChange={(order) => onChange({ order })}
        options={[
          { value: 'manual', label: 'Ordem manual (definida na lista)' },
          { value: 'mandate', label: 'Período do mandato' },
          { value: 'name', label: 'Alfabética (A-Z)' },
        ]}
      />

      <RoleDisplayFields section={section} onChange={onChange} />

      <SelectField<'0' | '1' | '2' | '3' | '4' | '5' | '6'>
        label="Linhas da Descrição no Cartão"
        value={String(section.descriptionLines ?? (section.cardStyle === 'horizontal' ? 0 : 4)) as '0' | '1' | '2' | '3' | '4' | '5' | '6'}
        onChange={(v) => onChange({ descriptionLines: Number(v) as 0 | 1 | 2 | 3 | 4 | 5 | 6 })}
        options={[
          { value: '0', label: 'Ocultar biografia (recomendado para cartão deitado)' },
          { value: '1', label: '1 linha' },
          { value: '2', label: '2 linhas' },
          { value: '3', label: '3 linhas' },
          { value: '4', label: '4 linhas (padrão)' },
          { value: '5', label: '5 linhas' },
          { value: '6', label: '6 linhas' },
        ]}
      />

      <TextField
        label="Limite Máximo de Pessoas"
        value={String(section.limit ?? 12)}
        placeholder="Ex: 8 ou 12"
        onChange={(v) => {
          const num = parseInt(v, 10);
          onChange({ limit: isNaN(num) || num <= 0 ? undefined : num });
        }}
        help="Quantidade máxima de pessoas exibidas na seção."
      />
    </>
  ),

  Preview: ({ section }) => <PeopleGridPreview section={section} />,
};

interface PeopleGridPreviewProps {
  readonly section: import('./types').SectionOf<'people-grid'>;
}

function PeopleGridPreview({ section }: PeopleGridPreviewProps): React.JSX.Element {
  const [cards, setCards] = useState<
    Array<{
      title: string;
      description?: string;
      href: string;
      image?: { src: string; alt: string };
      eyebrow?: string;
      roles?: Array<{ id: string; title: string; period?: string | null }>;
    }>
  >([]);

  useEffect(() => {
    let active = true;

    if (!section.slugs || section.slugs.length === 0) {
      return;
    }

    getPeopleBySlugs(section.slugs)
      .then((people) => {
        if (!active) return;
        const showRole = section.showRole ?? true;
        const showPeriod = section.showPeriod ?? true;

        setCards(
          people.map((p) => {
            const visibleRoles =
              section.roleTitles && section.roleTitles.length > 0
                ? p.roles.filter((r) => section.roleTitles!.includes(r.title))
                : p.roles;
            const primaryRole =
              visibleRoles?.[0] ??
              (!section.roleTitles || section.roleTitles.length === 0 || (p.role && section.roleTitles.includes(p.role))
                ? { title: p.role, period: undefined }
                : undefined);

            return {
              title: p.name,
              description: showRole ? (primaryRole?.title ?? p.role ?? undefined) : undefined,
              href: `/p/${p.slug}`,
              image: p.coverUrl ? { src: p.coverUrl, alt: p.name } : undefined,
              eyebrow: showRole && showPeriod ? (primaryRole?.period ?? undefined) : undefined,
              roles: showRole ? visibleRoles : [],
            };
          })
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [section.slugs, section.roleTitles, section.showRole, section.showPeriod, section.rolesDisplay]);

  const activeCards = section.slugs && section.slugs.length > 0 ? cards : [];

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
      {activeCards.length > 0 ? (
        section.cardStyle === 'horizontal' ? (
          <div
            className={`grid gap-4 ${
              section.columns === 1
                ? 'grid-cols-1'
                : section.columns === 3
                  ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {activeCards.map((c, i) => {
              const photoWidthClass =
                section.photoWidth === 'narrow'
                  ? (section.cardSize === 'compact' ? 'w-28 sm:w-36' : section.cardSize === 'expanded' ? 'w-36 sm:w-44' : 'w-32 sm:w-40')
                  : section.photoWidth === 'wide'
                    ? (section.cardSize === 'compact' ? 'w-36 sm:w-44' : section.cardSize === 'expanded' ? 'w-48 sm:w-56' : 'w-44 sm:w-48')
                    : (section.cardSize === 'compact' ? 'w-32 sm:w-40' : section.cardSize === 'expanded' ? 'w-44 sm:w-48' : 'w-36 sm:w-44');

              const paddingClass =
                section.cardSize === 'compact'
                  ? 'p-4 sm:p-5'
                  : section.cardSize === 'expanded'
                    ? 'p-6 sm:p-8'
                    : 'p-5 sm:p-6';

              const maxWidthClass =
                section.cardSize === 'compact'
                  ? 'max-w-xl'
                  : section.cardSize === 'expanded'
                    ? 'max-w-3xl'
                    : 'max-w-2xl';

              return (
                <div
                  key={i}
                  className={`flex flex-row w-full ${maxWidthClass} overflow-hidden rounded-xl border border-line bg-surface shadow-xs transition-all hover:shadow-md`}
                >
                  <div className={`relative ${photoWidthClass} shrink-0 overflow-hidden bg-surface-2 aspect-[3/4]`}>
                    {c.image?.src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.image.src} alt={c.title} className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center font-serif text-2xl font-bold text-ink-muted">
                        {c.title.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className={`flex flex-1 flex-col justify-center ${paddingClass} min-w-0`}>
                    <h3 className="line-clamp-2 font-serif text-xl sm:text-2xl font-bold leading-tight text-ink truncate">{c.title}</h3>
                    {c.roles && c.roles.length > 0 ? (
                      <div className="mt-3.5 flex flex-col gap-2.5">
                        {section.rolesDisplay === 'all' && c.roles.length > 1 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {c.roles.map((r, roleIdx) => (
                              <div
                                key={r.id || roleIdx}
                                className="rounded-xl border border-line-subtle/80 bg-surface-2/40 p-2.5 flex flex-col gap-1"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <DoveIcon title={r.title} className="size-4 shrink-0 object-contain" />
                                  <span className="text-xs font-bold uppercase tracking-wider text-ink truncate">
                                    {r.title}
                                  </span>
                                </div>
                                {section.showPeriod !== false && r.period && (
                                  <div className="mt-1 ml-5.5 flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
                                    <LuCalendar className="size-3 shrink-0 text-ink-muted/80" />
                                    <span>{r.period}</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col rounded-xl border border-line-subtle bg-surface-2/40 p-3 sm:p-4">
                            {c.description && (
                              <div className="flex items-center gap-2.5">
                                <DoveIcon title={c.description} className="size-4 shrink-0 object-contain" />
                                <span className="truncate text-xs sm:text-sm font-bold uppercase tracking-wider text-ink">
                                  {c.description}
                                </span>
                              </div>
                            )}
                            {c.eyebrow && (
                              <div className="mt-2 ml-6.5 flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink-muted">
                                <LuCalendar className="size-3.5 shrink-0 text-ink-muted/70" />
                                <span>{c.eyebrow}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <CardGridPreview
            count={activeCards.length}
            columns={section.columns}
            customCards={activeCards}
          />
        )
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line p-8 text-center bg-surface-2/40">
          <Users className="h-8 w-8 text-ink-muted mb-2 opacity-50" />
          <p className="text-sm font-medium text-ink">Nenhuma personalidade selecionada</p>
          <p className="text-xs text-ink-muted mt-1 max-w-sm">
            Busque e adicione personalidades no painel de edição para que apareçam nesta grade. O bloco só exibirá quem você adicionar.
          </p>
        </div>
      )}
    </PreviewBand>
  );
}

type RoleMode = 'all' | 'primary' | 'specific' | 'none';

function RoleDisplayFields({
  section,
  onChange,
}: {
  section: SectionOf<'people-grid'>;
  onChange: (patch: Partial<SectionOf<'people-grid'>>) => void;
}) {
  const currentMode: RoleMode =
    section.showRole === false
      ? 'none'
      : section.roleTitles && section.roleTitles.length > 0
        ? 'specific'
        : section.rolesDisplay === 'all'
          ? 'all'
          : 'primary';

  return (
    <div className="rounded-xl border border-line-subtle bg-surface-2/40 p-3.5 space-y-3">
      <div className="flex items-center gap-2">
        <Briefcase className="size-4 text-action" />
        <p className="text-xs font-bold uppercase tracking-wider text-ink">
          Exibição do Cargo e Mandato
        </p>
      </div>

      <SelectField<RoleMode>
        label="Exibir cargo"
        value={currentMode}
        onChange={(mode) => {
          if (mode === 'all') {
            onChange({
              showRole: true,
              rolesDisplay: 'all',
              roleTitles: undefined,
            });
          } else if (mode === 'primary') {
            onChange({
              showRole: true,
              rolesDisplay: 'primary',
              roleTitles: undefined,
            });
          } else if (mode === 'specific') {
            onChange({
              showRole: true,
              roleTitles: section.roleTitles && section.roleTitles.length > 0 ? section.roleTitles : [],
            });
          } else {
            onChange({
              showRole: false,
            });
          }
        }}
        options={[
          { value: 'all', label: 'Exibir todos os cargos' },
          { value: 'primary', label: 'Apenas cargo principal / mais recente' },
          { value: 'specific', label: 'Escolher quais cargos exibir (filtrar)' },
          { value: 'none', label: 'Não exibir cargo (ocultar)' },
        ]}
        help="Defina se deseja exibir todos os cargos nos cartões, apenas o principal ou filtrar cargos específicos."
      />

      {currentMode === 'specific' && (
        <RoleTitlesSelector
          selectedRoles={section.roleTitles ?? []}
          onChange={(roleTitles) => onChange({ roleTitles })}
        />
      )}

      {currentMode === 'specific' && (section.roleTitles?.length ?? 0) > 1 && (
        <SelectField<'all' | 'primary'>
          label="Múltiplos cargos correspondentes"
          value={section.rolesDisplay ?? 'all'}
          onChange={(rolesDisplay) => onChange({ rolesDisplay })}
          options={[
            { value: 'all', label: 'Exibir todos os cargos selecionados (em grade)' },
            { value: 'primary', label: 'Exibir apenas o primeiro que corresponder' },
          ]}
          help="Se a pessoa tiver mais de um dos cargos selecionados, define se exibe todos eles ou só o de maior destaque."
        />
      )}

      {currentMode !== 'none' && (
        <BooleanField
          label="Exibir período / mandato"
          value={section.showPeriod ?? true}
          onChange={(showPeriod) => onChange({ showPeriod })}
          help="Exibe os anos de exercício do cargo logo abaixo do título (ex: 2014 a 2022)."
        />
      )}
    </div>
  );
}

function RoleTitlesSelector({
  selectedRoles,
  onChange,
}: {
  selectedRoles: string[];
  onChange: (roles: string[]) => void;
}) {
  const [availableRoles, setAvailableRoles] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');

  useEffect(() => {
    getDistinctPersonRoleTitles()
      .then(setAvailableRoles)
      .catch(() => {});
  }, []);

  function toggleRole(role: string) {
    if (selectedRoles.includes(role)) {
      onChange(selectedRoles.filter((r) => r !== role));
    } else {
      onChange([...selectedRoles, role]);
    }
  }

  function addCustomRole() {
    const val = customInput.trim();
    if (!val) return;
    if (!selectedRoles.includes(val)) {
      onChange([...selectedRoles, val]);
    }
    setCustomInput('');
  }

  return (
    <div className="rounded-xl border border-line-subtle bg-surface p-3.5 space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink">
          <Briefcase size={13} className="text-action" />
          Selecione os cargos a exibir
        </label>
        {selectedRoles.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] font-medium text-danger-ink hover:underline cursor-pointer"
          >
            Limpar seleção ({selectedRoles.length})
          </button>
        )}
      </div>

      <p className="text-[11px] text-ink-muted">
        {selectedRoles.length === 0
          ? 'Nenhum cargo marcado. Clique em um ou mais cargos abaixo para escolher quais serão exibidos.'
          : `${selectedRoles.length} cargo(s) marcado(s). Apenas esses cargos aparecerão nos cartões.`}
      </p>

      {availableRoles.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {availableRoles.map((role) => {
            const isSelected = selectedRoles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-action text-action-contrast shadow-2xs ring-1 ring-action'
                    : 'border border-line-subtle bg-surface-2 text-ink-muted hover:bg-surface-3 hover:text-ink'
                }`}
              >
                {isSelected && <Check size={12} className="shrink-0" />}
                <span>{role}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Digitar cargo livre */}
      <div className="flex gap-1.5 pt-1.5 border-t border-line-subtle">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustomRole();
            }
          }}
          placeholder="Outro cargo (ex: Presidente, Diretor, Curador)..."
          className="w-full rounded-lg border border-line bg-page px-2.5 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:outline-none"
        />
        <button
          type="button"
          onClick={addCustomRole}
          disabled={!customInput.trim()}
          className="rounded-lg bg-surface-2 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-3 disabled:opacity-40 cursor-pointer"
        >
          Adicionar
        </button>
      </div>
    </div>
  );
}

function CuratedPeopleSelector({
  slugs,
  onChange,
}: {
  slugs: string[];
  onChange: (slugs: string[]) => void;
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ id: string; slug: string; name: string; role: string | null }>
  >([]);
  const [peopleDetails, setPeopleDetails] = useState<
    Array<{ id: string; slug: string; name: string; role: string | null }>
  >([]);
  const [searching, setSearching] = useState(false);

  // Carrega detalhes dos slugs selecionados
  useEffect(() => {
    let active = true;
    if (slugs.length === 0) return;

    getPeopleBySlugs(slugs)
      .then((res) => {
        if (!active) return;
        const map = new Map(res.map((p) => [p.slug, p]));
        setPeopleDetails(
          slugs
            .map((slug) => map.get(slug))
            .filter(Boolean) as Array<{ id: string; slug: string; name: string; role: string | null }>
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [slugs]);

  const displayedPeople = slugs.length > 0 ? peopleDetails : [];

  // Busca debounced
  useEffect(() => {
    const q = searchTerm.trim();
    let active = true;

    const timer = setTimeout(async () => {
      if (!q) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const res = await searchPeople(q);
        if (active) setSearchResults(res);
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm]);

  function addPerson(slug: string) {
    if (!slugs.includes(slug)) {
      onChange([...slugs, slug]);
    }
    setSearchTerm('');
    setSearchResults([]);
  }

  function removePerson(index: number) {
    onChange(slugs.filter((_, i) => i !== index));
  }

  function movePerson(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= slugs.length) return;
    const next = [...slugs];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="rounded-md border border-line-subtle bg-surface p-3">
      <div className="mb-2 flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
          <Users size={12} />
          Personalidades do Bloco {slugs.length > 0 && <span className="text-ink-muted">({slugs.length})</span>}
        </label>
        {slugs.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[10px] text-danger-ink hover:underline cursor-pointer"
          >
            Limpar lista
          </button>
        )}
      </div>

      <p className="mb-2 text-[10px] text-ink-muted">
        Adicione as personalidades que você deseja exibir nesta grade. O bloco só exibirá as pessoas selecionadas.
      </p>

      {/* Lista ordenada de pessoas selecionadas */}
      {displayedPeople.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1.5">
          {displayedPeople.map((person, idx) => (
            <li
              key={person.slug}
              className="flex items-center justify-between rounded-sm border border-line-subtle bg-surface-2 px-2.5 py-1.5 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] font-bold text-ink-muted">{idx + 1}.</span>
                <span className="font-semibold text-ink truncate">{person.name}</span>
                {person.role && <span className="text-[10px] text-ink-muted truncate">({person.role})</span>}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => movePerson(idx, -1)}
                  disabled={idx === 0}
                  className="rounded-sm p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => movePerson(idx, 1)}
                  disabled={idx === peopleDetails.length - 1}
                  className="rounded-sm p-1 text-ink-muted hover:bg-surface hover:text-ink disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => removePerson(idx)}
                  className="rounded-sm p-1 text-danger-ink hover:bg-danger cursor-pointer"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Campo de busca */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-ink-muted">
          <Search size={12} />
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar pessoas para adicionar..."
          className="w-full rounded-sm border border-line bg-page pl-7 pr-7 py-1 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:outline-none"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="absolute inset-y-0 right-0 flex items-center pr-2 text-ink-muted hover:text-ink"
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Resultados da busca */}
      {searchResults.length > 0 && (
        <ul className="mt-1.5 max-h-40 overflow-y-auto rounded-sm border border-line bg-page divide-y divide-line-subtle shadow-sm">
          {searchResults.map((person) => {
            const isAlreadyAdded = slugs.includes(person.slug);
            return (
              <li
                key={person.id}
                className="flex items-center justify-between p-2 text-xs hover:bg-surface-2"
              >
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-ink truncate">{person.name}</span>
                  {person.role && <span className="text-[10px] text-ink-muted truncate">{person.role}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => addPerson(person.slug)}
                  disabled={isAlreadyAdded}
                  className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                    isAlreadyAdded
                      ? 'bg-surface-3 text-ink-muted cursor-not-allowed'
                      : 'bg-action text-action-contrast hover:opacity-90'
                  }`}
                >
                  {isAlreadyAdded ? (
                    'Adicionada'
                  ) : (
                    <>
                      <Plus size={11} /> Adicionar
                    </>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {searching && <p className="mt-1 text-[10px] text-ink-muted">Buscando...</p>}
    </div>
  );
}
