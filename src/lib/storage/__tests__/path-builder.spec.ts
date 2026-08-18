import { describe, it, expect } from 'vitest';
import { buildStorageKey, sanitizeStorageFilename, generateStorageId } from '../path-builder';
import { StorageFolder, MediaVariant } from '../contracts';

describe('Storage Path Builder (Hierarquia de Pastas no Bucket)', () => {
  const fixedDate = new Date('2026-08-18T14:00:00Z');

  it('gera identificadores padronizados (generateStorageId)', () => {
    const id1 = generateStorageId();
    const id2 = generateStorageId();
    expect(id1).toMatch(/^c[a-z0-9]{20,24}$/);
    expect(id2).toMatch(/^c[a-z0-9]{20,24}$/);
    expect(id1).not.toBe(id2);
  });

  it('sanitiza nomes de arquivo preservando extensão segura', () => {
    expect(sanitizeStorageFilename('Foto Antiga de São Paulo 1920!.JPG')).toBe('foto-antiga-de-sao-paulo-1920.jpg');
    expect(sanitizeStorageFilename('Ata de Reunião #04 (Versão Final).PDF')).toBe('ata-de-reuniao-04-versao-final.pdf');
  });

  it('constrói caminhos hierárquicos para o Acervo particionado por ano/mês/id', () => {
    const masterKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId: 'file-123',
      originalName: 'Planta Urbana 1950.png',
      date: fixedDate,
      variant: MediaVariant.MASTER,
    });

    expect(masterKey).toBe('acervos/2026/08/file-123/originals/planta-urbana-1950.png');

    const thumbKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId: 'file-123',
      originalName: 'Planta Urbana 1950.png',
      date: fixedDate,
      variant: MediaVariant.THUMBNAIL,
    });

    expect(thumbKey).toBe('acervos/2026/08/file-123/thumbs/file-123.webp');
  });

  it('constrói caminhos para capa de documentos dentro da subpasta capa/ do mesmo arquivo', () => {
    const docCoverMasterKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId: 'doc-pdf-456',
      originalName: 'Capa Ilustrada.jpg',
      date: fixedDate,
      variant: MediaVariant.DOC_COVER,
    });

    expect(docCoverMasterKey).toBe('acervos/2026/08/doc-pdf-456/capa/originals/capa-ilustrada.jpg');

    const docCoverThumbKey = buildStorageKey(StorageFolder.ACERVOS, {
      fileId: 'doc-pdf-456',
      originalName: 'Capa Ilustrada.jpg',
      date: fixedDate,
      variant: MediaVariant.DOC_COVER_THUMBNAIL,
    });

    expect(docCoverThumbKey).toBe('acervos/2026/08/doc-pdf-456/capa/thumbs/doc-pdf-456.webp');
  });

  it('constrói caminhos estruturados para Coleções', () => {
    const key = buildStorageKey(StorageFolder.COLECOES, {
      slug: 'plantas-urbanas',
      fileId: 'col-456',
      ext: 'webp',
    });

    expect(key).toBe('colecoes/plantas-urbanas/capa_col-456.webp');
  });

  it('constrói caminhos estruturados para Grupos', () => {
    const key = buildStorageKey(StorageFolder.GRUPOS, {
      slug: 'fotografia-historica',
      fileId: 'grp-789',
      ext: 'jpg',
    });

    expect(key).toBe('grupos/fotografia-historica/capa_grp-789.jpg');
  });

  it('constrói caminhos para Personalidades (Capa e Álbum)', () => {
    const capaKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
      slug: 'chico-science',
      fileId: 'per-111',
      ext: 'webp',
    });
    expect(capaKey).toBe('personalidades/chico-science/capa_per-111.webp');

    const albumMasterKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
      slug: 'chico-science',
      subCategory: 'album',
      fileId: 'album-222',
      originalName: 'Show no Central Park 1995.jpg',
      variant: MediaVariant.MASTER,
    });
    expect(albumMasterKey).toBe('personalidades/chico-science/album/album-222/originals/show-no-central-park-1995.jpg');

    const albumThumbKey = buildStorageKey(StorageFolder.PERSONALIDADES, {
      slug: 'chico-science',
      subCategory: 'album',
      fileId: 'album-222',
      variant: MediaVariant.THUMBNAIL,
    });
    expect(albumThumbKey).toBe('personalidades/chico-science/album/album-222/thumbs/album-222.webp');
  });

  it('constrói caminhos para Marca e Identidade Visual', () => {
    const logoKey = buildStorageKey(StorageFolder.MARCA, {
      subCategory: 'logos',
      fileId: 'logo-principal',
      ext: 'svg',
    });
    expect(logoKey).toBe('marca/logos/logo-principal.svg');
  });
});
