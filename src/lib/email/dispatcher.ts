import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, BUCKET_NAME } from '@/lib/storage/s3-client';
import { logger } from '@/lib/logger';
import { getSystemSetting } from '@/lib/system-settings';
import { EMAIL_CONFIG_KEY } from '@/lib/constants';
import { getTenantConfig } from '@/lib/brand/tenant';
import { decryptSecret } from '@/lib/security/encryption';
import {
  EMAIL_SECURITY_MODE,
  type StoredEmailConfig,
} from '@/lib/schemas/email-config';

interface SendPasswordResetParams {
  to: string;
  name: string;
  resetUrl: string;
}

interface SendConfirmationParams {
  to: string;
  name: string;
  confirmUrl: string;
  isInvite?: boolean;
}

export interface SendEmailResult {
  sent: boolean;
  url: string;
  error?: string;
}

/**
 * Normaliza e resolve a URL base absoluta para links em e-mails transacionais.
 * Considera primeiro a URL customizada da instalação (útil em proxies reversos/VPNs),
 * depois APP_URL, depois NEXT_PUBLIC_SITE_URL e por fim o padrão local.
 */
export function resolveBaseUrl(customAppUrl?: string): string {
  if (customAppUrl && customAppUrl.trim().length > 0) {
    return customAppUrl.trim().replace(/\/+$/, '');
  }
  if (process.env.APP_URL && process.env.APP_URL.trim().length > 0) {
    return process.env.APP_URL.trim().replace(/\/+$/, '');
  }
  if (process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.trim().length > 0) {
    return process.env.NEXT_PUBLIC_SITE_URL.trim().replace(/\/+$/, '');
  }
  if (process.env.NEXT_PUBLIC_APP_URL && process.env.NEXT_PUBLIC_APP_URL.trim().length > 0) {
    return process.env.NEXT_PUBLIC_APP_URL.trim().replace(/\/+$/, '');
  }
  const port = process.env.PORT || '3000';
  return `http://localhost:${port}`;
}

/**
 * Garante que uma rota relativa se torne uma URL absoluta navegável pelo cliente de e-mail.
 */
