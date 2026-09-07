import crypto from 'node:crypto';

/**
 * Gera um token de segurança de alta entropia (Nível NSA / NIST SP 800-63B).
 * Padrão: 32 bytes (256 bits de entropia criptográfica) codificado em hexadecimal.
 */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Computa o hash criptográfico SHA-256 de um token para persistência segura em repouso (Hash-at-Rest).
 * Mesmo em caso de dump ou vazamento do banco de dados, tokens em trânsito não podem ser reconstruídos.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
