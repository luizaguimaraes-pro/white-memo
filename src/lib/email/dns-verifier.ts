import 'server-only';
import dns from 'node:dns/promises';
import { logger } from '@/lib/logger';
import { extractDomain } from '@/lib/utils/domain';
import {
  type DnsRecordStatus,
  type HostingGuide,
  type DomainHealthResult,
  DNS_RECORD_TYPE,
  DNS_RECORD_STATUS,
} from './types';

export type { DnsRecordStatus, HostingGuide, DomainHealthResult };
export { extractDomain, DNS_RECORD_TYPE, DNS_RECORD_STATUS };

/**
 * Timeout defensivo para consultas de DNS para prevenir travamento em resolvers lentos.
 */
async function withDnsTimeout<T>(promise: Promise<T>, timeoutMs = 4000): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('ETIMEOUT: Tempo limite de consulta DNS esgotado.'));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

/**
 * Validação de segurança NSA / OWASP contra SSRF, injeções CRLF e nomes de host hostis.
 * Bloqueia endereços IP literais, endpoints de metadados de nuvem e TLDs internos reservados.
 */
export function isSafeDomain(domain: string): boolean {
  if (!domain || typeof domain !== 'string') {
    return false;
  }

  const trimmed = domain.trim().toLowerCase();
  if (trimmed.length === 0 || trimmed.length > 253) {
    return false;
  }

  // Bloqueia quebras de linha, caracteres de controle e injeções de cabeçalho
  if (/[\r\n\0\s]/.test(trimmed)) {
    return false;
  }

  // Bloqueia endereços IP literais (IPv4 e IPv6) para impedir varredura SSRF interna
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(trimmed)) {
    return false;
  }
  if (trimmed.includes(':') || trimmed.startsWith('[') || trimmed.endsWith(']')) {
    return false;
  }

  // Bloqueia endereços de metadados em nuvens públicas e domínios de loopback
  const blockedPatterns = [
    'localhost',
    '127.',
    '169.254.',
    'metadata.google.internal',
    'internal',
    'corp',
    'local',
    'lan',
    'home',
    'instance-data',
  ];
  if (blockedPatterns.some((pattern) => trimmed.includes(pattern))) {
    return false;
  }

  // Valida conformidade com padrão FQDN RFC 1035 / RFC 1123 com pelo menos um ponto e TLD de 2+ letras
  const domainRegex = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/i;
  return domainRegex.test(trimmed);
}

interface ProviderPreset {
  readonly name: string;
  readonly recommendedSpf: string;
}

/**
 * Identifica o provedor de correio da instituição a partir dos apontamentos MX existentes
 * para sugerir registros de SPF e DKIM contextualizados com precisão cirúrgica.
 */
function detectEmailProvider(mxRecords: readonly { exchange: string; priority: number }[]): ProviderPreset {
  const mxLower = mxRecords.map((r) => r.exchange.toLowerCase()).join(' ');

  if (mxLower.includes('google.com') || mxLower.includes('googlemail.com') || mxLower.includes('aspmx.l.google.com')) {
    return {
      name: 'Google Workspace',
      recommendedSpf: 'v=spf1 include:_spf.google.com ~all',
    };
  }

  if (mxLower.includes('outlook.com') || mxLower.includes('microsoft.com') || mxLower.includes('pphosted.com')) {
    return {
      name: 'Microsoft 365',
      recommendedSpf: 'v=spf1 include:spf.protection.outlook.com ~all',
    };
  }

  if (mxLower.includes('amazonses.com')) {
    return {
      name: 'Amazon SES',
      recommendedSpf: 'v=spf1 include:amazonses.com ~all',
    };
  }

  if (mxLower.includes('locaweb.com.br')) {
    return {
      name: 'Locaweb',
      recommendedSpf: 'v=spf1 include:_spf.locaweb.com.br ~all',
    };
  }

  if (mxLower.includes('zoho.com') || mxLower.includes('zoho.eu')) {
    return {
      name: 'Zoho Mail',
      recommendedSpf: 'v=spf1 include:zoho.com ~all',
    };
  }

  return {
    name: 'Servidor Próprio / Hospedagem Institucional',
    recommendedSpf: 'v=spf1 a mx ~all',
  };
}

