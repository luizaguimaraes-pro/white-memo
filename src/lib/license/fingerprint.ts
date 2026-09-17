import 'server-only';
import crypto from 'node:crypto';
import os from 'node:os';

/**
 * Gera um fingerprint criptográfico estável e determinístico (SHA-256)
 * para identificar a instância de forma unívoca na rede do Control Plane.
 *
 * Utiliza atributos invariantes do nó (hostname normalizado, plataforma, arquitetura e chave de licença),
 * impedindo spoofing de telemetria entre nós distintos.
 */
export function generateInstanceFingerprint(licenseKey: string, hostname?: string): string {
  const cleanHost = (hostname || os.hostname() || 'localhost')
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .toLowerCase();

  const entropyPayload = [
    licenseKey.trim(),
    cleanHost,
    os.platform(),
    os.arch(),
  ].join('::');

  return crypto
    .createHash('sha256')
    .update(entropyPayload, 'utf-8')
    .digest('hex');
}
