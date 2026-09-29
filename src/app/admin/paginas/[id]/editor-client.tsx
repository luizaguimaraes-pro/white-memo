'use client';

import React from 'react';
import { PageEditor } from '@/components/admin/page-editor';
import {
  savePageSections,
  publishPage,
  uploadPageImageAction,
  importPageImageByUrlAction,
  deletePageImageAction,
} from '../actions';
import type { MemoriaConfig, PageSection } from '@/lib/brand/contract';
import type { SkinPreset } from '@/lib/brand/skins';
import { PublishStatus } from '@/generated/prisma';

interface CustomPageEditorClientProps {
  page: {
    id: string;
    slug: string;
    title: string;
    status?: PublishStatus;
    sections: PageSection[];
  };
  config: MemoriaConfig;
  skin: SkinPreset;
}

export function CustomPageEditorClient({ page, config, skin }: CustomPageEditorClientProps) {
  const scope = `pages/${page.slug}`;

  return (
    <PageEditor
      initialSections={page.sections}
      config={config}
      skin={skin}
      onSave={async (json) => savePageSections(page.id, json)}
      status={page.status}
      onPublish={async (publish) => publishPage(page.id, publish)}
      previewUrl={`/${page.slug}`}
      mediaScope={scope}
      palette="page"
      title={`Editar Página: ${page.title}`}
      backHref="/admin/paginas"
      backLabel="Páginas"
      uploadImage={async (file, subCategory) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('scope', scope);
        formData.append('subCategory', subCategory || 'geral');
        return uploadPageImageAction(formData);
      }}
      importImageByUrl={async (url, subCategory) => {
        return importPageImageByUrlAction(url, scope, subCategory || 'geral');
      }}
      deleteImage={async (url) => {
        return deletePageImageAction(url);
      }}
    />
  );
}