/**
 * Realiza diagnóstico rigoroso dos apontamentos de DNS do domínio para máxima entregabilidade
 * e conformidade com os padrões modernos de proteção contra spoofing e spam (SPF, DMARC e MX).
 */
export async function checkDomainDnsHealth(input: string): Promise<DomainHealthResult> {
  const domain = extractDomain(input);

  if (!domain || !isSafeDomain(domain)) {
    return {
      domain: domain || 'desconhecido',
      score: 0,
      isHealthy: false,
      records: [],
      guides: getHostingGuides(domain || 'seudominio.com.br'),
    };
  }

  const records: DnsRecordStatus[] = [];
  let score = 0;
  let detectedProvider: ProviderPreset = {
    name: 'Servidor Próprio / Hospedagem Institucional',
    recommendedSpf: 'v=spf1 a mx ~all',
  };

  // 1. Verificação de MX (Mail Exchanger)
  try {
    const mxRecords = await withDnsTimeout(dns.resolveMx(domain));
    if (mxRecords && mxRecords.length > 0) {
      const topMx = mxRecords.sort((a, b) => a.priority - b.priority)[0];
      detectedProvider = detectEmailProvider(mxRecords);

      records.push({
        recordType: DNS_RECORD_TYPE.MX,
        status: DNS_RECORD_STATUS.VERIFIED,
        title: 'Servidor de Recebimento (MX)',
        description: `Servidor de correio identificado (${detectedProvider.name}). Mensagens enviadas para este domínio serão recebidas corretamente.`,
        currentValue: `${topMx.priority} ${topMx.exchange}`,
        recommendedValue: `10 mail.${domain}`,
        targetHost: domain,
      });
      score += 34;
    } else {
      records.push({
        recordType: DNS_RECORD_TYPE.MX,
        status: DNS_RECORD_STATUS.WARNING,
        title: 'Servidor de Recebimento (MX)',
        description: 'Nenhum servidor MX detectado. Se este domínio apenas envia e-mails, este apontamento é opcional.',
        recommendedValue: `10 mail.${domain}`,
        targetHost: domain,
      });
      score += 15;
    }
  } catch (error) {
    logger.warn({ domain, error, context: 'checkDomainDnsHealth:MX' }, 'Nenhum registro MX encontrado.');
    records.push({
      recordType: DNS_RECORD_TYPE.MX,
      status: DNS_RECORD_STATUS.WARNING,
      title: 'Servidor de Recebimento (MX)',
      description: 'Nenhum apontamento MX localizado para este domínio.',
      recommendedValue: `10 mail.${domain}`,
      targetHost: domain,
    });
  }

  // 2. Verificação de SPF (Sender Policy Framework - RFC 7208)
  try {
    const txtRecords = await withDnsTimeout(dns.resolveTxt(domain));
    const spfEntries = txtRecords
      .map((entry) => entry.join(''))
      .filter((txt) => txt.startsWith('v=spf1'));

    if (spfEntries.length > 1) {
      // RFC 7208 Seção 3.2: Múltiplos registros SPF causam PermError imediato e rejeição no Gmail/Outlook
      records.push({
        recordType: DNS_RECORD_TYPE.SPF,
        status: DNS_RECORD_STATUS.WARNING,
        title: 'Múltiplos Registros SPF (Violação RFC 7208)',
        description: `Foram detectados ${spfEntries.length} registros SPF distintos (violação do padrão RFC 7208). Provedores como Google e Microsoft rejeitam e-mails de domínios com múltiplos registros SPF. Unifique todas as regras em um único registro TXT.`,
        currentValue: spfEntries.join(' | '),
        recommendedValue: detectedProvider.recommendedSpf,
        targetHost: domain,
      });
      score += 15;
    } else if (spfEntries.length === 1) {
      const spfRecord = spfEntries[0];
      const hasDangerousAll = spfRecord.includes('+all');
      
      let spfDescription = 'Registro SPF ativo e validado no DNS. Seus servidores estão autorizados a enviar mensagens.';
      if (hasDangerousAll) {
        spfDescription = 'Alerta de Segurança: o qualificador "+all" autoriza qualquer servidor do mundo a enviar em seu nome. Recomendamos substituir por "~all" ou "-all".';
      }

      records.push({
        recordType: DNS_RECORD_TYPE.SPF,
        status: hasDangerousAll ? DNS_RECORD_STATUS.WARNING : DNS_RECORD_STATUS.VERIFIED,
        title: 'Autorização de Remetente (SPF)',
        description: spfDescription,
        currentValue: spfRecord,
        recommendedValue: detectedProvider.recommendedSpf,
        targetHost: domain,
      });
      score += hasDangerousAll ? 20 : 33;
    } else {
      records.push({
        recordType: DNS_RECORD_TYPE.SPF,
        status: DNS_RECORD_STATUS.MISSING,
        title: 'Autorização de Remetente (SPF)',
        description: 'Registro SPF ausente. Adicione uma entrada TXT para evitar que seus e-mails caiam na caixa de spam.',
        recommendedValue: detectedProvider.recommendedSpf,
        targetHost: domain,
      });
    }
  } catch (error) {
    logger.warn({ domain, error, context: 'checkDomainDnsHealth:SPF' }, 'Nenhum registro SPF localizado.');
    records.push({
      recordType: DNS_RECORD_TYPE.SPF,
      status: DNS_RECORD_STATUS.MISSING,
      title: 'Autorização de Remetente (SPF)',
      description: 'Registro SPF ausente no DNS. Mensagens podem ser rejeitadas por provedores como Gmail e Outlook.',
      recommendedValue: detectedProvider.recommendedSpf,
      targetHost: domain,
    });
  }

  // 3. Verificação de DMARC (Domain-based Message Authentication - RFC 7489)
  const dmarcHost = `_dmarc.${domain}`;
  try {
    const dmarcRecords = await withDnsTimeout(dns.resolveTxt(dmarcHost));
    const dmarcRecord = dmarcRecords
      .map((entry) => entry.join(''))
      .find((txt) => txt.startsWith('v=DMARC1'));

    if (dmarcRecord) {
      let policyDescription = 'Política DMARC ativa. Seu domínio está protegido contra falsificação de identidade.';
      if (dmarcRecord.includes('p=reject')) {
        policyDescription = 'Política DMARC com proteção máxima (p=reject / Padrão NSA). E-mails forjados sem autenticação são sumariamente rejeitados pelos servidores de destino.';
      } else if (dmarcRecord.includes('p=quarantine')) {
        policyDescription = 'Política DMARC em quarentena (p=quarantine). E-mails não autorizados são direcionados para a pasta de spam.';
      } else if (dmarcRecord.includes('p=none')) {
        policyDescription = 'Política DMARC em modo monitoramento (p=none). Monitora a entregabilidade sem bloquear mensagens legítimas.';
      }

      records.push({
        recordType: DNS_RECORD_TYPE.DMARC,
        status: DNS_RECORD_STATUS.VERIFIED,
        title: 'Proteção Anti-Spoofing (DMARC)',
        description: policyDescription,
        currentValue: dmarcRecord,
        recommendedValue: `v=DMARC1; p=none; rua=mailto:dmarc@${domain}`,
        targetHost: dmarcHost,
      });
      score += 33;
    } else {
      records.push({
        recordType: DNS_RECORD_TYPE.DMARC,
        status: DNS_RECORD_STATUS.MISSING,
        title: 'Proteção Anti-Spoofing (DMARC)',
        description: 'Registro DMARC ausente. Recomendado para assegurar máxima taxa de entrega em caixas de entrada.',
        recommendedValue: `v=DMARC1; p=none; rua=mailto:dmarc@${domain}`,
        targetHost: dmarcHost,
      });
    }
  } catch (error) {
    logger.warn({ domain, error, context: 'checkDomainDnsHealth:DMARC' }, 'Nenhum registro DMARC localizado.');
    records.push({
      recordType: DNS_RECORD_TYPE.DMARC,
      status: DNS_RECORD_STATUS.MISSING,
      title: 'Proteção Anti-Spoofing (DMARC)',
      description: 'Registro DMARC ausente. Adicione a entrada _dmarc na sua zona DNS.',
      recommendedValue: `v=DMARC1; p=none; rua=mailto:dmarc@${domain}`,
      targetHost: dmarcHost,
    });
  }

  return {
    domain,
    score,
    isHealthy: score >= 66,
    records,
    guides: getHostingGuides(domain),
  };
}

