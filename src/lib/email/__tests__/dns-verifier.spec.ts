import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockResolveMx = vi.fn();
const mockResolveTxt = vi.fn();

vi.mock('node:dns/promises', () => ({
  default: {
    resolveMx: (...args: unknown[]) => mockResolveMx(...args),
    resolveTxt: (...args: unknown[]) => mockResolveTxt(...args),
  },
}));

import {
  extractDomain,
  isSafeDomain,
  checkDomainDnsHealth,
  getHostingGuides,
} from '../dns-verifier';
import {
  type DnsRecordStatus,
  DNS_RECORD_TYPE,
  DNS_RECORD_STATUS,
} from '../types';

describe('DNS & Domain Deliverability Engine (NSA-level Defense)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('extractDomain', () => {
    it('deve extrair o domínio a partir de um e-mail', () => {
      expect(extractDomain('contato@instituicao.gov.br')).toBe('instituicao.gov.br');
      expect(extractDomain('usuario.nome+alias@sub.dominio.org')).toBe('sub.dominio.org');
    });

    it('deve extrair o domínio a partir de uma URL ou hostname', () => {
      expect(extractDomain('https://memoria.camara.leg.br/acervo')).toBe('memoria.camara.leg.br');
      expect(extractDomain('http://dominio.com:3000')).toBe('dominio.com');
      expect(extractDomain('instituicao.org.br')).toBe('instituicao.org.br');
    });
  });

  describe('isSafeDomain (SSRF & Metadata Defense)', () => {
    it('deve permitir domínios válidos da internet', () => {
      expect(isSafeDomain('instituicao.gov.br')).toBe(true);
      expect(isSafeDomain('mail.empresa.com.br')).toBe(true);
      expect(isSafeDomain('camara.leg.br')).toBe(true);
    });

    it('deve bloquear endereços de metadados de nuvem e loopback (SSRF)', () => {
      expect(isSafeDomain('169.254.169.254')).toBe(false);
      expect(isSafeDomain('metadata.google.internal')).toBe(false);
      expect(isSafeDomain('localhost')).toBe(false);
      expect(isSafeDomain('127.0.0.1')).toBe(false);
      expect(isSafeDomain('')).toBe(false);
    });
  });

  describe('checkDomainDnsHealth', () => {
    it('deve avaliar domínio com pontuação máxima quando SPF, DMARC e MX estiverem configurados', async () => {
      mockResolveMx.mockResolvedValue([
        { exchange: 'mail.instituicao.gov.br', priority: 10 },
      ]);
      mockResolveTxt.mockImplementation(async (host: string) => {
        if (host === 'instituicao.gov.br') {
          return [['v=spf1 a mx ~all']];
        }
        if (host === '_dmarc.instituicao.gov.br') {
          return [['v=DMARC1; p=reject; rua=mailto:dmarc@instituicao.gov.br']];
        }
        return [];
      });

      const result = await checkDomainDnsHealth('contato@instituicao.gov.br');

      expect(result.domain).toBe('instituicao.gov.br');
      expect(result.score).toBe(100);
      expect(result.isHealthy).toBe(true);
      expect(result.records).toHaveLength(3);

      const spf = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.SPF);
      expect(spf?.status).toBe(DNS_RECORD_STATUS.VERIFIED);

      const dmarc = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.DMARC);
      expect(dmarc?.status).toBe(DNS_RECORD_STATUS.VERIFIED);

      const mx = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.MX);
      expect(mx?.status).toBe(DNS_RECORD_STATUS.VERIFIED);
    });

    it('deve sinalizar ausência de SPF e DMARC e fornecer registros recomendados para copiar', async () => {
      mockResolveMx.mockRejectedValue(new Error('ENOTFOUND'));
      mockResolveTxt.mockRejectedValue(new Error('ENODATA'));

      const result = await checkDomainDnsHealth('novodominio.org.br');

      expect(result.domain).toBe('novodominio.org.br');
      expect(result.score).toBe(0);
      expect(result.isHealthy).toBe(false);

      const spf = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.SPF);
      expect(spf?.status).toBe(DNS_RECORD_STATUS.MISSING);
      expect(spf?.recommendedValue).toContain('v=spf1');

      const dmarc = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.DMARC);
      expect(dmarc?.status).toBe(DNS_RECORD_STATUS.MISSING);
      expect(dmarc?.recommendedValue).toContain('v=DMARC1');
    });
  });

  describe('checkDomainDnsHealth - Regras Avançadas de Mercado (RFC 7208 & Detecção de Provedor)', () => {
    it('deve alertar sobre múltiplos registros SPF (violação RFC 7208 que causa rejeição)', async () => {
      mockResolveMx.mockResolvedValue([
        { exchange: 'mail.instituicao.gov.br', priority: 10 },
      ]);
      mockResolveTxt.mockImplementation(async (host: string) => {
        if (host === 'instituicao.gov.br') {
          return [['v=spf1 include:_spf.google.com ~all'], ['v=spf1 ip4:192.0.2.1 ~all']];
        }
        return [];
      });

      const result = await checkDomainDnsHealth('instituicao.gov.br');
      const spf = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.SPF);
      expect(spf?.status).toBe(DNS_RECORD_STATUS.WARNING);
      expect(spf?.title).toContain('Múltiplos Registros SPF');
      expect(spf?.description).toContain('RFC 7208');
    });

    it('deve sugerir SPF específico do Google Workspace quando detectado no MX', async () => {
      mockResolveMx.mockResolvedValue([
        { exchange: 'aspmx.l.google.com', priority: 1 },
      ]);
      mockResolveTxt.mockResolvedValue([]);

      const result = await checkDomainDnsHealth('empresa.com.br');
      const spf = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.SPF);
      expect(spf?.recommendedValue).toContain('include:_spf.google.com');

      const mx = result.records.find((r: DnsRecordStatus) => r.recordType === DNS_RECORD_TYPE.MX);
      expect(mx?.description).toContain('Google Workspace');
    });

    it('deve bloquear IP literal direto ou IPv6 no isSafeDomain', () => {
      expect(isSafeDomain('192.168.1.1')).toBe(false);
      expect(isSafeDomain('10.0.0.1')).toBe(false);
      expect(isSafeDomain('2001:db8::1')).toBe(false);
      expect(isSafeDomain('[::1]')).toBe(false);
    });
  });

  describe('getHostingGuides', () => {
    it('deve retornar guias estruturados para VPS, cPanel e DNS', () => {
      const guides = getHostingGuides('memoria.org.br');
      expect(guides).toHaveLength(3);
      expect(guides[0].id).toBe('vps');
      expect(guides[1].id).toBe('cpanel');
      expect(guides[2].id).toBe('cloudflare');
      expect(guides[0].steps[0]).toContain('porta 25');
    });
  });
});
