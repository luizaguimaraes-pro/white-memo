import { describe, it, expect, vi, beforeEach } from 'vitest';

const log = vi.hoisted(() => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock('@/lib/logger', () => log);

import { GET } from '../route';

const CLIENTE = 'acervo-demo';
const TOKEN = 'super_secret_token_123';

function requisicao(query = `?client_id=${CLIENTE}`, headers: Record<string, string> = {}) {
  return new Request(`http://localhost:3000/api/provisioning${query}`, { headers });
}

const comToken = (token = TOKEN) => ({ authorization: `Bearer ${token}` });

beforeEach(() => vi.clearAllMocks());

describe('GET /api/provisioning', () => {
  it('entrega o ambiente decriptado para cliente e token válidos', async () => {
    const resposta = await GET(requisicao(`?client_id=${CLIENTE}`, comToken()));
    expect(resposta.status).toBe(200);

    const corpo = await resposta.json();
    expect(corpo).toHaveProperty('DATABASE_URL');
    expect(corpo).toHaveProperty('AUTH_SECRET');
    expect(corpo).toHaveProperty('MEMORIA_CLIENT');
    expect(log.logger.info).toHaveBeenCalledWith(expect.stringContaining(CLIENTE));
  });

  it('a resposta é plana, para o jq do script bash traduzir em .env', async () => {
    const corpo = await (await GET(requisicao(`?client_id=${CLIENTE}`, comToken()))).json();
    for (const valor of Object.values(corpo)) expect(typeof valor).toBe('string');
  });

  it('sem client_id devolve 400', async () => {
    const resposta = await GET(requisicao('', comToken()));
    expect(resposta.status).toBe(400);
    await expect(resposta.json()).resolves.toEqual({ error: 'Parâmetro client_id obrigatório.' });
  });

  it('sem Authorization devolve 401', async () => {
    const resposta = await GET(requisicao());
    expect(resposta.status).toBe(401);
    await expect(resposta.json()).resolves.toEqual({ error: 'Autorização requerida.' });
  });

  it('esquema diferente de Bearer devolve 401', async () => {
    const resposta = await GET(requisicao(`?client_id=${CLIENTE}`, { authorization: `Basic ${TOKEN}` }));
    expect(resposta.status).toBe(401);
  });

  it('cliente inexistente devolve 401, e não 404 — 404 confirmaria quem existe', async () => {
    const resposta = await GET(requisicao('?client_id=cliente-que-nao-existe', comToken()));
    expect(resposta.status).toBe(401);
    await expect(resposta.json()).resolves.toEqual({ error: 'Credenciais inválidas.' });
  });

  it('token errado devolve 401 com a mesma mensagem de cliente inexistente', async () => {
    const inexistente = await (await GET(requisicao('?client_id=nao-existe', comToken()))).json();
    const tokenErrado = await (
      await GET(requisicao(`?client_id=${CLIENTE}`, comToken('token-errado')))
    ).json();
    // Mensagens distintas permitiriam enumerar clientes.
    expect(tokenErrado).toEqual(inexistente);
  });

  it('token vazio devolve 401 sem chegar a verificar o hash', async () => {
    const resposta = await GET(requisicao(`?client_id=${CLIENTE}`, { authorization: 'Bearer ' }));
    expect(resposta.status).toBe(401);
  });

  it('nunca devolve o hash do token nem o payload cifrado', async () => {
    const corpo = JSON.stringify(await (await GET(requisicao(`?client_id=${CLIENTE}`, comToken()))).json());
    expect(corpo).not.toContain('$argon2id$');
    expect(corpo).not.toContain('authTag');
  });

  it('registra a falha de autenticação nomeando o cliente tentado', async () => {
    await GET(requisicao(`?client_id=${CLIENTE}`, comToken('errado')));
    expect(log.logger.warn).toHaveBeenCalledWith(expect.stringContaining(CLIENTE));
  });

  it('não vaza o token tentado nos logs', async () => {
    await GET(requisicao(`?client_id=${CLIENTE}`, comToken('token-do-invasor')));
    const registrado = [...log.logger.warn.mock.calls, ...log.logger.error.mock.calls].flat().join(' ');
    expect(registrado).not.toContain('token-do-invasor');
  });

  it('desabilita endpoint em produção (404) se PROVISIONING_ENABLED não estiver ativo', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PROVISIONING_ENABLED', '');
    try {
      const res = await GET(requisicao(`?client_id=${CLIENTE}`, comToken()));
      expect(res.status).toBe(404);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
