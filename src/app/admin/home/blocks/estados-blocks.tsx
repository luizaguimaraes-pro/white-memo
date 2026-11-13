'use client';

import { LuMapPin as MapPin, LuBuilding2 as Building2, LuUser as User, LuCalendar as Calendar } from 'react-icons/lu';
import type { BlockDefinition } from './types';
import { SelectField, TextField, AreaField, SectionBadgeFields } from './fields';
import { PreviewBand, PreviewHeading } from './previews';

const BRAZILIAN_STATES = [
  { value: 'alagoas', label: 'Alagoas' },
  { value: 'amapa', label: 'Amapá' },
  { value: 'ceara', label: 'Ceará' },
  { value: 'distrito-federal', label: 'Distrito Federal' },
  { value: 'espirito-santo', label: 'Espírito Santo' },
  { value: 'maranhao', label: 'Maranhão' },
  { value: 'paraiba', label: 'Paraíba' },
  { value: 'pernambuco', label: 'Pernambuco' },
  { value: 'piaui', label: 'Piauí' },
  { value: 'rio-de-janeiro', label: 'Rio de Janeiro' },
  { value: 'rio-grande-do-norte', label: 'Rio Grande do Norte' },
  { value: 'sao-paulo', label: 'São Paulo' },
];

export const estadosGovernadosBlock: BlockDefinition<'estados-governados'> = {
  label: 'Gestões Estaduais',
  icon: MapPin,

  create: () => ({
    type: 'estados-governados',
    id: 'estados-governados',
    title: 'Gestões Estaduais',
    description:
      'Explore a trajetória histórica nas gestões estaduais e confira as lideranças que exerceram mandato em cada unidade da federação:',
    showBadge: true,
    badge: 'Gestões Estaduais',
    groupSlug: 'estados-governados',
  }),

  Editor({ section, onChange }) {
    return (
      <div className="space-y-4">
        <SectionBadgeFields
          showBadge={section.showBadge}
          badge={section.badge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
          suggestions={['Gestões Estaduais', 'Governadores', 'Estados', 'História']}
          onChange={(patch) => onChange({ ...section, ...patch })}
        />

        <TextField
          label="Título da seção"
          value={section.title ?? ''}
          onChange={(title) => onChange({ ...section, title })}
          placeholder="Gestões Estaduais"
          help="Título principal exibido na página."
        />

        <AreaField
          label="Descrição ou texto introdutório"
          value={section.description ?? ''}
          onChange={(description) => onChange({ ...section, description })}
          placeholder="Informe o texto explicativo sobre as gestões estaduais..."
          rows={3}
        />

        <TextField
          label="Slug do Grupo no Acervo"
          value={section.groupSlug ?? 'estados-governados'}
          onChange={(groupSlug) => onChange({ ...section, groupSlug })}
          placeholder="estados-governados"
          help="Identificador do grupo que contém as coleções dos estados no banco de dados."
        />

        <TextField
          label="Identificador de âncora (ID)"
          value={section.id ?? 'estados-governados'}
          onChange={(id) => onChange({ ...section, id })}
          help="Usado para links diretos com hash na página (ex: /#estados-governados)."
        />
      </div>
    );
  },

  Preview({ section }) {
    return (
      <PreviewBand>
        <PreviewHeading
          title={section.title || 'Gestões Estaduais'}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
          description={section.description}
          align={section.align || 'center'}
        />

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {BRAZILIAN_STATES.map((st) => (
            <div
              key={st.value}
              className="flex flex-col items-center rounded-xl border border-line bg-surface p-5 text-center shadow-xs"
            >
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-lg bg-surface-2 text-action">
                <MapPin size={24} />
              </div>
              <span className="text-sm font-bold text-ink">{st.label}</span>
              <span className="mt-1 text-[11px] font-semibold text-ink-muted uppercase">
                Ver Governadores
              </span>
            </div>
          ))}
        </div>
      </PreviewBand>
    );
  },
};

export const estadoDetalheBlock: BlockDefinition<'estado-detalhe'> = {
  label: 'Governadores do Estado',
  icon: Building2,

  create: () => ({
    type: 'estado-detalhe',
    id: 'estado-governadores',
    stateSlug: 'ceara',
    title: 'Ceará',
    description: '',
  }),

  Editor({ section, onChange }) {
    return (
      <div className="space-y-4">
        <SelectField
          label="Estado da Gestão"
          value={section.stateSlug ?? 'ceara'}
          onChange={(stateSlug) => onChange({ ...section, stateSlug })}
          options={BRAZILIAN_STATES}
          help="Selecione o estado cujos governadores e informações serão exibidos."
        />

        <TextField
          label="Título Personalizado (Opcional)"
          value={section.title ?? ''}
          onChange={(title) => onChange({ ...section, title })}
          placeholder="Deixe em branco para usar o nome do estado"
        />

        <AreaField
          label="Descrição Personalizada (Opcional)"
          value={section.description ?? ''}
          onChange={(description) => onChange({ ...section, description })}
          placeholder="Deixe em branco para usar a descrição original cadastrada na coleção do estado"
          rows={3}
        />

        <TextField
          label="Identificador de âncora (ID)"
          value={section.id ?? 'estado-governadores'}
          onChange={(id) => onChange({ ...section, id })}
        />
      </div>
    );
  },

  Preview({ section }) {
    const stateName =
      BRAZILIAN_STATES.find((s) => s.value === section.stateSlug)?.label || 'Ceará';

    return (
      <PreviewBand>
        <div className="mb-8 flex items-center gap-4 rounded-xl border border-line bg-surface p-6 shadow-xs">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-action">
            <Building2 size={32} />
          </div>
          <div>
            <h3 className="font-serif text-2xl font-bold text-ink">{stateName}</h3>
            <span className="text-xs text-ink-muted uppercase tracking-wider font-semibold">
              Gestão Estadual
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <div className="text-xs font-bold uppercase tracking-widest text-ink-muted border-b border-line pb-2">
              Governadores
            </div>
            <div className="flex gap-4 rounded-xl border border-line bg-surface p-4 shadow-xs">
              <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-md bg-surface-2 text-ink-muted">
                <User size={32} />
              </div>
              <div className="flex flex-col justify-center">
                <h4 className="font-serif text-lg font-bold text-ink">Governador(a)</h4>
                <div className="mt-2 inline-flex items-center gap-2 rounded-md bg-surface-2 px-2.5 py-1 text-xs font-bold text-ink">
                  <span>GOVERNADOR</span>
                  <span className="text-ink-muted">•</span>
                  <span className="flex items-center gap-1 text-ink-muted">
                    <Calendar size={11} /> Mandato
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-4 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-widest text-ink-muted border-b border-line pb-2 mb-3">
              Sobre o Estado
            </div>
            <div className="h-24 rounded-md bg-surface-2 mb-3 flex items-center justify-center text-ink-muted text-xs">
              Bandeira de {stateName}
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Histórico e acervo documental sobre as gestões estaduais em {stateName}.
            </p>
          </div>
        </div>
      </PreviewBand>
    );
  },
};

