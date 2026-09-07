import { describe, it, expect } from 'vitest';
import { MediaType } from '@/generated/prisma';
import {
  getMediaComposition,
  MEDIA_LABEL,
  MEDIA_OPTIONS,
  MEDIA_BADGE_LABEL,
  MEDIA_THUMB_BADGE,
} from '@/lib/acervo';
import { MEDIA_ICON_MAP, getMediaIcon } from '@/components/acervo/media-icons';
import { HiSquare3Stack3D } from 'react-icons/hi2';

describe('Mixed Media & Composição de Mídias Heterogêneas', () => {
  describe('getMediaComposition', () => {
    it('retorna isMixed=false para lista vazia', () => {
      const comp = getMediaComposition([]);
      expect(comp.total).toBe(0);
      expect(comp.isMixed).toBe(false);
      expect(comp.typesPresent).toHaveLength(0);
      expect(comp.summaryText).toBe('');
    });

    it('retorna isMixed=false para acervo exclusivamente de imagens', () => {
      const files = [
        { id: '1', fileName: 'foto1.jpg', mimeType: 'image/jpeg', url: 'https://ex.com/1.jpg' },
        { id: '2', fileName: 'foto2.png', mimeType: 'image/png', url: 'https://ex.com/2.png' },
      ];
      const comp = getMediaComposition(files);
      expect(comp.total).toBe(2);
      expect(comp.isMixed).toBe(false);
      expect(comp.counts.images).toBe(2);
      expect(comp.counts.documents).toBe(0);
      expect(comp.typesPresent).toEqual([MediaType.IMAGEM]);
      expect(comp.summaryText).toBe('2 imagens');
    });

    it('retorna isMixed=false para acervo com único documento (PDF)', () => {
      const files = [
        { id: '1', fileName: 'ata.pdf', mimeType: 'application/pdf', url: 'https://ex.com/ata.pdf' },
      ];
      const comp = getMediaComposition(files);
      expect(comp.total).toBe(1);
      expect(comp.isMixed).toBe(false);
      expect(comp.counts.documents).toBe(1);
      expect(comp.typesPresent).toEqual([MediaType.DOCUMENTO]);
      expect(comp.summaryText).toBe('1 documento');
    });

    it('retorna isMixed=true para acervo contendo documento e imagens', () => {
      const files = [
        { id: '1', fileName: 'dossie.pdf', mimeType: 'application/pdf', url: 'https://ex.com/dossie.pdf' },
        { id: '2', fileName: 'foto_evidencia.jpg', mimeType: 'image/jpeg', url: 'https://ex.com/f1.jpg' },
        { id: '3', fileName: 'anexo.png', mimeType: 'image/png', url: 'https://ex.com/f2.png' },
      ];
      const comp = getMediaComposition(files);
      expect(comp.total).toBe(3);
      expect(comp.isMixed).toBe(true);
      expect(comp.counts.documents).toBe(1);
      expect(comp.counts.images).toBe(2);
      expect(comp.typesPresent).toContain(MediaType.DOCUMENTO);
      expect(comp.typesPresent).toContain(MediaType.IMAGEM);
      expect(comp.summaryText).toBe('1 documento, 2 imagens');
    });

    it('detecta múltiplos tipos (documento, vídeo, áudio, imagem) com pluralização correta', () => {
      const files = [
        { id: '1', fileName: 'relatorio.pdf', mimeType: 'application/pdf', url: 'https://ex.com/doc.pdf' },
        { id: '2', fileName: 'depoimento.mp4', mimeType: 'video/mp4', url: 'https://ex.com/vid.mp4' },
        { id: '3', fileName: 'entrevista.mp3', mimeType: 'audio/mpeg', url: 'https://ex.com/aud.mp3' },
        { id: '4', fileName: 'registro.jpg', mimeType: 'image/jpeg', url: 'https://ex.com/img.jpg' },
      ];
      const comp = getMediaComposition(files);
      expect(comp.total).toBe(4);
      expect(comp.isMixed).toBe(true);
      expect(comp.counts.documents).toBe(1);
      expect(comp.counts.videos).toBe(1);
      expect(comp.counts.audios).toBe(1);
      expect(comp.counts.images).toBe(1);
      expect(comp.typesPresent).toHaveLength(4);
      expect(comp.summaryText).toBe('1 documento, 1 imagem, 1 vídeo, 1 áudio');
    });
  });

  describe('Dicionários e Enums de MediaType.MULTIMIDIA', () => {
    it('possui rótulo amigável em MEDIA_LABEL', () => {
      expect(MEDIA_LABEL[MediaType.MULTIMIDIA]).toBe('Multimídia');
    });

    it('está presente nas opções de seleção MEDIA_OPTIONS', () => {
      const option = MEDIA_OPTIONS.find((opt) => opt.value === MediaType.MULTIMIDIA);
      expect(option).toBeDefined();
      expect(option?.label).toBe('Multimídia');
    });

    it('possui badge em MEDIA_BADGE_LABEL e mini-badge em MEDIA_THUMB_BADGE', () => {
      expect(MEDIA_BADGE_LABEL[MediaType.MULTIMIDIA]).toBe('MULTIMÍDIA');
      expect(MEDIA_THUMB_BADGE[MediaType.MULTIMIDIA]).toBe('MIX');
    });

    it('associa o ícone HiSquare3Stack3D ao tipo MULTIMIDIA em MEDIA_ICON_MAP', () => {
      expect(MEDIA_ICON_MAP[MediaType.MULTIMIDIA]).toBe(HiSquare3Stack3D);
      expect(getMediaIcon(MediaType.MULTIMIDIA)).toBe(HiSquare3Stack3D);
    });
  });
});
