import { describe, it, expect, vi, beforeEach } from 'vitest';

const log = vi.hoisted(() => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock('@/lib/logger', () => log);

import { POST } from '../route';

const TOKEN = 'telemetry_secret_token';

function requisicao(
  headers: Record<string, string>,
  body: unknown = { uptime: 1200, disco: '42%' },
  raw?: string,
) {
  return new Request('http://localhost:3000/api/telemetry', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: raw ?? JSON.stringify(body),
  });
}

const autorizado = { authorization: `Bearer ${TOKEN}`, 'x-client-id': 'acervo-demo' };

beforeEach(() => vi.clearAllMocks());

describe('POST /api/telemetry', () => {
  it('aceita o heartbeat autenticado e devolve 201 com o horário de recepção', async () => {
    const resposta = await POST(requisicao(autorizado));
    expect(resposta.status).toBe(201);

    const corpo = await resposta.json();
    expect(corpo.status).toBe('ok');
    expect(() => new Date(corpo.receivedAt).toISOString()).not.toThrow();
  });

  it('registra o cliente e as métricas em log estruturado', async () => {
    await POST(requisicao(autorizado, { uptime: 99 }));
    expect(log.logger.info).toHaveBeenCalledWith(
      { client: 'acervo-demo', metrics: { uptime: 99 } },
      expect.stringContaining('Heartbeat'),
    );
  });

  it('sem x-client-id devolve 400 — não dá para atribuir a métrica a ninguém', async () => {
    const resposta = await POST(requisicao({ authorization: `Bearer ${TOKEN}` }));
    expect(resposta.status).toBe(400);
    await expect(resposta.json()).resolves.toEqual({ error: 'Client ID ausente' });
    expect(log.logger.warn).toHaveBeenCalled();
  });

  it('sem Authorization devolve 401', async () => {
    const resposta = await POST(requisicao({ 'x-client-id': 'acervo-demo' }));
    expect(resposta.status).toBe(401);
    await expect(resposta.json()).resolves.toEqual({ error: 'Token inválido' });
  });

  it('esquema de autorização diferente de Bearer devolve 401', async () => {
    const resposta = await POST(
      requisicao({ authorization: `Basic ${TOKEN}`, 'x-client-id': 'acervo-demo' }),
    );
    expect(resposta.status).toBe(401);
  });

  it('token errado devolve 401 com mensagem genérica', async () => {
    const resposta = await POST(
      requisicao({ authorization: 'Bearer token-errado', 'x-client-id': 'acervo-demo' }),
    );
    expect(resposta.status).toBe(401);
    await expect(resposta.json()).resolves.toEqual({ error: 'Acesso negado' });
  });

  it('a checagem do client-id vem antes da do token — 400 vence 401', async () => {
    const resposta = await POST(requisicao({ authorization: 'Bearer errado' }));
    expect(resposta.status).toBe(400);
  });

  it('tolera espaço em volta do token', async () => {
    const resposta = await POST(
      requisicao({ authorization: `Bearer  ${TOKEN}  `, 'x-client-id': 'acervo-demo' }),
    );
    expect(resposta.status).toBe(201);
  });

  it('corpo que não é JSON devolve 500 sem derrubar o processo', async () => {
    const resposta = await POST(requisicao(autorizado, undefined, 'isto não é json'));
    expect(resposta.status).toBe(500);
    await expect(resposta.json()).resolves.toEqual({ error: 'Erro interno' });
    expect(log.logger.error).toHaveBeenCalled();
  });

  it('não vaza o token recebido no log de falha', async () => {
    await POST(requisicao({ authorization: 'Bearer segredo-vazado', 'x-client-id': 'acervo-demo' }));
    const registrado = log.logger.warn.mock.calls.flat().join(' ');
    expect(registrado).not.toContain('segredo-vazado');
  });

  it('rejeita o token demo em produção quando TELEMETRY_SECRET não está configurado', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TELEMETRY_SECRET', '');
    try {
      const res = await POST(requisicao(autorizado));
      expect(res.status).toBe(401);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
