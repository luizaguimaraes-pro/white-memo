export const DNS_RECORD_TYPE = {
  SPF: 'SPF',
  DMARC: 'DMARC',
  MX: 'MX',
} as const;

export type DnsRecordType = (typeof DNS_RECORD_TYPE)[keyof typeof DNS_RECORD_TYPE];

export const DNS_RECORD_STATUS = {
  VERIFIED: 'VERIFIED',
  WARNING: 'WARNING',
  MISSING: 'MISSING',
} as const;

export type DnsRecordStatusValue = (typeof DNS_RECORD_STATUS)[keyof typeof DNS_RECORD_STATUS];

export const HOSTING_GUIDE_ID = {
  VPS: 'vps',
  CPANEL: 'cpanel',
  CLOUDFLARE: 'cloudflare',
} as const;

export type HostingGuideId = (typeof HOSTING_GUIDE_ID)[keyof typeof HOSTING_GUIDE_ID];

export interface DnsRecordStatus {
  readonly recordType: DnsRecordType;
  readonly status: DnsRecordStatusValue;
  readonly title: string;
  readonly description: string;
  readonly currentValue?: string;
  readonly recommendedValue: string;
  readonly targetHost: string;
}

export interface HostingGuide {
  readonly id: HostingGuideId;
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
