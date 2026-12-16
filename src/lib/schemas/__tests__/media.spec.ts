import { describe, it, expect } from 'vitest';
import {
  validateMediaFile,
  uploadRequestSchema,
  MAX_VIDEO_BYTES,
} from '../media';
import { MediaType } from '@/generated/prisma';

describe('Media Schema & File Validation (Zero Trust)', () => {
  const MAX_BYTES = 25 * 1024 * 1024; // 25 MB

  it('deve aceitar documentos válidos dentro da cota de 25 MB', () => {
    const pdfFile = { name: 'ata-plenaria-1974.pdf', size: 5 * 1024 * 1024, type: 'application/pdf' };
    const docxFile = {
      name: 'estatuto-revisado.docx',
      size: 2 * 1024 * 1024,
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };

    const resPdf = validateMediaFile(pdfFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(resPdf.valid).toBe(true);
    if (resPdf.valid) {
      expect(resPdf.category).toBe(MediaType.DOCUMENTO);
      expect(resPdf.isVideo).toBe(false);
    }

    const resDocx = validateMediaFile(docxFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(resDocx.valid).toBe(true);
    if (resDocx.valid) {
      expect(resDocx.category).toBe(MediaType.DOCUMENTO);
    }
  });

  it('deve aceitar fotografias e imagens válidas', () => {
    const jpgFile = { name: 'fachada-sede-1980.jpg', size: 3 * 1024 * 1024, type: 'image/jpeg' };
    const webpFile = { name: 'solenidade.webp', size: 1 * 1024 * 1024, type: 'image/webp' };

    const resJpg = validateMediaFile(jpgFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(resJpg.valid).toBe(true);
    if (resJpg.valid) {
      expect(resJpg.category).toBe(MediaType.IMAGEM);
      expect(resJpg.isVideo).toBe(false);
    }

    const resWebp = validateMediaFile(webpFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(resWebp.valid).toBe(true);
    if (resWebp.valid) {
      expect(resWebp.category).toBe(MediaType.IMAGEM);
    }

    const heicFile = { name: 'IMG_4021.HEIC', size: 2 * 1024 * 1024, type: 'image/heic' };
    const resHeic = validateMediaFile(heicFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(resHeic.valid).toBe(true);
    if (resHeic.valid) {
      expect(resHeic.category).toBe(MediaType.IMAGEM);
      expect(resHeic.isVideo).toBe(false);
    }

    const heicNoMime = { name: 'IMG_4022.heic', size: 1024 * 1024, type: '' };
    const resHeicNoMime = validateMediaFile(heicNoMime, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(resHeicNoMime.valid).toBe(true);
    if (resHeicNoMime.valid) {
      expect(resHeicNoMime.category).toBe(MediaType.IMAGEM);
    }
  });

  it('deve aceitar áudios e gravações dentro do limite', () => {
    const audioFile = { name: 'discurso-posse.mp3', size: 12 * 1024 * 1024, type: 'audio/mpeg' };

    const res = validateMediaFile(audioFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.category).toBe(MediaType.AUDIO);
      expect(res.isVideo).toBe(false);
    }
  });

  it('deve aceitar vídeos de grande porte até 50 GB', () => {
    const videoFile = {
      name: 'congresso-completo.mp4',
      size: 4 * 1024 * 1024 * 1024, // 4 GB
      type: 'video/mp4',
    };

    const res = validateMediaFile(videoFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(true);
    if (res.valid) {
      expect(res.category).toBe(MediaType.VIDEO);
      expect(res.isVideo).toBe(true);
    }
  });

  it('deve rejeitar arquivos vazios (0 bytes)', () => {
    const emptyFile = { name: 'vazio.pdf', size: 0, type: 'application/pdf' };
    const res = validateMediaFile(emptyFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.reason).toBe('EMPTY_FILE');
      expect(res.message).toMatch(/está vazio \(0 bytes\)/i);
    }
  });

  it('deve rejeitar arquivos executáveis e scripts perigosos', () => {
    const dangerFiles = [
      { name: 'malware.exe', size: 1024, type: 'application/x-msdownload' },
      { name: 'script.sh', size: 500, type: 'application/x-sh' },
      { name: 'backdoor.php', size: 2048, type: 'application/x-php' },
      { name: 'payload.bat', size: 100, type: 'text/plain' },
    ];

    for (const file of dangerFiles) {
      const res = validateMediaFile(file, MAX_BYTES, MAX_VIDEO_BYTES);
      expect(res.valid).toBe(false);
      if (!res.valid) {
        expect(res.reason).toBe('DANGEROUS_EXTENSION');
        expect(res.message).toMatch(/não são permitidos por segurança/i);
      }
    }
  });

  it('deve detectar e bloquear ataque de dupla extensão oculta', () => {
    const doubleExtFile = {
      name: 'documento-legitimo.php.jpg',
      size: 10240,
      type: 'image/jpeg',
    };

    const res = validateMediaFile(doubleExtFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.reason).toBe('DANGEROUS_EXTENSION');
      expect(res.message).toMatch(/extensão executável oculta/i);
    }
  });

  it('deve rejeitar formatos não permitidos (ex: ZIP, ISO, APK)', () => {
    const unsupportedFile = {
      name: 'backup.zip',
      size: 10240,
      type: 'application/zip',
    };

    const res = validateMediaFile(unsupportedFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.reason).toBe('UNSUPPORTED_FORMAT');
      expect(res.message).toMatch(/não é suportado/i);
    }
  });

  it('deve rejeitar documento ou imagem que exceda a cota de 25 MB', () => {
    const oversizedDoc = {
      name: 'livro-gigante.pdf',
      size: 30 * 1024 * 1024, // 30 MB
      type: 'application/pdf',
    };

    const res = validateMediaFile(oversizedDoc, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.reason).toBe('EXCEEDS_SIZE');
      expect(res.message).toMatch(/excede o limite máximo de 25 MB permitido para documentos/i);
    }
  });

  it('deve rejeitar vídeo que exceda o limite de 50 GB', () => {
    const oversizedVideo = {
      name: 'acervo-bruto.mp4',
      size: 51 * 1024 * 1024 * 1024, // 51 GB
      type: 'video/mp4',
    };

    const res = validateMediaFile(oversizedVideo, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.reason).toBe('EXCEEDS_SIZE');
      expect(res.message).toMatch(/excede o limite máximo de 50 GB/i);
    }
  });

  it('deve rejeitar nomes com caracteres de Directory Traversal', () => {
    const traversalFile = {
      name: '../../etc/passwd.pdf',
      size: 1024,
      type: 'application/pdf',
    };

    const res = validateMediaFile(traversalFile, MAX_BYTES, MAX_VIDEO_BYTES);
    expect(res.valid).toBe(false);
    if (!res.valid) {
      expect(res.reason).toBe('INVALID_FILENAME');
      expect(res.message).toMatch(/caracteres de caminho inválidos/i);
    }
  });

  it('deve validar uploadRequestSchema com Zod', () => {
    const valid = uploadRequestSchema.safeParse({
      fileName: 'documento-historico.pdf',
      fileType: 'application/pdf',
      fileSize: 1024 * 1024,
    });
    expect(valid.success).toBe(true);

    const invalidType = uploadRequestSchema.safeParse({
      fileName: 'exploit.exe',
      fileType: 'application/x-msdownload',
      fileSize: 1024,
    });
    expect(invalidType.success).toBe(false);
  });
});