/**
 * Guias práticos altamente detalhados com instruções passo a passo para VPS,
 * painéis de hospedagem (cPanel) e gerenciadores de DNS (Cloudflare).
 */
export function getHostingGuides(domain: string): readonly HostingGuide[] {
  return [
    {
      id: 'vps',
      title: 'Servidores VPS & Nuvem Dedicada (DigitalOcean, AWS, Hetzner, Linode, Oracle)',
      badge: 'VPS / Nuvem',
      steps: [
        'A maioria dos provedores de VPS bloqueia a porta 25 de saída por padrão contra spam. Utilize sempre a porta 587 (STARTTLS) ou 465 (SSL).',
        `Se instalar o servidor de correio (Postfix/Exim) na própria VPS, crie um apontamento DNS do tipo A para "mail.${domain}" apontando para o IP público do servidor.`,
        'Configure o Reverse DNS (PTR Record) no painel da sua VPS combinando exatamente com o hostname do servidor para evitar que o Gmail e o Outlook classifiquem suas mensagens como suspeitas.',
        'Libere as portas de saída no firewall do servidor (UFW/iptables): sudo ufw allow out 587/tcp && sudo ufw allow out 465/tcp.',
      ],
      tip: 'Se não desejar gerenciar seu próprio servidor de correio na VPS, conecte o White Memo diretamente ao Google Workspace, Microsoft 365 ou Amazon SES nas configurações acima.',
    },
    {
      id: 'cpanel',
      title: 'Painéis de Hospedagem (cPanel, Plesk, Hostinger, Locaweb)',
      badge: 'Hospedagem',
      steps: [
        `Acesse a seção "Contas de E-mail" do seu painel e crie uma conta institucional como "noreply@${domain}".`,
        `Em "Configurar Cliente de E-mail", copie o Servidor de Saída (geralmente "mail.${domain}").`,
        'Selecione a Porta 465 com SSL Direto ou Porta 587 com STARTTLS no White Memo e informe o e-mail completo e a senha cadastrada.',
        'Verifique na ferramenta "Autenticação de E-mail" ou "Entregabilidade de E-mail" do cPanel se o registro DKIM gerado automaticamente está ativo.',
      ],
      tip: 'A maioria dos painéis de hospedagem modernos já ativa o SPF e o DKIM automaticamente ao criar a conta de e-mail institucional.',
    },
    {
      id: 'cloudflare',
      title: 'Gerenciadores de DNS (Cloudflare, Registro.br, Route 53)',
      badge: 'DNS & Entrega',
      steps: [
        `No Cloudflare, certifique-se de que os registros de correio (como "mail.${domain}") estejam no modo "DNS Only" (nuvem cinza), e NÃO com proxy ativo (nuvem laranja). Protocolos de e-mail não suportam o proxy HTTP reverso.`,
        'Adicione o registro TXT de SPF no nome "@" com o conteúdo: v=spf1 a mx ~all',
        `Adicione o registro TXT de DMARC no nome "_dmarc" com o conteúdo: v=DMARC1; p=none; rua=mailto:dmarc@${domain}`,
        'Se utilizar DKIM, adicione a chave pública fornecida pelo seu provedor como registro TXT (ou CNAME) no seletor correspondente (ex: default._domainkey).',
      ],
      tip: 'A propagação de alterações de DNS em provedores modernos como o Cloudflare geralmente leva entre 2 e 15 minutos.',
    },
  ];
}
