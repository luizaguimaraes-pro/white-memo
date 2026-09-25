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
} from 'react-icons/lu';
import type { BlockDefinition } from './types';
import {
  AreaField,
  TextField,
  RichField,
  AlignField,
  SelectField,
  BooleanField,
} from './fields';
import { PreviewBand, PreviewHeading, CardGridPreview } from './previews';
import {
  getDistinctPersonRoleTitles,
  searchPeople,
  getPeopleBySlugs,
} from '../actions';

/**
 * Bloco Grade de Pessoas / Personalidades no editor da home.
 */
export const peopleGridBlock: BlockDefinition<'people-grid'> = {
  label: 'Grade de pessoas',
  icon: Users,

  create: () => ({
    type: 'people-grid',
    title: 'Galeria de Personalidades',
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
      <AreaField
        label="Título"
        value={section.title}
        placeholder="Informe o título da seção"
        rows={2}
        onChange={(title) => onChange({ title })}
        help="Pressione Enter ou use <br/> para quebrar a linha do título."
      />
      <RichField
        label="Descrição"
        value={section.description}
        onChange={(description) => onChange({ description })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />

      <CuratedPeopleSelector
        slugs={section.slugs ?? []}
        onChange={(slugs) => onChange({ slugs })}
      />

      <RoleTitlesSelector
        selectedRoles={section.roleTitles ?? []}
        onChange={(roleTitles) => onChange({ roleTitles })}
      />

      <SelectField<'card' | 'portrait' | 'minimal'>
        label="Estilo do Cartão"
        value={section.cardStyle ?? 'card'}
        onChange={(cardStyle) => onChange({ cardStyle })}
        options={[
          { value: 'card', label: 'Cartão padrão' },
          { value: 'portrait', label: 'Retrato (3:4)' },
          { value: 'minimal', label: 'Lista compacta' },
        ]}
      />

      <SelectField<'2' | '3' | '4' | '5' | '6'>
        label="Colunas"
        value={String(section.columns ?? 4) as '2' | '3' | '4' | '5' | '6'}
        onChange={(v) => onChange({ columns: Number(v) as 2 | 3 | 4 | 5 | 6 })}
        options={[
          { value: '2', label: '2 colunas' },
          { value: '3', label: '3 colunas' },
          { value: '4', label: '4 colunas' },
          { value: '5', label: '5 colunas' },
          { value: '6', label: '6 colunas' },
        ]}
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

      <div className="grid grid-cols-2 gap-2">
        <BooleanField
          label="Exibir cargo"
          value={section.showRole ?? true}
          onChange={(showRole) => onChange({ showRole })}
        />
        <BooleanField
          label="Exibir período"
          value={section.showPeriod ?? true}
          onChange={(showPeriod) => onChange({ showPeriod })}
        />
      </div>

      <SelectField<'2' | '3' | '4' | '5' | '6'>
        label="Linhas da Descrição no Cartão"
        value={String(section.descriptionLines ?? 4) as '2' | '3' | '4' | '5' | '6'}
        onChange={(v) => onChange({ descriptionLines: Number(v) as 2 | 3 | 4 | 5 | 6 })}
        options={[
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

function PeopleGridPreview({ section }: { section: import('./types').SectionOf<'people-grid'> }) {
  const [cards, setCards] = useState<
    Array<{
      title: string;
      description?: string;
      href: string;
      image?: { src: string; alt: string };
      eyebrow?: string;
    }>
  >([]);

  useEffect(() => {
    let active = true;

    if (!section.slugs || section.slugs.length === 0) {
      setCards([]);
      return;
    }

    getPeopleBySlugs(section.slugs)
      .then((people) => {
        if (!active) return;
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
              description: primaryRole?.title ?? p.role ?? undefined,
              href: `/p/${p.slug}`,
              image: p.coverUrl ? { src: p.coverUrl, alt: p.name } : undefined,
              eyebrow: primaryRole?.period ?? undefined,
            };
          })
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [section.slugs, section.roleTitles]);

  const activeCards = section.slugs && section.slugs.length > 0 ? cards : [];

  return (
    <PreviewBand>
      <PreviewHeading
        title={section.title}
        description={section.description}
        align={section.align}
      />
      {activeCards.length > 0 ? (
        <CardGridPreview
          count={activeCards.length}
          columns={section.columns}
          customCards={activeCards}
        />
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
    <div className="rounded-md border border-line-subtle bg-surface p-3">
      <div className="mb-2 flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-2">
          <Briefcase size={12} />
          Cargos a Exibir no Bloco
        </label>
        {selectedRoles.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[10px] text-danger-ink hover:underline cursor-pointer"
          >
            Limpar seleção
          </button>
        )}
      </div>

      <p className="mb-2 text-[10px] text-ink-muted">
        Opcional. Selecione quais cargos devem ser exibidos nos cartões deste bloco (ex: selecione apenas o cargo principal para ocultar outros cargos nesta seção).
      </p>

      {availableRoles.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {availableRoles.map((role) => {
            const isSelected = selectedRoles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-action text-action-contrast shadow-2xs'
                    : 'bg-surface-2 text-ink-muted hover:bg-surface-3 hover:text-ink'
                }`}
              >
                {isSelected && <Check size={11} />}
                {role}
              </button>
            );
          })}
        </div>
      )}

      {/* Digitar cargo livre */}
      <div className="flex gap-1.5 mt-2">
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
          placeholder="Outro cargo (ex: Presidente, Diretor)..."
          className="w-full rounded-sm border border-line bg-page px-2 py-1 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:outline-none"
        />
        <button
          type="button"
          onClick={addCustomRole}
          disabled={!customInput.trim()}
          className="rounded-sm bg-surface-2 px-2.5 py-1 text-xs font-semibold text-ink hover:bg-surface-3 disabled:opacity-40 cursor-pointer"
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