export function buildAbsoluteUrl(pathOrUrl: string, baseUrl: string): string {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${baseUrl}${cleanPath}`;
}

/**
 * Obtém a configuração ativa de SMTP.
 * Lê a configuração gravada pela curadoria/administração em `SystemSetting`.
 * Se não houver registro no banco, verifica variáveis de ambiente como fallback inicial.
 */
export async function getActiveEmailConfig(): Promise<StoredEmailConfig | null> {
  const saved = await getSystemSetting<StoredEmailConfig>(EMAIL_CONFIG_KEY);
  if (saved) {
    return saved;
  }

  // Fallback para variáveis de ambiente caso o deployer tenha especificado via Docker/.env
  if (process.env.SMTP_HOST && process.env.SMTP_HOST.trim().length > 0) {
    return {
      enabled: process.env.SMTP_ENABLED !== 'false',
      host: process.env.SMTP_HOST.trim(),
      port: Number(process.env.SMTP_PORT || 587),
      security: (process.env.SMTP_SECURITY as StoredEmailConfig['security']) || EMAIL_SECURITY_MODE.TLS,
      authRequired: Boolean(process.env.SMTP_USER && process.env.SMTP_USER.trim().length > 0),
      user: process.env.SMTP_USER?.trim() || '',
      encryptedPass: undefined, // Senhas em ENV são lidas diretamente quando aplicável via SMTP_PASS
      ignoreTlsErrors: process.env.SMTP_IGNORE_TLS_ERRORS === 'true',
      fromName: process.env.SMTP_FROM_NAME?.trim() || 'Centro de Memória',
      fromEmail: process.env.SMTP_FROM?.trim() || 'noreply@instituicao.local',
      replyTo: process.env.SMTP_REPLY_TO?.trim() || '',
      customAppUrl: (process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL)?.trim() || '',
    };
  }

  return null;
}

/**
 * Cria a instância do transporter do nodemailer com base na configuração e credenciais decifradas.
 */
export function createMailTransporter(config: StoredEmailConfig) {
  const isSecure = config.security === EMAIL_SECURITY_MODE.SSL;
  
  let auth: { user: string; pass: string } | undefined;
  if (config.authRequired && config.user) {
    let password = '';
    if (config.encryptedPass) {
      password = decryptSecret(config.encryptedPass);
    } else if (process.env.SMTP_PASS) {
      password = process.env.SMTP_PASS;
    }
    auth = {
      user: config.user,
      pass: password,
    };
  }

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: isSecure,
    auth,
    tls: {
      rejectUnauthorized: !config.ignoreTlsErrors,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

export interface EmailLogoAttachment {
  filename: string;
  content: Buffer;
  cid: string;
  contentType: string;
}

/**
 * Normaliza e resolve os parâmetros de identidade e remetente do e-mail,
 * priorizando a configuração oficial da instituição (tenant) e expurgando valores legados.
 */
export function resolveEmailIdentity({
  config,
  tenant,
}: {
  config: StoredEmailConfig | null;
  tenant: {
    institution: {
      name?: string;
      organization?: string;
      legalName?: string;
      url?: string;
    };
    brand?: {
      primary?: string;
      logo?: { header?: { src?: string; alt?: string } };
    };
  };
}) {
  const rawFromName = config?.fromName?.trim();
  const isLegacyFromName = !rawFromName || rawFromName.toLowerCase() === 'white memo';

  // O nome institucional oficial vem prioritariamente da marca configurada no tenant
  const institutionName =
    tenant.institution.name?.trim() && tenant.institution.name.trim().toLowerCase() !== 'white memo'
      ? tenant.institution.name.trim()
      : (!isLegacyFromName ? rawFromName! : 'Centro de Memória');

  // Nome do remetente exibido nas caixas postais
  const senderName = isLegacyFromName ? institutionName : rawFromName!;

  // E-mail do remetente (substitui noreply@whitememo.local caso o deployer não tenha customizado)
  const rawFromEmail = config?.fromEmail?.trim();
  const isLegacyEmail = !rawFromEmail || rawFromEmail.includes('whitememo.local');
  const fallbackDomain = tenant.institution.url
    ? tenant.institution.url.replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '')
    : 'instituicao.gov.br';
  const effectiveFromEmail = isLegacyEmail
    ? (config?.user && config.user.includes('@') ? config.user : `noreply@${fallbackDomain}`)
    : rawFromEmail!;

  const fromFormatted = `"${senderName}" <${effectiveFromEmail}>`;
  const organization = tenant.institution.organization?.trim() || tenant.institution.legalName?.trim();
  const brandColor = tenant.brand?.primary || '#004E91';

  return {
    institutionName,
    senderName,
    fromEmail: effectiveFromEmail,
    fromFormatted,
    organization,
    brandColor,
  };
}

/**
 * Resolve e carrega os bytes da logomarca do cliente para envio como anexo inline (CID).
 * Isso garante que o logotipo seja exibido com perfeição em webmails como Gmail,
 * Outlook e Apple Mail, inclusive durante execução em localhost ou redes fechadas.
 */
export async function resolveLogoAttachment(logoSrc?: string): Promise<EmailLogoAttachment | null> {
  if (!logoSrc || typeof logoSrc !== 'string' || logoSrc.trim().length === 0) return null;
  const cleanSrc = logoSrc.trim();

  try {
    // 1. Data URI em Base64
    if (cleanSrc.startsWith('data:')) {
      const match = cleanSrc.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        return {
          filename: 'logo.png',
          content: Buffer.from(match[2], 'base64'),
          cid: 'tenant-logo',
          contentType: match[1],
        };
      }
    }

    // 2. Arquivo armazenado no MinIO / S3 via proxy (/api/media/...)
    if (cleanSrc.includes('/api/media/')) {
      const key = cleanSrc.replace(/^.*\/api\/media\//, '').split('?')[0];
      const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      });
      const res = await s3Client.send(command);
      if (res.Body) {
        const bytes = await res.Body.transformToByteArray();
        const ext = path.extname(key).toLowerCase();
        const mimeTypes: Record<string, string> = {
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.svg': 'image/svg+xml',
          '.webp': 'image/webp',
          '.gif': 'image/gif',
        };
        return {
          filename: path.basename(key) || 'logo.png',
          content: Buffer.from(bytes),
          cid: 'tenant-logo',
          contentType: res.ContentType || mimeTypes[ext] || 'image/png',
        };
      }
    }

    // 3. Arquivo estático no diretório public/ local
    const relativePath = cleanSrc.startsWith('/') ? cleanSrc.slice(1) : cleanSrc;
    const publicPath = path.join(process.cwd(), 'public', relativePath.split('?')[0]);
    if (fs.existsSync(publicPath)) {
      const ext = path.extname(publicPath).toLowerCase();
      const mimeTypes: Record<string, string> = {
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
      };
      return {
        filename: path.basename(publicPath),
        content: await fs.promises.readFile(publicPath),
        cid: 'tenant-logo',
        contentType: mimeTypes[ext] || 'image/png',
      };
    }

    // 4. URL externa pública (https://...)
    if (cleanSrc.startsWith('http://') || cleanSrc.startsWith('https://')) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      try {
        const res = await fetch(cleanSrc, { signal: controller.signal });
        if (res.ok) {
          const arrayBuffer = await res.arrayBuffer();
          const ext = path.extname(new URL(cleanSrc).pathname).toLowerCase();
          const mimeTypes: Record<string, string> = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.svg': 'image/svg+xml',
            '.webp': 'image/webp',
            '.gif': 'image/gif',
          };
          return {
            filename: path.basename(new URL(cleanSrc).pathname) || 'logo.png',
            content: Buffer.from(arrayBuffer),
            cid: 'tenant-logo',
            contentType: res.headers.get('content-type') || mimeTypes[ext] || 'image/png',
          };
        }
      } finally {
        clearTimeout(timeoutId);
      }
    }
  } catch (error) {
    logger.warn({ error, logoSrc: cleanSrc, context: 'resolveLogoAttachment' }, 'Não foi possível carregar anexo inline para a logomarca do e-mail.');
  }

  return null;
}

/**
 * Interface para renderização de templates de e-mail institucionais e transacionais.
 */
interface RenderEmailTemplateParams {
  institutionName: string;
  organization?: string;
  logoUrl?: string;
  tenantUrl?: string;
  badge?: {
    text: string;
    variant?: 'success' | 'info' | 'warning';
  };
  title: string;
  paragraphs?: string[];
  contentHtml?: string;
  buttonText?: string;
  buttonUrl?: string;
  footerNote?: string;
  brandColor?: string;
}

/**
 * Gera o template HTML executivo e acessível para e-mails do sistema.
 * Suporta identidade visual customizada do cliente (logo, paleta de cor, instituição)
 * e aplica fallback neutro e sofisticado quando os dados não tiverem sido configurados.
 */
function renderEmailTemplate({
  institutionName,
  organization,
  logoUrl,
  tenantUrl,
  badge,
  title,
  paragraphs = [],
  contentHtml,
  buttonText,
  buttonUrl,
  footerNote,
  brandColor = '#004E91',
}: RenderEmailTemplateParams): string {
  const paragraphHtml = paragraphs
    .map(
      (p) =>
        `<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.65; color: #334155;">${p}</p>`
    )
    .join('');

  const buttonHtml =
    buttonText && buttonUrl
      ? `
      <div style="margin: 32px 0 24px; text-align: center;">
        <a href="${buttonUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: ${brandColor}; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-size: 15px; font-weight: 600; letter-spacing: 0.2px; box-shadow: 0 2px 4px rgba(0,0,0,0.12);">
          ${buttonText}
        </a>
      </div>
      <p style="margin: 16px 0 0; font-size: 12px; line-height: 1.5; color: #64748b; word-break: break-all; text-align: center;">
        Se o botão acima não funcionar, copie e cole o seguinte link no seu navegador:<br />
        <a href="${buttonUrl}" style="color: ${brandColor}; text-decoration: underline;">${buttonUrl}</a>
      </p>
    `
      : '';

  const cleanTenantUrl = tenantUrl ? tenantUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : undefined;

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafc; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" max-width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border-top: 4px solid ${brandColor};">
          <!-- Header Institucional -->
          <tr>
            <td style="padding: 24px 32px; background-color: #ffffff; border-bottom: 1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    ${
                      logoUrl
                        ? `<img src="${logoUrl}" alt="${institutionName}" style="max-height: 44px; max-width: 220px; width: auto; height: auto; display: block; border: 0;" />`
                        : `
                        <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td style="width: 12px; height: 12px; border-radius: 3px; background-color: ${brandColor}; vertical-align: middle;"></td>
                            <td style="padding-left: 10px; font-size: 18px; font-weight: 700; color: #0f172a; letter-spacing: -0.3px; vertical-align: middle;">
                              ${institutionName}
                            </td>
                          </tr>
                        </table>
                        ${
                          organization && organization !== institutionName
                            ? `<div style="font-size: 12px; color: #64748b; margin-top: 4px; padding-left: 22px;">${organization}</div>`
                            : ''
                        }
                      `
                    }
                  </td>
                  <td align="right" style="vertical-align: middle; text-align: right;">
                    <span style="display: inline-block; font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 4px; background-color: #f1f5f9; color: #475569; letter-spacing: 0.3px;">
                      ${organization || 'Comunicação Institucional'}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding: 32px 32px 28px;">
              ${
                badge
                  ? `
                <div style="margin: 0 0 16px 0;">
                  <span style="display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 600; line-height: 1.4; background-color: ${
                    badge.variant === 'warning'
                      ? '#fef3c7'
                      : badge.variant === 'info'
                        ? '#e0f2fe'
                        : '#ecfdf5'
                  }; border: 1px solid ${
                    badge.variant === 'warning'
                      ? '#fde68a'
                      : badge.variant === 'info'
                        ? '#bae6fd'
                        : '#a7f3d0'
                  }; color: ${
                    badge.variant === 'warning'
                      ? '#92400e'
                      : badge.variant === 'info'
                        ? '#0369a1'
                        : '#065f46'
                  };">
                    <span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background-color: ${
                      badge.variant === 'warning'
                        ? '#f59e0b'
                        : badge.variant === 'info'
                          ? '#0284c7'
                          : '#10b981'
                    }; margin-right: 6px; vertical-align: middle;"></span>${badge.text}
                  </span>
                </div>
              `
                  : ''
              }
              <h1 style="margin: 0 0 20px; font-size: 20px; font-weight: 700; color: #0f172a; line-height: 1.35; letter-spacing: -0.02em;">
                ${title}
              </h1>
              ${paragraphHtml}
              ${contentHtml || ''}
              ${buttonHtml}
            </td>
          </tr>
          <!-- Footer Institucional -->
          <tr>
            <td style="padding: 24px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="margin: 0 0 8px; font-size: 12px; line-height: 1.5; color: #64748b;">
                ${footerNote || 'Esta é uma mensagem automática emitida pelo sistema institucional para validação e segurança. Não é necessário responder.'}
              </p>
              <p style="margin: 0; font-size: 12px; font-weight: 600; color: #475569;">
                ${organization && organization !== institutionName ? `${organization} &bull; ` : ''}${institutionName}
              </p>
              ${
                cleanTenantUrl
                  ? `
                <p style="margin: 6px 0 0; font-size: 11px; color: #94a3b8;">
                  <a href="${tenantUrl}" target="_blank" rel="noopener noreferrer" style="color: #64748b; text-decoration: underline;">
                    ${cleanTenantUrl}
                  </a>
                </p>
              `
                  : ''
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Despacha e-mail com instruções para redefinição de senha.
 * Se o SMTP não estiver configurado ou falhar, preserva a resiliência do sistema
 * e retorna o link para envio alternativo manual.
 */
export async function sendPasswordResetEmail({
  to,
  name,
  resetUrl,
}: SendPasswordResetParams): Promise<SendEmailResult> {
  const config = await getActiveEmailConfig();
  const tenant = await getTenantConfig();
  const baseUrl = resolveBaseUrl(config?.customAppUrl || tenant.institution.url);
  const absoluteUrl = buildAbsoluteUrl(resetUrl, baseUrl);
  const identity = resolveEmailIdentity({ config, tenant });
  const logoAttachment = await resolveLogoAttachment(tenant.brand?.logo?.header?.src);
  const logoUrl = logoAttachment ? `cid:${logoAttachment.cid}` : undefined;

  if (!config || !config.enabled) {
    logger.info(
      { to, name, resetUrl: absoluteUrl, context: 'sendPasswordResetEmail' },
      '[EmailDispatcher] SMTP não configurado ou desativado. Link de recuperação gerado com sucesso para entrega alternativa.'
    );
    return { sent: false, url: absoluteUrl };
  }

  try {
    const transporter = createMailTransporter(config);

    const subject = `Recuperação de Senha — ${identity.institutionName}`;

    const html = renderEmailTemplate({
      institutionName: identity.institutionName,
      organization: identity.organization,
      logoUrl,
      tenantUrl: tenant.institution.url || baseUrl,
      brandColor: identity.brandColor,
      title: 'Redefinição de Senha de Acesso',
      paragraphs: [
        `Olá, <strong>${name}</strong>!`,
        `Recebemos uma solicitação para redefinir a senha da sua conta institucional no <strong>${identity.institutionName}</strong>.`,
        'Clique no botão abaixo para criar sua nova senha de acesso.',
      ],
      buttonText: 'Redefinir Minha Senha',
      buttonUrl: absoluteUrl,
      footerNote:
        'Por razões de segurança, este link é válido por 1 hora. Se você não solicitou esta redefinição, nenhuma ação é necessária e sua senha permanece segura.',
    });

    const text = `
Olá, ${name}!

Recebemos uma solicitação para redefinir a senha da sua conta institucional no ${identity.institutionName}.

Para redefinir sua senha, acesse o link abaixo:
${absoluteUrl}

Este link expira em 1 hora. Se você não solicitou esta alteração, ignore este e-mail.
    `.trim();

    await transporter.sendMail({
      from: identity.fromFormatted,
      to,
      subject,
      text,
      html,
      replyTo: config.replyTo || undefined,
      attachments: logoAttachment ? [logoAttachment] : undefined,
    });

    logger.info(
      { to, context: 'sendPasswordResetEmail' },
      '[EmailDispatcher] E-mail de redefinição de senha enviado com sucesso.'
    );

    return { sent: true, url: absoluteUrl };
  } catch (error) {
    logger.error(
      { error, to, context: 'sendPasswordResetEmail' },
      '[EmailDispatcher] Falha no transporte SMTP ao enviar redefinição de senha.'
    );
    return {
      sent: false,
      url: absoluteUrl,
      error: 'Não foi possível entregar o e-mail através do servidor SMTP.',
    };
  }
}

/**
 * Despacha e-mail para confirmação de conta ou convite institucional.
 */
export async function sendAccountConfirmationEmail({
  to,
  name,
  confirmUrl,
  isInvite = false,
}: SendConfirmationParams): Promise<SendEmailResult> {
  const config = await getActiveEmailConfig();
  const tenant = await getTenantConfig();
  const baseUrl = resolveBaseUrl(config?.customAppUrl || tenant.institution.url);
  const absoluteUrl = buildAbsoluteUrl(confirmUrl, baseUrl);
  const identity = resolveEmailIdentity({ config, tenant });
  const logoAttachment = await resolveLogoAttachment(tenant.brand?.logo?.header?.src);
  const logoUrl = logoAttachment ? `cid:${logoAttachment.cid}` : undefined;

  if (!config || !config.enabled) {
    logger.info(
      { to, name, confirmUrl: absoluteUrl, isInvite, context: 'sendAccountConfirmationEmail' },
      `[EmailDispatcher] SMTP não configurado ou desativado. Link de ${isInvite ? 'convite' : 'confirmação'} gerado para entrega alternativa.`
    );
    return { sent: false, url: absoluteUrl };
  }

  try {
    const transporter = createMailTransporter(config);

    const subject = isInvite
      ? `Convite para acesso — ${identity.institutionName}`
      : `Confirmação de conta — ${identity.institutionName}`;

    const title = isInvite ? 'Bem-vindo(a) à plataforma!' : 'Confirme seu endereço de e-mail';

    const paragraphs = isInvite
      ? [
          `Olá, <strong>${name}</strong>!`,
          `Você foi convidado(a) para atuar no painel do <strong>${identity.institutionName}</strong>.`,
          'Clique no botão abaixo para ativar a sua conta e definir a sua senha de acesso.',
        ]
      : [
          `Olá, <strong>${name}</strong>!`,
          `Obrigado por registrar-se no <strong>${identity.institutionName}</strong>.`,
          'Para garantir a segurança da sua conta, confirme seu endereço de e-mail clicando no botão abaixo.',
        ];

    const html = renderEmailTemplate({
      institutionName: identity.institutionName,
      organization: identity.organization,
      logoUrl,
      tenantUrl: tenant.institution.url || baseUrl,
      brandColor: identity.brandColor,
      title,
      paragraphs,
      buttonText: isInvite ? 'Ativar Minha Conta' : 'Confirmar E-mail',
      buttonUrl: absoluteUrl,
      footerNote:
        'Por razões de segurança, este link expira em 24 horas e pode ser utilizado uma única vez.',
    });

    const text = `
Olá, ${name}!

${
  isInvite
    ? `Você foi convidado(a) para atuar no painel do ${identity.institutionName}.`
    : `Obrigado por registrar-se no ${identity.institutionName}.`
}

Para ${isInvite ? 'ativar sua conta e criar sua senha' : 'confirmar seu endereço de e-mail'}, acesse o link abaixo:
${absoluteUrl}

Este link expira em 24 horas.
    `.trim();

    await transporter.sendMail({
      from: identity.fromFormatted,
      to,
      subject,
      text,
      html,
      replyTo: config.replyTo || undefined,
      attachments: logoAttachment ? [logoAttachment] : undefined,
    });

    logger.info(
      { to, isInvite, context: 'sendAccountConfirmationEmail' },
      '[EmailDispatcher] E-mail de convite/confirmação enviado com sucesso via SMTP.'
    );

    return { sent: true, url: absoluteUrl };
  } catch (error) {
    logger.error(
      { error, to, isInvite, context: 'sendAccountConfirmationEmail' },
      '[EmailDispatcher] Falha no transporte SMTP ao enviar convite/confirmação.'
    );
    return {
      sent: false,
      url: absoluteUrl,
      error: 'Não foi possível entregar o e-mail através do servidor SMTP.',
    };
  }
}

/**
 * Realiza handshake SMTP e envia mensagem diagnóstica de teste para o endereço informado.
 */
export async function verifySmtpConnectionAndSendTest({
  recipientEmail,
  configOverride,
}: {
  recipientEmail: string;
  configOverride?: StoredEmailConfig;
}): Promise<{ success: boolean; message: string; details?: Record<string, unknown> }> {
  const config = configOverride ?? (await getActiveEmailConfig());
  if (!config) {
    return {
      success: false,
      message: 'Nenhuma configuração de SMTP foi informada ou encontrada no sistema.',
    };
  }

  const tenant = await getTenantConfig();
  const baseUrl = resolveBaseUrl(config.customAppUrl || tenant.institution.url);
  const identity = resolveEmailIdentity({ config, tenant });
  const logoAttachment = await resolveLogoAttachment(tenant.brand?.logo?.header?.src);
  const logoUrl = logoAttachment ? `cid:${logoAttachment.cid}` : undefined;

  try {
    const transporter = createMailTransporter(config);

    // Passo 1: Validação do Handshake e autenticação SMTP
    await transporter.verify();

    // Passo 2: Disparo do e-mail de teste com telemetria diagnóstica
    const timestamp = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    const html = renderEmailTemplate({
      institutionName: identity.institutionName,
      organization: identity.organization,
      logoUrl,
      tenantUrl: tenant.institution.url || baseUrl,
      brandColor: identity.brandColor,
      badge: {
        text: 'Servidor SMTP Operacional',
        variant: 'success',
      },
      title: 'Conexão com o Servidor de E-mail Validada com Sucesso',
      paragraphs: [
        `Este é um e-mail de diagnóstico técnico disparado a partir do painel administrativo do <strong>${identity.institutionName}</strong>.`,
        'Se você recebeu esta mensagem, significa que as credenciais de autenticação, portas e certificados de segurança do seu servidor de e-mail estão <strong>corretamente configurados e operacionais</strong>.',
        'A plataforma está apta a realizar o envio pontual e seguro de convites para novos membros da equipe, instruções de segurança e comunicados institucionais.',
      ],
      contentHtml: `
        <div style="margin: 24px 0 16px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc; overflow: hidden;">
          <div style="padding: 10px 16px; background-color: #f1f5f9; border-bottom: 1px solid #e2e8f0; font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">
            Parâmetros Técnicos da Conexão
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="font-size: 13px; color: #334155; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #64748b; width: 40%;">Servidor Host:</td>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace; font-weight: 600; color: #0f172a;">${config.host}</td>
            </tr>
            <tr>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #64748b;">Porta de Saída:</td>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace; color: #0f172a;">${config.port}</td>
            </tr>
            <tr>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #64748b;">Camada de Criptografia:</td>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">${config.security}</td>
            </tr>
            <tr>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #64748b;">Remetente Configurado:</td>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">${identity.fromFormatted}</td>
            </tr>
            <tr>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #64748b;">Modo de Autenticação:</td>
              <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">${config.authRequired ? 'Credenciais Autenticadas (Ativa)' : 'Sem Autenticação'}</td>
            </tr>
            <tr>
              <td style="padding: 10px 16px; font-weight: 600; color: #64748b;">Data e Hora da Validação:</td>
              <td style="padding: 10px 16px; color: #0f172a;">${timestamp} (Horário de Brasília)</td>
            </tr>
          </table>
        </div>
      `,
      buttonText: 'Acessar Painel Administrativo',
      buttonUrl: buildAbsoluteUrl('/admin/email', baseUrl),
      footerNote: 'Esta é uma mensagem de verificação técnica emitida automaticamente pelo sistema institucional. Por favor, não responda a este e-mail.',
    });

    const text = `
[${identity.institutionName}] Confirmação de Conectividade do Servidor de E-mail

O diagnóstico de conexão e autenticação com o servidor SMTP foi concluído com êxito.

Parâmetros Técnicos da Conexão:
- Servidor Host: ${config.host}
- Porta de Saída: ${config.port}
- Camada de Segurança: ${config.security}
- Remetente Configurado: ${identity.fromFormatted}
- Modo de Autenticação: ${config.authRequired ? 'Autenticado' : 'Sem Autenticação'}
- Data/Hora da Validação: ${timestamp} (Horário de Brasília)
- Status: Conectado e operacional

Esta é uma mensagem automática emitida pelo sistema institucional para validação técnica. Por favor, não responda a este e-mail.
    `.trim();

    await transporter.sendMail({
      from: identity.fromFormatted,
      to: recipientEmail,
      subject: `[${identity.institutionName}] Confirmação de Conectividade do Servidor de E-mail`,
      text,
      html,
      attachments: logoAttachment ? [logoAttachment] : undefined,
    });

    return {
      success: true,
      message: `Conexão SMTP validada com sucesso! Um e-mail de teste foi entregue para ${recipientEmail}.`,
      details: {
        host: config.host,
        port: config.port,
        security: config.security,
        recipient: recipientEmail,
      },
    };
  } catch (error: unknown) {
    const err = error as { code?: string; response?: string; message?: string };
    logger.error({ error, context: 'verifySmtpConnectionAndSendTest' }, 'Falha na verificação SMTP.');

    let friendlyMessage = 'Falha ao conectar ou enviar pelo servidor SMTP.';
    if (err.code === 'EAUTH' || err.response?.includes('535') || err.message?.includes('Username and Password not accepted')) {
      friendlyMessage = 'Falha de autenticação: o usuário ou a senha SMTP informados foram rejeitados pelo servidor.';
    } else if (err.code === 'ECONNREFUSED') {
      friendlyMessage = `Conexão recusada: o servidor em ${config.host}:${config.port} não aceitou a conexão. Verifique se o endereço e a porta estão corretos.`;
    } else if (err.code === 'ETIMEDOUT' || err.code === 'ESOCKETTIMEDOUT') {
      friendlyMessage = `Tempo limite esgotado ao tentar comunicar com ${config.host}:${config.port}. Verifique regras de firewall ou bloqueio de saída na rede.`;
    } else if (err.code === 'DEPTH_ZERO_SELF_SIGNED_CERT' || err.message?.includes('self-signed certificate')) {
      friendlyMessage = 'Certificado SSL/TLS autoassinado rejeitado. Se este for um servidor corporativo interno, marque a opção "Ignorar erros de certificado TLS".';
    } else if (err.message) {
      friendlyMessage = `Erro SMTP: ${err.message}`;
    }

    return {
      success: false,
      message: friendlyMessage,
    };
  }
}
