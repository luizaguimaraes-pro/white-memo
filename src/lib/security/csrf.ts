import crypto from 'node:crypto';
export {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  CSRF_FORM_FIELD,
} from '@/lib/security/csrf-constants';

let ephemeralDevSecret: string | null = null;

function resolveCsrfSecret(): string | null {
  const configured = process.env.AUTH_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }

  // Em produção falha fechado se AUTH_SECRET estiver ausente ou curta
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  if (!ephemeralDevSecret) {
    ephemeralDevSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

function signNonce(nonce: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`csrf:${nonce}`)
    .digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Gera um token anti-CSRF assinado (Signed Double-Submit Cookie) no formato `<nonce>.<hmac>`.
 */
export function generateCsrfToken(): string {
  const secret = resolveCsrfSecret();
  if (!secret) {
    throw new Error('AUTH_SECRET ausente ou curta demais para geração de token anti-CSRF.');
  }
  const nonce = crypto.randomBytes(24).toString('base64url');
  const signature = signNonce(nonce, secret);
  return `${nonce}.${signature}`;
}

/**
 * Valida a integridade criptográfica de um único token anti-CSRF assinado.
 */
export function isValidSignedCsrfToken(token: string | null | undefined): boolean {
  if (!token) return false;
  const secret = resolveCsrfSecret();
  if (!secret) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, signature] = parts;
  if (!nonce || !signature || nonce.length < 16) return false;

  const expectedSignature = signNonce(nonce, secret);
  return safeEqual(signature, expectedSignature);
}

/**
 * Valida o par Double-Submit Cookie (`cookieToken` === `submittedToken`) com comparação
 * em tempo constante e verificação da assinatura HMAC.
 */
export function verifyCsrfTokens(
  cookieToken: string | null | undefined,
  submittedToken: string | null | undefined,
): boolean {
  if (!cookieToken || !submittedToken) {
    return false;
  }
  if (!safeEqual(cookieToken, submittedToken)) {
    return false;
  }
  return isValidSignedCsrfToken(cookieToken);
}

export function getCsrfCookieOptions(): {
  readonly httpOnly: boolean;
  readonly sameSite: 'lax';
  readonly secure: boolean;
  readonly path: string;
  readonly maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 2,
  };
}
