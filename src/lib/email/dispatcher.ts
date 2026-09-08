import nodemailer from 'nodemailer';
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
      fromName: process.env.SMTP_FROM_NAME?.trim() || 'White Memo',
      fromEmail: process.env.SMTP_FROM?.trim() || 'noreply@whitememo.local',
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

/**
 * Gera o template HTML executivo e acessível para e-mails do sistema.
 */
function renderEmailTemplate({
  institutionName,
  title,
  paragraphs,
  buttonText,
  buttonUrl,
  footerNote,
  brandColor = '#004E91',
}: {
  institutionName: string;
  title: string;
  paragraphs: string[];
  buttonText?: string;
  buttonUrl?: string;
  footerNote?: string;
  brandColor?: string;
}): string {
  const paragraphHtml = paragraphs
    .map(
      (p) =>
        `<p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #334155;">${p}</p>`
    )
    .join('');

  const buttonHtml =
    buttonText && buttonUrl
      ? `
      <div style="margin: 32px 0; text-align: center;">
        <a href="${buttonUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: ${brandColor}; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-size: 15px; font-weight: 600; letter-spacing: 0.2px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          ${buttonText}
        </a>
      </div>
      <p style="margin: 16px 0 0; font-size: 12px; line-height: 1.5; color: #64748b; word-break: break-all;">
        Se o botão acima não funcionar, copie e cole o seguinte link no seu navegador:<br />
        <a href="${buttonUrl}" style="color: ${brandColor}; text-decoration: underline;">${buttonUrl}</a>
      </p>
    `
      : '';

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
        <table role="presentation" width="100%" max-width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
          <!-- Header -->
          <tr>
            <td style="padding: 28px 32px; background-color: #ffffff; border-bottom: 2px solid #f1f5f9;">
              <h2 style="margin: 0; font-size: 18px; font-weight: 700; color: #0f172a; letter-spacing: -0.3px;">
                ${institutionName}
              </h2>
            </td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding: 36px 32px 28px;">
              <h1 style="margin: 0 0 20px; font-size: 20px; font-weight: 700; color: #0f172a; line-height: 1.3;">
                ${title}
              </h1>
              ${paragraphHtml}
              ${buttonHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
              <p style="margin: 0 0 8px; font-size: 12px; color: #94a3b8;">
                ${footerNote || 'Esta é uma mensagem automática de segurança emitida pela plataforma White Memo.'}
              </p>
              <p style="margin: 0; font-size: 11px; color: #cbd5e1;">
                ${institutionName} • Centro de Memória Digital
              </p>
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
  const baseUrl = resolveBaseUrl(config?.customAppUrl);
  const absoluteUrl = buildAbsoluteUrl(resetUrl, baseUrl);
  const institutionName = config?.fromName || tenant.institution.name || 'Centro de Memória';

  if (!config || !config.enabled) {
    logger.info(
      { to, name, resetUrl: absoluteUrl, context: 'sendPasswordResetEmail' },
      '[EmailDispatcher] SMTP não configurado ou desativado. Link de recuperação gerado com sucesso para entrega alternativa.'
    );
    return { sent: false, url: absoluteUrl };
  }

  try {
    const transporter = createMailTransporter(config);

    const fromFormatted = `"${config.fromName}" <${config.fromEmail}>`;
    const subject = `Recuperação de Senha — ${institutionName}`;

    const html = renderEmailTemplate({
      institutionName,
      title: 'Redefinição de Senha de Acesso',
      paragraphs: [
        `Olá, <strong>${name}</strong>!`,
        'Recebemos uma solicitação para redefinir a senha da sua conta institucional.',
        'Clique no botão abaixo para criar sua nova senha de acesso.',
      ],
      buttonText: 'Redefinir Minha Senha',
      buttonUrl: absoluteUrl,
      footerNote:
        'Por razões de segurança, este link é válido por 1 hora. Se você não solicitou esta redefinição, nenhuma ação é necessária e sua senha permanece segura.',
      brandColor: tenant.brand.primary || '#004E91',
    });

    const text = `
Olá, ${name}!

Recebemos uma solicitação para redefinir a senha da sua conta institucional no ${institutionName}.

Para redefinir sua senha, acesse o link abaixo:
${absoluteUrl}

Este link expira em 1 hora. Se você não solicitou esta alteração, ignore este e-mail.
    `.trim();

    await transporter.sendMail({
      from: fromFormatted,
      to,
      subject,
      text,
      html,
      replyTo: config.replyTo || undefined,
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
  const baseUrl = resolveBaseUrl(config?.customAppUrl);
  const absoluteUrl = buildAbsoluteUrl(confirmUrl, baseUrl);
  const institutionName = config?.fromName || tenant.institution.name || 'Centro de Memória';

  if (!config || !config.enabled) {
    logger.info(
      { to, name, confirmUrl: absoluteUrl, isInvite, context: 'sendAccountConfirmationEmail' },
      `[EmailDispatcher] SMTP não configurado ou desativado. Link de ${isInvite ? 'convite' : 'confirmação'} gerado para entrega alternativa.`
    );
    return { sent: false, url: absoluteUrl };
  }

  try {
    const transporter = createMailTransporter(config);

    const fromFormatted = `"${config.fromName}" <${config.fromEmail}>`;
    const subject = isInvite
      ? `Convite para acesso — ${institutionName}`
      : `Confirmação de conta — ${institutionName}`;

    const title = isInvite ? 'Bem-vindo(a) à plataforma!' : 'Confirme seu endereço de e-mail';

    const paragraphs = isInvite
      ? [
          `Olá, <strong>${name}</strong>!`,
          `Você foi convidado(a) para atuar no painel do <strong>${institutionName}</strong>.`,
          'Clique no botão abaixo para ativar a sua conta e definir a sua senha de acesso.',
        ]
      : [
          `Olá, <strong>${name}</strong>!`,
          `Obrigado por registrar-se no <strong>${institutionName}</strong>.`,
          'Para garantir a segurança da sua conta, confirme seu endereço de e-mail clicando no botão abaixo.',
        ];

    const html = renderEmailTemplate({
      institutionName,
      title,
      paragraphs,
      buttonText: isInvite ? 'Ativar Minha Conta' : 'Confirmar E-mail',
      buttonUrl: absoluteUrl,
      footerNote:
        'Por razões de segurança, este link expira em 24 horas e pode ser utilizado uma única vez.',
      brandColor: tenant.brand.primary || '#004E91',
    });

    const text = `
Olá, ${name}!

${
  isInvite
    ? `Você foi convidado(a) para atuar no painel do ${institutionName}.`
    : `Obrigado por registrar-se no ${institutionName}.`
}

Para ${isInvite ? 'ativar sua conta e criar sua senha' : 'confirmar seu endereço de e-mail'}, acesse o link abaixo:
${absoluteUrl}

Este link expira em 24 horas.
    `.trim();

    await transporter.sendMail({
      from: fromFormatted,
      to,
      subject,
      text,
      html,
      replyTo: config.replyTo || undefined,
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
  const institutionName = config.fromName || tenant.institution.name || 'White Memo';

  try {
    const transporter = createMailTransporter(config);

    // Passo 1: Validação do Handshake e autenticação SMTP
    await transporter.verify();

    // Passo 2: Disparo do e-mail de teste com telemetria diagnóstica
    const timestamp = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });
    const fromFormatted = `"${config.fromName}" <${config.fromEmail}>`;

    const html = renderEmailTemplate({
      institutionName,
      title: 'Diagnóstico de Conexão SMTP: Sucesso',
      paragraphs: [
        'Este é um e-mail de teste disparado pelo painel administrativo da plataforma White Memo.',
        'Se você recebeu esta mensagem, significa que as credenciais, portas e certificados do seu servidor de e-mail corporativo/institucional estão <strong>corretamente configurados e operacionais</strong>.',
        `<strong>Servidor Host:</strong> ${config.host}<br />` +
          `<strong>Porta:</strong> ${config.port}<br />` +
          `<strong>Modo de Segurança:</strong> ${config.security}<br />` +
          `<strong>Data/Hora da Verificação:</strong> ${timestamp} (Horário de Brasília)`,
      ],
      footerNote: 'Mensagem de teste para validação de entrega em software de prateleira (on-premise).',
      brandColor: tenant.brand.primary || '#004E91',
    });

    const text = `
Teste de Conexão SMTP - White Memo

As configurações do servidor de e-mail institucional foram validadas com sucesso.

- Servidor Host: ${config.host}
- Porta: ${config.port}
- Segurança: ${config.security}
- Remetente: ${config.fromEmail}
- Data/Hora: ${timestamp}
    `.trim();

    await transporter.sendMail({
      from: fromFormatted,
      to: recipientEmail,
      subject: `[Teste White Memo] Verificação SMTP com Sucesso — ${institutionName}`,
      text,
      html,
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
