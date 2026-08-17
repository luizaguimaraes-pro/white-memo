'use client';

import { Image as ImageIcon, Search as SearchIcon } from 'lucide-react';
import type { BlockDefinition } from './types';
import { AlignField, TextField, ImageUploadField } from './fields';
import { PreviewMissing } from './previews';

export const bannerBlock: BlockDefinition<'banner'> = {
  label: 'Banner de imagem',
  icon: ImageIcon,
  create: () => ({ type: 'banner', image: { src: '', alt: '' } }),

  Editor: ({ section, onChange }) => (
    <>
      <ImageUploadField
        label="Imagem do Banner (Upload)"
        value={section.image?.src}
        onChange={(src) => onChange({ image: { src: src ?? '', alt: section.image?.alt ?? '' } })}
        help="O arquivo é armazenado na pasta home/ no MinIO e registrado no banco de dados."
      />
      <TextField
        label="Texto alternativo"
        value={section.image?.alt}
        onChange={(alt) => onChange({ image: { src: section.image?.src ?? '', alt } })}
        // O contrato exige `alt` em `ImageRef` porque acessibilidade é requisito
        // de licitação. Aqui é banner de divulgação, não decoração: ele carrega
        // informação e precisa ser lido por leitor de tela.
        help="Obrigatório. Descreva o que a peça comunica — é o que o leitor de tela anuncia."
      />
      <TextField
        label="Link de destino"
        value={section.href}
        onChange={(href) => onChange({ href: href || undefined })}
      />
    </>
  ),

  Preview: ({ section }) =>
    section.image?.src ? (
      <section className="container-memo my-6">
        <div className="overflow-hidden rounded-2xl border border-line-subtle shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={section.image.src}
            alt={section.image.alt || ''}
            className="h-auto max-h-[360px] md:max-h-[400px] w-full object-cover"
          />
        </div>
      </section>
    ) : (
      <PreviewMissing>Banner sem imagem — faça upload no painel de propriedades.</PreviewMissing>
    ),
};

export const searchBlock: BlockDefinition<'search'> = {
  label: 'Barra de busca',
  icon: SearchIcon,
  create: () => ({ type: 'search', placeholder: 'Buscar no acervo…' }),

  Editor: ({ section, onChange }) => (
    <>
      <TextField
        label="Texto de exemplo do campo"
        value={section.placeholder}
        onChange={(placeholder) => onChange({ placeholder })}
      />
      <AlignField value={section.align} onChange={(align) => onChange({ align })} />
    </>
  ),

  Preview: ({ section }) => (
    <section className="pt-12 pb-10">
      <div className="container-memo">
        <div className={section.align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'}>
          <div className="relative flex items-center">
            <SearchIcon className="absolute left-4 text-ink-muted" size={20} />
            <input
              type="text"
              disabled
              placeholder={section.placeholder || 'Pesquise por palavras-chave…'}
              className="w-full rounded-full border border-line bg-surface py-4 pr-6 pl-12 text-lg shadow-sm"
            />
          </div>
        </div>
      </div>
    </section>
  ),
};
