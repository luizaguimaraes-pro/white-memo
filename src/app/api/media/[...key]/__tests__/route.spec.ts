import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mockClient } from 'aws-sdk-client-mock';
import { S3Client, GetObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { NextRequest } from 'next/server';
import { Readable } from 'node:stream';
import { GET, HEAD } from '../route';

const s3 = mockClient(S3Client);

/** Corpo do S3 com a mesma superfície que o route handler usa. */
function corpo(conteudo = 'binário') {
  return {
    transformToWebStream: () =>
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(conteudo));
          controller.close();
        },
      }),
  };
}

/** Cria um Node.js Readable stream real para testar o adaptador seguro createSafeWebStream */
function corpoNode(conteudo = 'conteúdo binário node') {
  return Readable.from([Buffer.from(conteudo)]);
}

function requisicao(caminho = 'acervos/2026/03/foto.png', headers: Record<string, string> = {}) {
  return new NextRequest(`http://localhost:3000/api/media/${caminho}`, { headers });
}

const contexto = (chave: string[]) => ({ params: Promise.resolve({ key: chave }) });

beforeEach(() => {
  s3.reset();
  vi.restoreAllMocks();
});

describe('GET /api/media/[...key]', () => {
  it('remonta a chave do objeto a partir do caminho capturado', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never, ContentType: 'image/png' });

    await GET(requisicao(), contexto(['acervos', '2026', '03', 'foto.png']));

    const entrada = s3.commandCalls(GetObjectCommand)[0].args[0].input;
    expect(entrada.Key).toBe('acervos/2026/03/foto.png');
    expect(entrada.Bucket).toBe('whitememo-local');
  });

  it('devolve 200 com o conteúdo transmitido do storage', async () => {
    s3.on(GetObjectCommand).resolves({
      Body: corpo('conteúdo do arquivo') as never,
      ContentType: 'image/png',
      ContentLength: 19,
    });

    const resposta = await GET(requisicao(), contexto(['acervos', 'foto.png']));

    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('Content-Type')).toBe('image/png');
    expect(resposta.headers.get('Content-Length')).toBe('19');
    await expect(resposta.text()).resolves.toBe('conteúdo do arquivo');
  });

  it('injeta cabeçalho X-Content-Type-Options: nosniff para prevenir MIME-sniffing', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never, ContentType: 'image/png' });
    const resposta = await GET(requisicao(), contexto(['acervos', 'foto.png']));
    expect(resposta.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('injeta Content-Security-Policy sandbox para arquivos SVG (anti-XSS)', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never, ContentType: 'image/svg+xml' });
    const resposta = await GET(requisicao('acervos/logo.svg'), contexto(['acervos', 'logo.svg']));
    expect(resposta.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(resposta.headers.get('Content-Security-Policy')).toContain('sandbox');
  });

  it('transmite corretamente streams nativas Node.js com createSafeWebStream', async () => {
    s3.on(GetObjectCommand).resolves({
      Body: corpoNode('transmissao-node') as never,
      ContentType: 'video/mp4',
      ContentLength: 16,
    });

    const resposta = await GET(requisicao(), contexto(['acervos', 'video.mp4']));

    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('Content-Type')).toBe('video/mp4');
    await expect(resposta.text()).resolves.toBe('transmissao-node');
  });

  it('marca a resposta como imutável — a chave carrega o UUID do arquivo', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never });
    const resposta = await GET(requisicao(), contexto(['acervos', 'foto.png']));
    expect(resposta.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  });

  it('anuncia suporte a intervalo mesmo quando o storage não anuncia', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never });
    const resposta = await GET(requisicao(), contexto(['acervos', 'video.mp4']));
    expect(resposta.headers.get('Accept-Ranges')).toBe('bytes');
  });

  it('repassa o Range ao storage — é o que faz o vídeo abrir sem baixar inteiro', async () => {
    s3.on(GetObjectCommand).resolves({
      Body: corpo() as never,
      ContentRange: 'bytes 0-1023/8192',
      AcceptRanges: 'bytes',
      ContentType: 'video/mp4',
    });

    const resposta = await GET(
      requisicao('acervos/video.mp4', { range: 'bytes=0-1023' }),
      contexto(['acervos', 'video.mp4']),
    );

    expect(s3.commandCalls(GetObjectCommand)[0].args[0].input.Range).toBe('bytes=0-1023');
    expect(resposta.status).toBe(206);
    expect(resposta.headers.get('Content-Range')).toBe('bytes 0-1023/8192');
  });

  it('sem Range na requisição, não manda Range ao storage', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never });
    await GET(requisicao(), contexto(['acervos', 'foto.png']));
    expect(s3.commandCalls(GetObjectCommand)[0].args[0].input.Range).toBeUndefined();
  });

  it('Range pedido mas storage sem intervalo devolve 200, não 206 mentiroso', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never });
    const resposta = await GET(
      requisicao('acervos/a.png', { range: 'bytes=0-10' }),
      contexto(['acervos', 'a.png']),
    );
    expect(resposta.status).toBe(200);
  });

  it('objeto sem corpo devolve 404', async () => {
    s3.on(GetObjectCommand).resolves({ Body: undefined });
    const resposta = await GET(requisicao(), contexto(['acervos', 'sumido.png']));
    expect(resposta.status).toBe(404);
    await expect(resposta.text()).resolves.toContain('não encontrado');
  });

  it('falha do storage vira 500 sem vazar detalhe interno', async () => {
    s3.on(GetObjectCommand).rejects(new Error('Internal storage error: account 123'));
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const resposta = await GET(requisicao(), contexto(['acervos', 'x.png']));

    expect(resposta.status).toBe(500);
    const corpoTexto = await resposta.text();
    expect(corpoTexto).toBe('Erro interno ao carregar a mídia.');
    expect(corpoTexto).not.toContain('account 123');
  });

  it('não emite Content-Type nem Content-Length quando o storage não informa', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo() as never });
    const resposta = await GET(requisicao(), contexto(['acervos', 'x']));
    expect(resposta.headers.get('Content-Type')).toBeNull();
    expect(resposta.headers.get('Content-Length')).toBeNull();
  });

  it('preserva Content-Length zero em vez de omitir', async () => {
    s3.on(GetObjectCommand).resolves({ Body: corpo('') as never, ContentLength: 0 });
    const resposta = await GET(requisicao(), contexto(['acervos', 'vazio']));
    expect(resposta.headers.get('Content-Length')).toBe('0');
  });

  it('retorna 304 Not Modified se If-None-Match coincidir com ETag', async () => {
    s3.on(GetObjectCommand).resolves({
      Body: corpo() as never,
      ETag: '"hash-12345"',
    });

    const resposta = await GET(
      requisicao('acervos/foto.png', { 'if-none-match': '"hash-12345"' }),
      contexto(['acervos', 'foto.png']),
    );

    expect(resposta.status).toBe(304);
  });
});

