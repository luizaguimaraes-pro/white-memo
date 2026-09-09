import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  isPrivateOrReservedIPv4,
  isPrivateOrReservedIPv6,
  isPrivateOrReservedIp,
  validateSafeExternalUrl,
} from '../ssrf-guard';

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(),
}));

import { lookup } from 'node:dns/promises';

describe('SSRF Guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('isPrivateOrReservedIPv4', () => {
    it('bloqueia loopback 127.0.0.1 e sub-rede 127.0.0.0/8', () => {
      expect(isPrivateOrReservedIPv4('127.0.0.1')).toBe(true);
      expect(isPrivateOrReservedIPv4('127.1.2.3')).toBe(true);
    });

    it('bloqueia metadados de nuvem 169.254.169.254', () => {
      expect(isPrivateOrReservedIPv4('169.254.169.254')).toBe(true);
      expect(isPrivateOrReservedIPv4('169.254.1.1')).toBe(true);
    });

    it('bloqueia faixas privadas RFC 1918 (10.x, 172.16-31.x, 192.168.x)', () => {
      expect(isPrivateOrReservedIPv4('10.0.0.1')).toBe(true);
      expect(isPrivateOrReservedIPv4('10.255.255.255')).toBe(true);
      expect(isPrivateOrReservedIPv4('172.16.0.1')).toBe(true);
      expect(isPrivateOrReservedIPv4('172.31.255.254')).toBe(true);
      expect(isPrivateOrReservedIPv4('192.168.1.1')).toBe(true);
      expect(isPrivateOrReservedIPv4('192.168.0.254')).toBe(true);
    });

    it('permite IPs públicos legítimos', () => {
      expect(isPrivateOrReservedIPv4('8.8.8.8')).toBe(false);
      expect(isPrivateOrReservedIPv4('1.1.1.1')).toBe(false);
      expect(isPrivateOrReservedIPv4('151.101.1.140')).toBe(false);
      expect(isPrivateOrReservedIPv4('172.32.0.1')).toBe(false); // Acima de 172.31
    });

    it('bloqueia IPs malformados defensivamente', () => {
      expect(isPrivateOrReservedIPv4('999.999.999.999')).toBe(true);
      expect(isPrivateOrReservedIPv4('abc.def.ghi.jkl')).toBe(true);
      expect(isPrivateOrReservedIPv4('')).toBe(true);
    });
  });

  describe('isPrivateOrReservedIPv6', () => {
    it('bloqueia loopback ::1 e não especificado ::', () => {
      expect(isPrivateOrReservedIPv6('::1')).toBe(true);
      expect(isPrivateOrReservedIPv6('::')).toBe(true);
    });

    it('bloqueia faixas locais ULA (fc00::/7) e link-local (fe80::/10)', () => {
      expect(isPrivateOrReservedIPv6('fc00::1')).toBe(true);
      expect(isPrivateOrReservedIPv6('fd12:3456::1')).toBe(true);
      expect(isPrivateOrReservedIPv6('fe80::1')).toBe(true);
    });

    it('bloqueia IPv4-mapped IPv6 para endereços privados', () => {
      expect(isPrivateOrReservedIPv6('::ffff:127.0.0.1')).toBe(true);
      expect(isPrivateOrReservedIPv6('::ffff:169.254.169.254')).toBe(true);
      expect(isPrivateOrReservedIPv6('::ffff:192.168.0.1')).toBe(true);
    });
  });

  describe('validateSafeExternalUrl', () => {
    it('rejeita URLs vazias ou inválidas', async () => {
      const res1 = await validateSafeExternalUrl('');
      expect(res1.safe).toBe(false);
      expect(res1.error).toContain('vazia');

      const res2 = await validateSafeExternalUrl('ftp://arquivo.iso');
      expect(res2.safe).toBe(false);
      expect(res2.error).toContain('Protocolo');
    });

    it('rejeita URLs com credenciais embutidas', async () => {
      const res = await validateSafeExternalUrl('https://admin:senha@exemplo.com/foto.jpg');
      expect(res.safe).toBe(false);
      expect(res.error).toContain('credenciais');
    });

    it('bloqueia hostnames proibidos imediatamente sem consulta DNS', async () => {
      const res1 = await validateSafeExternalUrl('http://localhost:3000/foto.jpg');
      expect(res1.safe).toBe(false);
      expect(res1.error).toContain('localhost');

      const res2 = await validateSafeExternalUrl('http://minio:9000/bucket/foto.jpg');
      expect(res2.safe).toBe(false);
      expect(res2.error).toContain('minio');
    });

    it('bloqueia domínios com sufixos internos (.local, .internal, .lan)', async () => {
      const res = await validateSafeExternalUrl('https://servidor.interno.local/foto.jpg');
      expect(res.safe).toBe(false);
      expect(res.error).toContain('interna');
    });

    it('bloqueia diretamente IP privado informado na URL', async () => {
      const res = await validateSafeExternalUrl('http://169.254.169.254/latest/meta-data');
      expect(res.safe).toBe(false);
      expect(res.error).toContain('privada ou reservada');
      expect(lookup).not.toHaveBeenCalled();
    });

    it('bloqueia hostname cujo DNS resolve para IP privado (DNS rebinding / SSRF)', async () => {
      vi.mocked(lookup).mockResolvedValueOnce([
        { address: '127.0.0.1', family: 4 },
      ] as never);

      const res = await validateSafeExternalUrl('https://evil-redirect.com/foto.jpg');
      expect(res.safe).toBe(false);
      expect(res.error).toContain('resolve para endereço restrito');
      expect(lookup).toHaveBeenCalledWith('evil-redirect.com', { all: true });
    });

    it('aprova URL pública cujo DNS resolve para IP público legítimo', async () => {
      vi.mocked(lookup).mockResolvedValueOnce([
        { address: '93.184.216.34', family: 4 },
      ] as never);

      const res = await validateSafeExternalUrl('https://exemplo.com/imagem.png');
      expect(res.safe).toBe(true);
      expect(res.url?.hostname).toBe('exemplo.com');
      expect(res.resolvedIps).toEqual(['93.184.216.34']);
    });
  });
});
