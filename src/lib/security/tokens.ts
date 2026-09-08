import crypto from 'node:crypto';

/** Gera token criptográfico com alta entropia (32 bytes padrão). */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/** Hash SHA-256 para persistência segura de tokens em repouso. */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** Comparação de strings em tempo constante imune a vazamento de tamanho. */
export function timingSafeEqualString(known: string, candidate: string): boolean {
  if (typeof known !== 'string' || typeof candidate !== 'string') {
    return false;
  }
  const ephemeralKey = crypto.randomBytes(32);
  const hashKnown = crypto.createHmac('sha256', ephemeralKey).update(known).digest();
  const hashCandidate = crypto.createHmac('sha256', ephemeralKey).update(candidate).digest();

  return crypto.timingSafeEqual(hashKnown, hashCandidate);
}

/** Assina payload com HMAC-SHA256. */
export function signPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

/** Verifica assinatura HMAC-SHA256 em tempo constante. */
export function verifySignature(payload: string, signature: string, secret: string): boolean {
  const expectedSignature = signPayload(payload, secret);
  return timingSafeEqualString(expectedSignature, signature);
}
