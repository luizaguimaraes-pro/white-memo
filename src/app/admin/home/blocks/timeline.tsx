'use client';

import { LuMilestone as Milestone, LuCalendar as Calendar } from 'react-icons/lu';
import type { BlockDefinition } from './types';
import { AlignField, SelectField, TextField, SectionBadgeFields } from './fields';
import { PreviewBand, PreviewHeading } from './previews';
import { GroupPicker } from './pickers';

export const timelineBlock: BlockDefinition<'timeline'> = {
  label: 'Linha do Tempo',
  icon: Milestone,

  create: () => ({
    type: 'timeline',
    id: 'linha-do-tempo',
    title: 'Linha do Tempo',
    description: 'Acompanhe os marcos e coleções históricas organizados cronologicamente.',
    order: 'asc',
    align: 'left',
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
          suggestions={['História', 'Cronologia', 'Linha do Tempo', 'Trajetória']}
          onChange={(patch) => onChange({ ...section, ...patch })}
        />

        <TextField
          label="Título da seção"
          value={section.title ?? ''}
          onChange={(title) => onChange({ ...section, title })}
          placeholder="Informe o título da seção"
          help="Informe o título exibido no cabeçalho deste bloco na página inicial."
        />

        <TextField
          label="Descrição ou subtítulo"
          value={section.description ?? ''}
          onChange={(description) => onChange({ ...section, description })}
          placeholder="Informe o subtítulo contextual"
          help="Informe um texto descritivo breve para contextualizar a linha do tempo para os visitantes."
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField
            label="Ordenação temporal"
            value={section.order ?? 'asc'}
            onChange={(order) => onChange({ ...section, order: order as 'asc' | 'desc' })}
            options={[
              { value: 'asc', label: 'Cronológica (mais antiga primeiro)' },
              { value: 'desc', label: 'Anticronológica (mais recente primeiro)' },
            ]}
          />

          <AlignField
            value={section.align ?? 'left'}
            onChange={(align) => onChange({ ...section, align })}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink-2">
            Filtrar por grupo específico (opcional)
          </label>
          <GroupPicker
            slug={section.groupSlug ?? ''}
            onChange={(groupSlug) => onChange({ ...section, groupSlug: groupSlug || undefined })}
          />
          <p className="mt-1 text-[11px] text-ink-muted">
            Deixe em branco para exibir todas as coleções datadas do acervo.
          </p>
        </div>

        <TextField
          label="Identificador de âncora (ID)"
          value={section.id ?? 'linha-do-tempo'}
          onChange={(id) => onChange({ ...section, id })}
          help="Usado para rolar diretamente até esta seção (ex.: /#linha-do-tempo)."
        />
      </div>
    );
  },

  Preview({ section }) {
    return (
      <PreviewBand>
        <PreviewHeading
          title={section.title || 'Linha do Tempo'}
          badge={section.badge}
          showBadge={section.showBadge}
          badgeIcon={section.badgeIcon}
          badgeVariant={section.badgeVariant}
          badgeHref={section.badgeHref}
          description={section.description}
          align={section.align}
        />

        <div className="relative border-l-2 border-line-subtle ml-4 pl-6 space-y-6 py-2">
          {[
            { year: '1970', title: 'Fundação e Primeiras Atas', count: '12 itens' },
            { year: '1985', title: 'Expansão e Primeiros Congressos', count: '34 itens' },
            { year: '2000', title: 'Modernização e Acervo Digital', count: '58 itens' },
          ].map((item, idx) => (
            <div key={idx} className="relative">
              <div
                className="absolute -left-[31px] top-1.5 size-3.5 rounded-full bg-action ring-4 ring-page"
                aria-hidden="true"
              />
              <div className="flex items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 rounded bg-action/10 px-2 py-0.5 text-[11px] font-bold text-action">
                  <Calendar className="size-3" />
                  {item.year}
                </span>
                <span className="text-[10px] text-ink-muted">{item.count}</span>
              </div>
              <div className="rounded-lg border border-line bg-surface p-3 text-sm font-semibold text-ink shadow-2xs">
                {item.title}
              </div>
            </div>
          ))}
        </div>
      </PreviewBand>
    );
  },
};
