import { NextResponse } from 'next/server';
import argon2 from 'argon2';
import crypto from 'crypto';
import { logger } from '@/lib/logger';

// ============================================================================
// Tipagens de Fronteira e Domínio
// ============================================================================
interface ProvisioningResponse {
  MEMORIA_CLIENT: string;
  DATABASE_URL: string;
  AUTH_SECRET: string;
  [key: string]: string;
}

interface ClientRecord {
  clientId: string;
  active: boolean;
  hashedToken: string;
  encryptedEnv: string;
}

// ============================================================================
// Serviços Fictícios (Mocks) - Abstrações de Banco e Criptografia
// ============================================================================

/**
 * Simula a busca de um cliente no banco de dados do Control Plane.
 */
async function mockGetClientRecord(clientId: string): Promise<ClientRecord | null> {
  if (clientId !== 'acervo-demo') return null;

  return {
    clientId: 'acervo-demo',
    active: true,
    // Em produção, isso seria um hash gerado via argon2
    // Hash real gerado em laboratório para 'super_secret_token_123'
    hashedToken: '$argon2id$v=19$m=65536,p=4,t=3$ikcZYRHBYR7rz/w6b+85Fw$I0+H86RUlOt90pvbTOeHU4UyRw8IideK+Ag0tfWlEBo',
    // O payload criptografado (AES-256-GCM) em repouso no banco de dados. 
    // Inclui IV, AuthTag e Data real.
    encryptedEnv: JSON.stringify({
      iv: 'zdZQ5As5qvINVITb',
      authTag: 'iKLzhXBgAj3DAJwfDK/doA==',
      encrypted: '3V0+01peZmNnIKzioV48cNGGg8tQI2pLpKJoR8ki/Jeu4SJUzhsL72nSxPuyEaaJjAk4bYpla2WYTqjd1dcKDx+6S/JpGZ/puKu9rJC6XMem68YKd3C1DkW5w5CqS4etgPTnL0WjyGZBciKTcZicjEBXV0GFpinFx+jWX3PgndWMXbzD0AOI79QSspWV/bi1Ivs9t/tgxBCpGgwbhRLpgUa1G6+gansvRbqija6KLt0hOWJXz9LMzlPXHg=='
    }),
  };
}

/**
 * Verifica do token contra o hash armazenado em banco utilizando argon2.
 */
async function mockVerifyToken(rawToken: string, hashedToken: string): Promise<boolean> {
  try {
    return await argon2.verify(hashedToken, rawToken);
  } catch {
    return false;
  }
}

/**
 * Simula a decriptação em memória do payload protegido em repouso.
 * Essa função roda puramente na memória (Server-Side) e joga o lixo fora
 * logo em seguida, evitando vazamento no disco (swap/logs).
 */
async function mockDecryptEnv(encryptedData: string): Promise<ProvisioningResponse> {
  // Simulação de KMS. A chave mestre nunca é exposta, injetada no Node no boot.
  const masterKey = crypto.createHash('sha256').update('master_key_for_control_plane').digest();

  try {
    const parsed = JSON.parse(encryptedData);
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      masterKey,
      Buffer.from(parsed.iv, 'base64')
    );
    
    decipher.setAuthTag(Buffer.from(parsed.authTag, 'base64'));

    let decrypted = decipher.update(parsed.encrypted, 'base64', 'utf8');
    decrypted += decipher.final('utf8');

    return JSON.parse(decrypted) as ProvisioningResponse;
  } catch {
    throw new Error('Falha de Integridade Criptográfica: O payload de ambiente foi violado.');
  }
}

// ============================================================================
// Rota da API (GET)
// ============================================================================

export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production' && process.env.PROVISIONING_ENABLED !== 'true') {
    return NextResponse.json({ error: 'Endpoint desabilitado.' }, { status: 404 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get('client_id');
    const authHeader = request.headers.get('authorization');

    // 1. Verificações de presença (Input Validation)
    if (!clientId) {
      logger.warn('[API/Provisioning] Tentativa de acesso sem client_id.');
      return NextResponse.json({ error: 'Parâmetro client_id obrigatório.' }, { status: 400 });
    }

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.warn(`[API/Provisioning] Token ausente ou mal formatado para o cliente: ${clientId}`);
      return NextResponse.json({ error: 'Autorização requerida.' }, { status: 401 });
    }

    const rawToken = authHeader.replace('Bearer ', '').trim();

    // 2. Busca do registro no banco
    const record = await mockGetClientRecord(clientId);

    if (!record) {
      logger.warn(`[API/Provisioning] Cliente não encontrado: ${clientId}`);
      // Usa 401 ao invés de 404 para não vazar a existência ou não do cliente para invasores
      return NextResponse.json({ error: 'Credenciais inválidas.' }, { status: 401 });
    }

    if (!record.active) {
      logger.warn(`[API/Provisioning] Cliente inativo tentou provisionar: ${clientId}`);
      return NextResponse.json({ error: 'Conta bloqueada ou inativa.' }, { status: 403 });
    }

    // 3. Verificação do Token
    const isValidToken = await mockVerifyToken(rawToken, record.hashedToken);
    
    if (!isValidToken) {
      logger.warn(`[API/Provisioning] Falha de autenticação para o cliente: ${clientId}`);
      return NextResponse.json({ error: 'Credenciais inválidas.' }, { status: 401 });
    }

    // 4. Decriptação Just-in-Time (JIT)
    const envPayload = await mockDecryptEnv(record.encryptedEnv);

    // 5. Resposta Segura
    // Envia o payload em formato JSON que o script Bash jq consegue traduzir para .env
    logger.info(`[API/Provisioning] Provisionamento entregue com sucesso para: ${clientId}`);
    return NextResponse.json(envPayload, { status: 200 });

  } catch (error) {
    // Tratamento estrito de exceção: loga o erro completo no sistema de monitoramento interno,
    // mas retorna uma mensagem genérica para o requisitante, sem vazar Stack Traces ou dados do banco.
    logger.error({ err: error }, '[API/Provisioning] Erro interno durante o provisionamento');
    
    return NextResponse.json(
      { error: 'Ocorreu um erro interno ao processar a requisição de provisionamento.' },
      { status: 500 }
    );
  }
}
