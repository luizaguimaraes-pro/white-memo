import { requireRole, CAN_MANAGE_USERS } from '@/lib/auth';
import { getEnvironmentSettingsAction } from '@/app/admin/actions/environment';
import { getStorageDiagnostics } from '@/lib/storage/diagnostics';
import { EnvironmentSettingsForm } from './environment-settings-form';
import { StorageHealthCard } from './storage-health-card';

export const metadata = {
  title: 'Ambiente e Infraestrutura',
};

export default async function AdminAmbientePage() {
  await requireRole(CAN_MANAGE_USERS, '/admin');

  const [result, diagnostics] = await Promise.all([
    getEnvironmentSettingsAction(),
    getStorageDiagnostics(),
  ]);

  const initialConfig = result.success
    ? result.data
    : {
        siteUrl: 'http://localhost:3000',
        port: 3000,
        logLevel: 'info' as const,
        s3Endpoint: 'http://localhost:9000',
        s3Region: 'us-east-1',
        s3BucketName: 'whitememo-local',
        s3AccessKey: 'admin',
        hasS3SecretKey: false,
        clientId: 'acervo-demo',
        activeClient: 'arquivo-demo',
        hasEncryptionKey: false,
        isDiskWritable: false,
        envFilePath: '.env',
      };

  return (
    <div className="container-memo py-10">
      <div className="mb-8">
        <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
          Ambiente e Infraestrutura
        </h1>
        <p className="mt-2 text-sm font-medium text-ink-2 leading-relaxed max-w-3xl">
          Gerencie centralizadamente a saúde do disco da VPS, banco de dados, conectividade e armazenamento de arquivos da sua instalação.
          Todas as alterações são aplicadas com segurança atômica e redundância operacional.
        </p>
      </div>

      <StorageHealthCard initialDiagnostics={diagnostics} />

      <EnvironmentSettingsForm initialConfig={initialConfig} />
    </div>
  );
}
