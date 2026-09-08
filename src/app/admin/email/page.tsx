import { requireRole, CAN_MANAGE_USERS } from '@/lib/auth';
import { getEmailSettingsAction } from '@/app/admin/actions/email';
import { getTenantConfig } from '@/lib/brand/tenant';
import { EmailSettingsForm } from './email-settings-form';

export const metadata = {
  title: 'Servidor de E-mail',
};

export default async function AdminEmailPage() {
  const admin = await requireRole(CAN_MANAGE_USERS, '/admin');
  const [result, tenant] = await Promise.all([
    getEmailSettingsAction(),
    getTenantConfig(),
  ]);

  const initialConfig = result.success
    ? result.data
    : {
        enabled: false,
        host: '',
        port: 587,
        security: 'TLS' as const,
        authRequired: true,
        user: '',
        hasPassword: false,
        ignoreTlsErrors: false,
        fromName: tenant.institution.name || 'Centro de Memória',
        fromEmail: '',
        replyTo: '',
        customAppUrl: tenant.institution.url || '',
        configSource: 'default' as const,
      };

  return (
    <div className="container-memo py-10">
      <div className="mb-8">
        <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
          Servidor de E-mail
        </h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed max-w-3xl">
          Configure o serviço de e-mail da sua instituição para o envio automático de convites para novos membros,
          confirmações de cadastro e instruções para recuperação de senhas.
        </p>
      </div>

      <EmailSettingsForm initialConfig={initialConfig} adminEmail={admin.email} />
    </div>
  );
}