describe('HEAD /api/media/[...key]', () => {
  it('retorna cabeçalhos de metadados sem corpo para pré-inspeção do player', async () => {
    s3.on(HeadObjectCommand).resolves({
      ContentType: 'video/mp4',
      ContentLength: 70679624,
      AcceptRanges: 'bytes',
      ETag: '"video-tag-999"',
    });

    const resposta = await HEAD(requisicao(), contexto(['acervos', 'corte.mp4']));

    expect(resposta.status).toBe(200);
    expect(resposta.headers.get('Content-Type')).toBe('video/mp4');
    expect(resposta.headers.get('Content-Length')).toBe('70679624');
    expect(resposta.headers.get('Accept-Ranges')).toBe('bytes');
    expect(resposta.headers.get('ETag')).toBe('"video-tag-999"');
    expect(resposta.body).toBeNull();
  });

  it('retorna 404 quando o objeto não existe em requisições HEAD', async () => {
    const notFoundError = new Error('NotFound');
    notFoundError.name = 'NotFound';
    s3.on(HeadObjectCommand).rejects(notFoundError);

    const resposta = await HEAD(requisicao(), contexto(['acervos', 'nao-existe.mp4']));
    expect(resposta.status).toBe(404);
  });

  it('injeta cabeçalhos de segurança nosniff e CSP para SVG em requisições HEAD', async () => {
    s3.on(HeadObjectCommand).resolves({ ContentType: 'image/svg+xml' });
    const resposta = await HEAD(requisicao('acervos/logo.svg'), contexto(['acervos', 'logo.svg']));
    expect(resposta.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(resposta.headers.get('Content-Security-Policy')).toContain('sandbox');
  });
});
