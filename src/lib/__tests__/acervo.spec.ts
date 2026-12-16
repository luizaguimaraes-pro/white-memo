import { describe, it, expect } from 'vitest';
import {
  STATUS_LABEL,
  STATUS_TOKEN,
  MEDIA_LABEL,
  MEDIA_OPTIONS,
  MEDIA_BADGE_LABEL,
  MEDIA_THUMB_BADGE,
  DATE_PRECISION_LABEL,
  ESTADOS,
  formatItemDate,
  inferPeriodGranularity,
  formatLocation,
  toEmbedUrl,
  isImageMedia,
  resolveMediaType,
  getMediaBadgeLabel,
  getMediaThumbBadge,
  getCompositeMediaLabel,
  getYoutubeVideoId,
  getYoutubeThumbnail,
  getVimeoVideoId,
  isExternalVideoUrl,
  detectVideoMimeType,
  EXTERNAL_VIDEO_MIME,
  getItemCoverUrl,
  resolveDedicatedItemCoverFile,
  filterNonDedicatedCoverFiles,
  ITEM_CUSTOM_COVER_CAPTION,
} from '@/lib/acervo';
import { type PublishStatus, MediaType, type DatePrecision } from '@/generated/prisma';

const utc = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe('acervo — vocabulário de estado e tipo', () => {
  const STATUSES: PublishStatus[] = ['RASCUNHO', 'EM_REVISAO', 'APROVADO', 'PUBLICADO', 'ARQUIVADO'];
  const TYPES: MediaType[] = ['IMAGEM', 'DOCUMENTO', 'LIVRO', 'VIDEO', 'AUDIO', 'MULTIMIDIA'];
  const PRECISIONS: DatePrecision[] = ['DIA', 'MES', 'ANO', 'PERIODO'];

  it('rotula todo estado de publicação do schema', () => {
    for (const status of STATUSES) {
      expect(STATUS_LABEL[status]).toBeTruthy();
      expect(STATUS_TOKEN[status]).toBeTruthy();
    }
    expect(Object.keys(STATUS_LABEL)).toHaveLength(STATUSES.length);
    expect(Object.keys(STATUS_TOKEN)).toHaveLength(STATUSES.length);
  });

  it('rotula todo tipo de mídia e toda precisão de data', () => {
    for (const type of TYPES) expect(MEDIA_LABEL[type]).toBeTruthy();
    for (const precision of PRECISIONS) expect(DATE_PRECISION_LABEL[precision]).toBeTruthy();
  });

  it('deriva as opções do select a partir do rótulo, sem lista paralela', () => {
    expect(MEDIA_OPTIONS).toHaveLength(TYPES.length);
    for (const option of MEDIA_OPTIONS) {
      expect(MEDIA_LABEL[option.value]).toBe(option.label);
    }
  });

  it('não usa token de estado repetido para PUBLICADO e RASCUNHO', () => {
    // Publicado e rascunho pintados igual é o defeito que o token existe para evitar.
    expect(STATUS_TOKEN.PUBLICADO).not.toBe(STATUS_TOKEN.RASCUNHO);
  });
});

