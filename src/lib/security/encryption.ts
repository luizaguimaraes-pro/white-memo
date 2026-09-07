import crypto from 'node:crypto';

/**
 * Deriva ou carrega uma chave simétrica de 256 bits (32 bytes).
 * 1. Prioridade Máxima: ENCRYPTION_KEY dedicada (se fornecida via .env).
 *    - Se for uma string hexadecimal de 64 caracteres (32 bytes), decodifica diretamente.
 *    - Caso contrário, deriva via SHA-256 com salt de separação de domínio.
 * 2. Fallback de Segurança: Derivação de AUTH_SECRET via SHA-256 com isolamento
 *    de contexto específico (`:white-memo:smtp-vault:v1`).
 */
function getEncryptionKey(): Buffer {
  const dedicated = process.env.ENCRYPTION_KEY?.trim();
  if (dedicated && dedicated.length > 0) {
    if (/^[0-9a-fA-F]{64}$/.test(dedicated)) {
      return Buffer.from(dedicated, 'hex');
    }
    return crypto.createHash('sha256').update(`${dedicated}:white-memo:master-key:v1`).digest();
  }

  const secret = process.env.AUTH_SECRET || 'white-memo-fallback-secret-for-encryption-min-32';
  return crypto.createHash('sha256').update(`${secret}:white-memo:smtp-vault:v1`).digest();
}

/**
 * Criptografa um dado sensível (como senha SMTP) usando AES-256-GCM.
 * Retorna o resultado no formato: `<iv_hex>:<tag_hex>:<ciphertext_hex>`.
 */
export function encryptSecret(plainText: string): string {
  if (!plainText) {
    return '';
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12); // Vetor de inicialização padrão de 96 bits para GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag(); // Tag de autenticação de 128 bits

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decifra um dado previamente criptografado com AES-256-GCM.
 * Valida a integridade da tag de autenticação antes de retornar o texto plano.
 * Retorna string vazia se o formato for inválido ou se a decifragem falhar.
 */
export function decryptSecret(cipherText: string): string {
  if (!cipherText || typeof cipherText !== 'string') {
    return '';
  }

  const parts = cipherText.split(':');
  if (parts.length !== 3) {
    return '';
  }

  const [ivHex, tagHex, encryptedHex] = parts;
  if (!ivHex || !tagHex || !encryptedHex) {
    return '';
  }

  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(tagHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');

    // Validação defensiva dos tamanhos de buffer esperados
    if (iv.length !== 12 || authTag.length !== 16) {
      return '';
    }

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  } catch {
    // Falha de autenticação GCM (tampering ou chave incorreta)
    return '';
  }
}
