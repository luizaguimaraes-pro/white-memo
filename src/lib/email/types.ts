import type { EmailSecurityMode } from '@/lib/schemas/email-config';

export interface DnsRecordStatus {
  readonly recordType: 'SPF' | 'DMARC' | 'MX';
  readonly status: 'VERIFIED' | 'WARNING' | 'MISSING';
  readonly title: string;
  readonly description: string;
  readonly currentValue?: string;
  readonly recommendedValue: string;
  readonly targetHost: string;
}

export interface HostingGuide {
  readonly id: 'vps' | 'cpanel' | 'cloudflare';
  readonly title: string;
  readonly badge: string;
  readonly steps: readonly string[];
  readonly tip: string;
}

export interface DomainHealthResult {
  readonly domain: string;
  readonly score: number;
  readonly isHealthy: boolean;
  readonly records: readonly DnsRecordStatus[];
  readonly guides: readonly HostingGuide[];
}

export interface SendEmailResult {
  readonly sent: boolean;
  readonly url: string;
  readonly error?: string;
}