describe('formatItemDate', () => {
  it('devolve null quando falta precisão ou data de início', () => {
    expect(formatItemDate(null, utc('1950-01-01'), null)).toBeNull();
    expect(formatItemDate('ANO', null, null)).toBeNull();
    expect(formatItemDate(null, null, null)).toBeNull();
  });

  it('escreve a data completa por extenso em DIA', () => {
    expect(formatItemDate('DIA', utc('1964-03-31'), null)).toBe('31 de março de 1964');
  });

  it('escreve mês e ano em MES, sem inventar o dia', () => {
    expect(formatItemDate('MES', utc('1988-10-01'), null)).toBe('outubro de 1988');
  });

  it('escreve apenas o ano em ANO', () => {
    expect(formatItemDate('ANO', utc('1950-01-01'), null)).toBe('1950');
  });

  it('usa UTC — a data não recua um dia em fuso negativo', () => {
    // 00:00Z de 1º de janeiro vira 31/12 do ano anterior em qualquer fuso a oeste.
    expect(formatItemDate('DIA', utc('2000-01-01'), null)).toBe('1 de janeiro de 2000');
    expect(formatItemDate('ANO', utc('2000-01-01'), null)).toBe('2000');
  });

  it('em PERIODO sem fim informado, diz "a partir de" em vez de mentir encerramento', () => {
    expect(formatItemDate('PERIODO', utc('1979-01-01'), null)).toBe('a partir de 1979');
  });

  it('em PERIODO com início e fim no mesmo ano, colapsa para o ano', () => {
    expect(formatItemDate('PERIODO', utc('1979-01-01'), utc('1979-12-31'))).toBe('1979');
  });

  it('em PERIODO com anos distintos, usa intervalo com travessão', () => {
    expect(formatItemDate('PERIODO', utc('1979-01-01'), utc('1985-12-31'))).toBe('1979–1985');
  });

  it('cobre os doze meses do ano', () => {
    const meses = Array.from({ length: 12 }, (_, index) =>
      formatItemDate('MES', utc(`2020-${String(index + 1).padStart(2, '0')}-01`), null),
    );
    expect(meses).toEqual([
      'janeiro de 2020', 'fevereiro de 2020', 'março de 2020', 'abril de 2020',
      'maio de 2020', 'junho de 2020', 'julho de 2020', 'agosto de 2020',
      'setembro de 2020', 'outubro de 2020', 'novembro de 2020', 'dezembro de 2020',
    ]);
  });

  it('formata período de meses no mesmo ano', () => {
    expect(formatItemDate('PERIODO', utc('2024-03-01'), utc('2024-08-31'))).toBe('março a agosto de 2024');
    expect(formatItemDate('PERIODO', utc('2024-03-01'), utc('2024-03-31'))).toBe('março de 2024');
  });

  it('formata período de meses em anos diferentes', () => {
    expect(formatItemDate('PERIODO', utc('2024-11-01'), utc('2025-02-28'))).toBe('novembro de 2024 a fevereiro de 2025');
  });

  it('formata período de dias no mesmo mês', () => {
    expect(formatItemDate('PERIODO', utc('2026-06-10'), utc('2026-06-15'))).toBe('10/06/2026 a 15/06/2026');
    expect(formatItemDate('PERIODO', utc('2026-06-10'), utc('2026-06-10'))).toBe('10/06/2026');
  });

  it('formata período de dias em meses diferentes do mesmo ano', () => {
    expect(formatItemDate('PERIODO', utc('2026-05-28'), utc('2026-06-03'))).toBe('28/05/2026 a 03/06/2026');
  });

  it('formata período de dias em anos diferentes', () => {
    expect(formatItemDate('PERIODO', utc('2025-12-15'), utc('2026-01-10'))).toBe('15/12/2025 a 10/01/2026');
  });

  it('formata período de dias ou meses sem término com "a partir de"', () => {
    expect(formatItemDate('PERIODO', utc('2024-03-01'), null)).toBe('a partir de março de 2024');
    expect(formatItemDate('PERIODO', utc('2026-06-10'), null)).toBe('a partir de 10/06/2026');
  });
});

describe('inferPeriodGranularity', () => {
  it('deduz ANO quando início é 1º de jan e fim é 31 de dez', () => {
    expect(inferPeriodGranularity(utc('1970-01-01'), utc('1979-12-31'))).toBe('ANO');
    expect(inferPeriodGranularity(utc('1970-01-01'), null)).toBe('ANO');
  });

  it('deduz MES quando início é 1º dia do mês e fim é último dia do mês', () => {
    expect(inferPeriodGranularity(utc('2024-03-01'), utc('2024-08-31'))).toBe('MES');
    expect(inferPeriodGranularity(utc('2024-02-01'), utc('2024-02-29'))).toBe('MES');
  });

  it('deduz DIA quando as datas não são meses ou anos fechados', () => {
    expect(inferPeriodGranularity(utc('2026-06-10'), utc('2026-06-15'))).toBe('DIA');
    expect(inferPeriodGranularity(utc('2026-06-01'), utc('2026-06-15'))).toBe('DIA');
  });
});

describe('formatLocation', () => {
  it('devolve null quando país, estado e cidade estão vazios', () => {
    expect(formatLocation(null, null)).toBeNull();
    expect(formatLocation(null, null, null)).toBeNull();
    expect(formatLocation('', '  ', '')).toBeNull();
  });

  it('permite cidade sem estado (estado opcional)', () => {
    expect(formatLocation(null, 'Recife')).toBe('Recife');
    expect(formatLocation(null, 'Recife', 'Brasil')).toBe('Recife');
  });

  it('devolve só a UF quando não há cidade', () => {
    expect(formatLocation('PE', null)).toBe('PE');
    expect(formatLocation('PE', null, 'Brasil')).toBe('PE');
  });

  it('junta cidade e UF para Brasil ou país omitido', () => {
    expect(formatLocation('PE', 'Recife')).toBe('Recife, PE');
    expect(formatLocation('PE', 'Recife', 'Brasil')).toBe('Recife, PE');
  });

  it('formata localizações internacionais com ou sem estado/cidade', () => {
    expect(formatLocation(null, null, 'China')).toBe('China');
    expect(formatLocation(null, 'Pequim', 'China')).toBe('Pequim, China');
    expect(formatLocation('Guangdong', 'Cantão', 'China')).toBe('Cantão, Guangdong, China');
    expect(formatLocation(null, null, 'Brasil')).toBe('Brasil');
  });
});

describe('ESTADOS', () => {
  it('lista as 27 unidades federativas, sem repetição', () => {
    expect(ESTADOS).toHaveLength(27);
    expect(new Set(ESTADOS.map((e) => e.uf)).size).toBe(27);
  });

  it('usa sigla de duas letras maiúsculas', () => {
    for (const estado of ESTADOS) {
      expect(estado.uf).toMatch(/^[A-Z]{2}$/);
      expect(estado.nome.length).toBeGreaterThan(2);
    }
  });
});

describe('toEmbedUrl', () => {
  it('devolve null para entrada vazia ou inválida', () => {
    expect(toEmbedUrl(null)).toBeNull();
    expect(toEmbedUrl('')).toBeNull();
    expect(toEmbedUrl('não é uma url')).toBeNull();
    expect(toEmbedUrl('   ')).toBeNull();
  });

  it('converte watch do YouTube para nocookie', () => {
    expect(toEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
  });

  it('aceita o domínio móvel e o endereço sem www', () => {
    expect(toEmbedUrl('https://m.youtube.com/watch?v=abc123')).toBe(
      'https://www.youtube-nocookie.com/embed/abc123',
    );
    expect(toEmbedUrl('https://youtube.com/watch?v=abc123')).toBe(
      'https://www.youtube-nocookie.com/embed/abc123',
    );
  });

  it('tolera espaço em volta do endereço colado', () => {
    expect(toEmbedUrl('  https://youtu.be/abc123  ')).toBe(
      'https://www.youtube-nocookie.com/embed/abc123',
    );
  });

  it('converte o encurtador youtu.be', () => {
    expect(toEmbedUrl('https://youtu.be/xyz789')).toBe(
      'https://www.youtube-nocookie.com/embed/xyz789',
    );
  });

  it('aceita um endereço de embed do YouTube que já veio pronto', () => {
    expect(toEmbedUrl('https://www.youtube.com/embed/abc123')).toBe(
      'https://www.youtube-nocookie.com/embed/abc123',
    );
  });

  it('escapa o identificador para não permitir injeção de caminho', () => {
    const embed = toEmbedUrl('https://www.youtube.com/watch?v=../../evil');
    expect(embed).toBe('https://www.youtube-nocookie.com/embed/..%2F..%2Fevil');
    expect(embed).not.toContain('/../');
  });

  it('converte o Vimeo apenas quando o caminho é numérico', () => {
    expect(toEmbedUrl('https://vimeo.com/123456789')).toBe('https://player.vimeo.com/video/123456789');
    expect(toEmbedUrl('https://vimeo.com/channels/staffpicks')).toBeNull();
  });

  it('deixa passar um player do Vimeo já em formato de incorporação', () => {
    expect(toEmbedUrl('https://player.vimeo.com/video/123456789')).toBe(
      'https://player.vimeo.com/video/123456789',
    );
  });

  it('converte links de compartilhamento do IPTVMax para embed', () => {
    expect(toEmbedUrl('https://app.iptvmax.com/s/share?v=TYVDJ0QPL4')).toBe(
      'https://app.iptvmax.com/s/embed?v=TYVDJ0QPL4',
    );
  });

  it('mantém links de embed do IPTVMax', () => {
    expect(toEmbedUrl('https://app.iptvmax.com/s/embed?v=TYVDJ0QPL4')).toBe(
      'https://app.iptvmax.com/s/embed?v=TYVDJ0QPL4',
    );
  });

  it('converte YouTube shorts para embed', () => {
    expect(toEmbedUrl('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
  });

  it('permite URLs válidas de players e incorporações externas', () => {
    expect(toEmbedUrl('https://exemplo.com/embed/video-123')).toBe(
      'https://exemplo.com/embed/video-123',
    );
  });

  it('recusa protocolos perigosos como javascript: e data:', () => {
    expect(toEmbedUrl('javascript:alert(1)')).toBeNull();
    expect(toEmbedUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('converte links de vídeo do Facebook para o player oficial de plugin', () => {
    expect(toEmbedUrl('https://www.facebook.com/watch/?v=123456789')).toBe(
      'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fwatch%2F%3Fv%3D123456789&show_text=false',
    );
    expect(toEmbedUrl('https://fb.watch/xyz123/')).toBe(
      'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffb.watch%2Fxyz123%2F&show_text=false',
    );
  });

  it('mantém URLs de plugin do Facebook garantindo show_text=false', () => {
    expect(
      toEmbedUrl('https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffb.watch%2F123'),
    ).toBe(
      'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffb.watch%2F123&show_text=false',
    );
  });
});

describe('isImageMedia', () => {
  it('reconhece extensões de imagem comuns', () => {
    expect(isImageMedia(undefined, 'foto.jpg')).toBe(true);
    expect(isImageMedia(undefined, 'foto.png')).toBe(true);
    expect(isImageMedia(undefined, 'foto.webp')).toBe(true);
  });

  it('reconhece mimeType de imagem', () => {
    expect(isImageMedia('image/jpeg', undefined)).toBe(true);
    expect(isImageMedia('image/png', undefined)).toBe(true);
  });

  it('reconhece URLs externas HTTP/HTTPS como imagens a menos que sejam documentos/mídias conhecidas', () => {
    expect(isImageMedia(undefined, 'https://images.unsplash.com/photo-1544620347')).toBe(true);
    expect(isImageMedia(undefined, 'https://exemplo.com/capa.jpg')).toBe(true);
    expect(isImageMedia(undefined, 'https://exemplo.com/documento.pdf')).toBe(false);
    expect(isImageMedia(undefined, 'https://exemplo.com/audio.mp3')).toBe(false);
  });
});

describe('acervo — resolveMediaType e badges de formato', () => {
  it('resolve MediaType.IMAGEM corretamente', () => {
    expect(resolveMediaType('image/jpeg', 'foto.jpg')).toBe(MediaType.IMAGEM);
    expect(resolveMediaType(undefined, 'imagem.png')).toBe(MediaType.IMAGEM);
    expect(resolveMediaType('image/webp')).toBe(MediaType.IMAGEM);
  });

  it('resolve MediaType.VIDEO corretamente', () => {
    expect(resolveMediaType('video/mp4', 'filme.mp4')).toBe(MediaType.VIDEO);
    expect(resolveMediaType(undefined, 'clip.webm')).toBe(MediaType.VIDEO);
    expect(resolveMediaType('video/quicktime')).toBe(MediaType.VIDEO);
  });

  it('resolve MediaType.AUDIO corretamente', () => {
    expect(resolveMediaType('audio/mpeg', 'musica.mp3')).toBe(MediaType.AUDIO);
    expect(resolveMediaType(undefined, 'gravação.wav')).toBe(MediaType.AUDIO);
    expect(resolveMediaType('audio/ogg')).toBe(MediaType.AUDIO);
  });

  it('retorna fallback (padrão MediaType.DOCUMENTO) para PDFs e outros tipos', () => {
    expect(resolveMediaType('application/pdf', 'documento.pdf')).toBe(MediaType.DOCUMENTO);
    expect(resolveMediaType('application/msword', 'arquivo.doc')).toBe(MediaType.DOCUMENTO);
    expect(resolveMediaType(undefined, 'relatorio.pdf')).toBe(MediaType.DOCUMENTO);
    expect(resolveMediaType(undefined, 'desconhecido.xyz', MediaType.LIVRO)).toBe(MediaType.LIVRO);
  });

  it('gera rótulos de badge corretos via getMediaBadgeLabel', () => {
    expect(getMediaBadgeLabel('application/pdf', 'relatorio.pdf')).toBe('PDF');
    expect(getMediaBadgeLabel(undefined, 'arquivo.pdf')).toBe('PDF');
    expect(getMediaBadgeLabel('video/mp4', 'video.mp4')).toBe(MEDIA_BADGE_LABEL[MediaType.VIDEO]);
    expect(getMediaBadgeLabel('audio/mpeg', 'audio.mp3')).toBe(MEDIA_BADGE_LABEL[MediaType.AUDIO]);
    expect(getMediaBadgeLabel('image/jpeg', 'foto.jpg')).toBe(MEDIA_BADGE_LABEL[MediaType.IMAGEM]);
    expect(getMediaBadgeLabel('application/vnd.ms-excel', 'planilha.xlsx')).toBe(MEDIA_BADGE_LABEL[MediaType.DOCUMENTO]);
  });

  it('gera mini badges ultra-curtos via getMediaThumbBadge', () => {
    expect(getMediaThumbBadge('application/pdf', 'relatorio.pdf')).toBe('PDF');
    expect(getMediaThumbBadge('video/mp4', 'video.mp4')).toBe(MEDIA_THUMB_BADGE[MediaType.VIDEO]);
    expect(getMediaThumbBadge('audio/mpeg', 'som.mp3')).toBe(MEDIA_THUMB_BADGE[MediaType.AUDIO]);
    expect(getMediaThumbBadge('application/octet-stream', 'arquivo.bin')).toBe(MEDIA_THUMB_BADGE[MediaType.DOCUMENTO]);
  });

  it('gera rótulos compostos para itens heterogêneos (ex: documento + fotos)', () => {
    // 1. Apenas documento
    expect(
      getCompositeMediaLabel(MediaType.DOCUMENTO, [
        { fileName: 'ata.pdf', mimeType: 'application/pdf' },
      ])
    ).toBe('Documento');

    // 2. Documento + várias fotos/imagens (caso do usuário)
    expect(
      getCompositeMediaLabel(MediaType.DOCUMENTO, [
        { fileName: 'discurso.pdf', mimeType: 'application/pdf' },
        { fileName: 'foto1.jpg', mimeType: 'image/jpeg' },
        { fileName: 'foto2.jpg', mimeType: 'image/jpeg' },
      ])
    ).toBe('Documento / Imagem');

    // 3. Documento + vídeo
    expect(
      getCompositeMediaLabel(MediaType.DOCUMENTO, [
        { fileName: 'documento.pdf', mimeType: 'application/pdf' },
        { fileName: 'video.mp4', mimeType: 'video/mp4' },
      ])
    ).toBe('Documento / Vídeo');

    // 4. Apenas imagens
    expect(
      getCompositeMediaLabel(MediaType.IMAGEM, [
        { fileName: 'foto1.jpg', mimeType: 'image/jpeg' },
        { fileName: 'foto2.jpg', mimeType: 'image/jpeg' },
      ])
    ).toBe('Imagem');

    // 5. Sem arquivos informados cai no tipo base
    expect(getCompositeMediaLabel(MediaType.DOCUMENTO, null)).toBe('Documento');
    expect(getCompositeMediaLabel(MediaType.IMAGEM, [])).toBe('Imagem');
  });
});

describe('acervo — utilitários de vídeo externo e miniaturas', () => {
  it('extrai ID de vídeo do YouTube e gera miniatura de alta qualidade', () => {
    expect(getYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYoutubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYoutubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYoutubeVideoId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(getYoutubeVideoId('não-url')).toBeNull();

    expect(getYoutubeThumbnail('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    );
    expect(getYoutubeThumbnail('https://vimeo.com/123456789')).toBeNull();
  });

  it('extrai ID de vídeo do Vimeo', () => {
    expect(getVimeoVideoId('https://vimeo.com/123456789')).toBe('123456789');
    expect(getVimeoVideoId('https://player.vimeo.com/video/123456789')).toBe('123456789');
    expect(getVimeoVideoId('https://vimeo.com/channels/staffpicks')).toBeNull();
  });

  it('identifica URLs de vídeos externos e seus tipos mime', () => {
    expect(isExternalVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(true);
    expect(isExternalVideoUrl('https://vimeo.com/123456789')).toBe(true);
    expect(isExternalVideoUrl('https://app.iptvmax.com/s/share?v=TYVDJ0QPL4')).toBe(true);
    expect(isExternalVideoUrl('foto.jpg')).toBe(false);
    expect(isExternalVideoUrl('documento.pdf')).toBe(false);

    expect(detectVideoMimeType('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      EXTERNAL_VIDEO_MIME.YOUTUBE,
    );
    expect(detectVideoMimeType('https://vimeo.com/123456789')).toBe(
      EXTERNAL_VIDEO_MIME.VIMEO,
    );
    expect(detectVideoMimeType('https://app.iptvmax.com/s/share?v=TYVDJ0QPL4')).toBe(
      EXTERNAL_VIDEO_MIME.IPTVMAX,
    );
  });
});

describe('acervo — capas dedicadas e legadas de vídeos incorporados', () => {
  it('reconhece imagem única legada (sem $$custom_cover$$) como capa de vídeo incorporado', () => {
    const legacyVideo = {
      embedUrl: 'https://app.iptvmax.com/s/embed?v=ABC123',
      files: [
        {
          id: 'f1',
          url: '/api/media/legacy/webp/capa-video.webp',
          thumbnailUrl: '/api/media/legacy/webp/capa-video.webp',
          mimeType: 'image/webp',
          fileName: 'video-legado.jpg',
          caption: null,
        },
      ],
    };

    expect(resolveDedicatedItemCoverFile(legacyVideo)?.id).toBe('f1');
    expect(getItemCoverUrl(legacyVideo)).toBe('/api/media/legacy/webp/capa-video.webp');
    expect(filterNonDedicatedCoverFiles(legacyVideo)).toEqual([]);
  });

  it('reconhece capa legada sem legenda na posição 0 mesmo quando o vídeo possui fotos extras legendadas', () => {
    const legacyEventVideo = {
      embedUrl: 'https://app.iptvmax.com/s/embed?v=DZFXULH304',
      files: [
        {
          id: 'cover-pos0',
          url: '/api/media/assets/item/capa.webp',
          thumbnailUrl: '/api/media/assets/item/capa.webp',
          mimeType: 'image/webp',
          fileName: 'capa.webp',
          caption: null,
        },
        {
          id: 'photo-1',
          url: '/api/media/assets/item/foto1.jpg',
          thumbnailUrl: '/api/media/assets/item/thumbs/foto1.webp',
          mimeType: 'image/jpeg',
          fileName: 'foto1.jpg',
          caption: 'Abertura do seminário',
        },
      ],
    };

    expect(resolveDedicatedItemCoverFile(legacyEventVideo)?.id).toBe('cover-pos0');
    expect(getItemCoverUrl(legacyEventVideo)).toBe('/api/media/assets/item/capa.webp');
    expect(filterNonDedicatedCoverFiles(legacyEventVideo).map((f) => f.id)).toEqual(['photo-1']);
  });

  it('prioriza capa dedicada explícita ($$custom_cover$$) sobre quaisquer outros anexos', () => {
    const item = {
      embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      files: [
        {
          id: 'anexo-1',
          url: '/api/media/foto1.jpg',
          thumbnailUrl: '/api/media/thumbs/foto1.webp',
          mimeType: 'image/jpeg',
          fileName: 'foto1.jpg',
          caption: null,
        },
        {
          id: 'capa-explicita',
          url: '/api/media/capa-oficial.webp',
          thumbnailUrl: '/api/media/thumbs/capa-oficial.webp',
          mimeType: 'image/webp',
          fileName: 'capa-oficial.webp',
          caption: ITEM_CUSTOM_COVER_CAPTION,
        },
      ],
    };

    expect(resolveDedicatedItemCoverFile(item)?.id).toBe('capa-explicita');
    expect(getItemCoverUrl(item)).toBe('/api/media/thumbs/capa-oficial.webp');
    expect(filterNonDedicatedCoverFiles(item).map((f) => f.id)).toEqual(['anexo-1']);
  });

  it('mantém miniatura automática do YouTube quando há apenas fotos extras sem legenda anexadas', () => {
    const ytWithExtras = {
      embedUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      files: [
        {
          id: 'extra-1',
          url: '/api/media/extra1.jpg',
          thumbnailUrl: '/api/media/thumbs/extra1.webp',
          mimeType: 'image/jpeg',
          fileName: 'extra1.jpg',
          caption: null,
        },
        {
          id: 'extra-2',
          url: '/api/media/extra2.jpg',
          thumbnailUrl: '/api/media/thumbs/extra2.webp',
          mimeType: 'image/jpeg',
          fileName: 'extra2.jpg',
          caption: null,
        },
      ],
    };

    expect(resolveDedicatedItemCoverFile(ytWithExtras)).toBeNull();
    expect(getItemCoverUrl(ytWithExtras)).toBe('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
    expect(filterNonDedicatedCoverFiles(ytWithExtras).map((f) => f.id)).toEqual(['extra-1', 'extra-2']);
  });

  it('reconhece extensão .heic e .heif em isImageMedia', () => {
    expect(isImageMedia('image/heic', 'IMG_0001.HEIC')).toBe(true);
    expect(isImageMedia('', 'IMG_0002.heif')).toBe(true);
  });
});
