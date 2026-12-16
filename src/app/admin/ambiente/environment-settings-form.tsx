'use client';

import * as React from 'react';
import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  HiOutlineCommandLine,
  HiOutlineGlobeAlt,
  HiOutlineCircleStack,
  HiOutlineShieldCheck,
  HiOutlineCheckCircle,
  HiOutlineArrowPath,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineInformationCircle,
  HiOutlineSignal,
  HiOutlineExclamationTriangle,
  HiOutlineXCircle,
  HiOutlinePlusCircle,
  HiOutlineLockClosed,
} from 'react-icons/hi2';
import {
  environmentSettingsSchema,
  type EnvironmentSettingsInput,
  type EnvironmentSettingsValues,
  type SafeEnvironmentConfig,
  type LogLevel,
  LOG_LEVEL_LABELS,
} from '@/lib/schemas/environment';
import {
  updateEnvironmentSettingsAction,
  testStorageConnectionAction,
  createStorageBucketAction,
  checkPortAvailabilityAction,
} from '@/app/admin/actions/environment';
import { STORAGE_CONNECTION_STATUS } from '@/lib/storage/types';
import type { StorageConnectivityResult } from '@/lib/storage/types';
import type { PortCheckResult } from '@/lib/network/port-checker';
import { Field, Select } from '@/components/admin/ui';
import { cn } from '@/lib/utils';

export interface EnvironmentSettingsFormProps {
  readonly initialConfig?: SafeEnvironmentConfig;
  readonly isLoading?: boolean;
}

export function EnvironmentSettingsForm({
  initialConfig,
  isLoading = false,
}: EnvironmentSettingsFormProps): React.JSX.Element {
  if (isLoading || !initialConfig) {
    return <EnvironmentSettingsFormSkeleton />;
  }

  return <EnvironmentSettingsFormInner initialConfig={initialConfig} />;
}

function EnvironmentSettingsFormInner({
  initialConfig,
}: {
  readonly initialConfig: SafeEnvironmentConfig;
}): React.JSX.Element {
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isPendingSave, startTransitionSave] = useTransition();

  // Estados de Validação em Tempo Real e Resiliência
  const [isTestingStorage, setIsTestingStorage] = useState(false);
  const [storageTestResult, setStorageTestResult] = useState<StorageConnectivityResult | null>(null);
  const [isCreatingBucket, setIsCreatingBucket] = useState(false);

  const [isCheckingPort, setIsCheckingPort] = useState(false);
  const [portCheckResult, setPortCheckResult] = useState<PortCheckResult | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    watch,
    formState: { errors, touchedFields, dirtyFields },
  } = useForm<EnvironmentSettingsInput, unknown, EnvironmentSettingsValues>({
    resolver: zodResolver(environmentSettingsSchema),
    mode: 'onTouched',
    defaultValues: {
      siteUrl: initialConfig.siteUrl,
      port: initialConfig.port,
      logLevel: initialConfig.logLevel,
      s3Endpoint: initialConfig.s3Endpoint,
      s3Region: initialConfig.s3Region,
      s3BucketName: initialConfig.s3BucketName,
      s3AccessKey: initialConfig.s3AccessKey,
      s3SecretKey: '',
    },
  });

  const isFieldValid = (field: keyof EnvironmentSettingsInput): boolean => {
    return Boolean((touchedFields[field] || dirtyFields[field]) && !errors[field]);
  };

  const handleTestStorage = async () => {
    setIsTestingStorage(true);
    try {
      const currentValues = watch();
      const res = await testStorageConnectionAction({
        s3Endpoint: currentValues.s3Endpoint,
        s3BucketName: currentValues.s3BucketName,
        s3Region: currentValues.s3Region,
        s3AccessKey: currentValues.s3AccessKey,
        s3SecretKey: currentValues.s3SecretKey || undefined,
      });

      if (res.success) {
        setStorageTestResult(res.data);
        if (res.data.success) {
          toast.success(res.data.message);
        } else if (res.data.status === STORAGE_CONNECTION_STATUS.BUCKET_NOT_FOUND) {
          toast.warning('Servidor S3 conectado, mas o bucket informado não existe.');
        } else if (res.data.status === STORAGE_CONNECTION_STATUS.NON_S3_SERVICE) {
          toast.error('Conflito de porta detectado! Outro serviço não-S3 está escutando na porta.');
        } else {
          toast.error(res.data.message);
        }
      } else {
        toast.error(res.error || 'Falha ao executar teste de conectividade.');
      }
    } finally {
      setIsTestingStorage(false);
    }
  };

  const handleCreateBucket = async () => {
    setIsCreatingBucket(true);
    try {
      const currentValues = watch();
      const res = await createStorageBucketAction({
        s3Endpoint: currentValues.s3Endpoint,
        s3BucketName: currentValues.s3BucketName,
        s3Region: currentValues.s3Region,
        s3AccessKey: currentValues.s3AccessKey,
        s3SecretKey: currentValues.s3SecretKey || undefined,
      });

      if (res.success) {
        toast.success(res.data.message);
        await handleTestStorage();
      } else {
        toast.error(res.error || 'Não foi possível criar o bucket.');
      }
    } finally {
      setIsCreatingBucket(false);
    }
  };

  const handleCheckPort = async () => {
    setIsCheckingPort(true);
    try {
      const currentPort = watch('port');
      const res = await checkPortAvailabilityAction(currentPort);
      if (res.success) {
        setPortCheckResult(res.data);
        if (res.data.available) {
          toast.success(res.data.message);
        } else if (res.data.isCurrentAppPort) {
          toast.info(res.data.message);
        } else {
          toast.warning(res.data.message);
        }
      } else {
        toast.error(res.error || 'Falha ao verificar porta.');
      }
    } finally {
      setIsCheckingPort(false);
    }
  };

  const onSubmit = (values: EnvironmentSettingsValues) => {
    startTransitionSave(async () => {
      const result = await updateEnvironmentSettingsAction(values);
      if (result.success) {
        toast.success('Parâmetros de infraestrutura atualizados com sucesso!', {
          description: result.data.isDiskWritable
            ? 'O arquivo de ambiente (.env) e a memória de execução foram sincronizados com sucesso.'
            : 'Configurações operacionais aplicadas com sucesso à memória do processo.',
        });
        if (values.s3SecretKey && values.s3SecretKey.trim().length > 0) {
          setValue('s3SecretKey', '', { shouldDirty: false, shouldTouch: false });
        }
      } else {
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages[0]) {
              setError(key as keyof EnvironmentSettingsInput, {
                type: 'server',
                message: messages[0],
              });
            }
          }
        }
        toast.error(result.error || 'Falha ao atualizar parâmetros de infraestrutura.');
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Banner de Status do Ambiente */}
      <div className="rounded-xl border border-line bg-surface-2/40 p-5 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-action/10 text-action">
            <HiOutlineCommandLine className="size-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-ink">Painel de Infraestrutura e Persistência de Ambiente</h2>
              <span
                className={cn(
                  'rounded-pill px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase',
                  initialConfig.isDiskWritable
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                )}
              >
                {initialConfig.isDiskWritable ? 'Sincronização Ativa (.env Gravável)' : 'Modo Imutável (Somente Leitura)'}
              </span>
            </div>
            <p className="text-xs font-medium text-ink-2 leading-relaxed">
              Configure parâmetros operacionais de rede, conectividade e armazenamento de arquivos da sua instalação.
              Ao salvar, as alterações são consolidadas de modo atômico no arquivo de configuração do sistema
              (com geração de cópia de segurança <code className="font-mono text-ink">.env.bak</code>) e aplicadas imediatamente à memória de execução do servidor.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Card 1: Endereçamento e Rede */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlineGlobeAlt className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Conectividade e Endereçamento de Rede</h3>
              <p className="text-xs font-medium text-ink-2">
                Definição do endereço canônico oficial de acesso público e da porta de comunicação do serviço.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2">
              <Field
                id="siteUrl"
                type="url"
                label="Endereço Web Oficial do Portal (URL Canônica)"
                required
                placeholder="Informe o endereço web oficial do portal"
                {...register('siteUrl')}
                error={errors.siteUrl?.message}
                valid={isFieldValid('siteUrl') && Boolean(watch('siteUrl'))}
                help="Informe o endereço público canônico utilizado para gerar links de convites institucionais, redefinição de senhas e indexação em mecanismos de busca (SEO)."
              />
            </div>

            <div>
              <Field
                id="port"
                type="number"
                label="Porta de Comunicação do Serviço (HTTP)"
                required
                placeholder="Informe a porta de comunicação do serviço"
                {...register('port')}
                error={errors.port?.message}
                valid={isFieldValid('port') && Boolean(watch('port'))}
                help="Informe a porta TCP local em que a aplicação escuta e processa requisições de rede."
                action={
                  <button
                    type="button"
                    onClick={handleCheckPort}
                    disabled={isCheckingPort}
                    className="text-[11px] font-bold text-action hover:underline cursor-pointer inline-flex items-center gap-1"
                    title="Verificar se esta porta está livre no servidor"
                  >
                    {isCheckingPort ? (
                      <HiOutlineArrowPath className="size-3.5 animate-spin text-action" />
                    ) : (
                      'Checar Porta'
                    )}
                  </button>
                }
              />
              {portCheckResult && (
                <div
                  className={cn(
                    'mt-2 rounded-lg border p-2.5 text-xs font-medium flex items-start gap-2 animate-in fade-in',
                    portCheckResult.available
                      ? 'border-success-ink/30 bg-success/20 text-success-ink'
                      : portCheckResult.isCurrentAppPort
                      ? 'border-info-ink/30 bg-info/20 text-info-ink'
                      : 'border-warning-ink/30 bg-warning/20 text-warning-ink'
                  )}
                >
                  {portCheckResult.available ? (
                    <HiOutlineCheckCircle className="size-4 shrink-0 text-success-ink mt-0.5" />
                  ) : portCheckResult.isCurrentAppPort ? (
                    <HiOutlineInformationCircle className="size-4 shrink-0 text-info-ink mt-0.5" />
                  ) : (
                    <HiOutlineExclamationTriangle className="size-4 shrink-0 text-warning-ink mt-0.5" />
                  )}
                  <span>{portCheckResult.message}</span>
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <Controller
                control={control}
                name="logLevel"
                render={({ field }) => (
                  <Select
                    label="Nível de Detalhamento de Auditoria e Logs"
                    name="logLevel"
                    value={field.value}
                    onValueChange={(val) => field.onChange(val as LogLevel)}
                    valid={isFieldValid('logLevel') && Boolean(field.value)}
                    options={[
                      { value: 'info', label: LOG_LEVEL_LABELS.info },
                      { value: 'warn', label: LOG_LEVEL_LABELS.warn },
                      { value: 'error', label: LOG_LEVEL_LABELS.error },
                      { value: 'debug', label: LOG_LEVEL_LABELS.debug },
                      { value: 'trace', label: LOG_LEVEL_LABELS.trace },
                      { value: 'fatal', label: LOG_LEVEL_LABELS.fatal },
                    ]}
                    error={errors.logLevel?.message}
                  />
                )}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Armazenamento de Arquivos e Mídia (S3 / MinIO) */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line-subtle pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
                <HiOutlineCircleStack className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">Armazenamento de Mídia e Documentos (S3 / MinIO)</h3>
                <p className="text-xs font-medium text-ink-2">
                  Conexão com o repositório seguro para guarda de documentos digitais, imagens e acervos históricos.
                </p>
              </div>
            </div>

            {/* Botão de Teste de Conexão com Feedback Imediato */}
            <button
              type="button"
              onClick={handleTestStorage}
              disabled={isTestingStorage || isCreatingBucket}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-bold text-ink shadow-2xs transition-all hover:bg-surface-2 disabled:opacity-50 cursor-pointer shrink-0"
              title="Testar comunicação com o endpoint e validar existência do bucket"
            >
              {isTestingStorage ? (
                <>
                  <HiOutlineArrowPath className="size-4 animate-spin text-action" />
                  <span>Testando Conectividade...</span>
                </>
              ) : (
                <>
                  <HiOutlineSignal className="size-4 text-emerald-600" />
                  <span>Testar Conexão do Storage</span>
                </>
              )}
            </button>
          </div>

          {/* Painel de Feedback da Validação de Conectividade */}
          {storageTestResult && (
            <div
              className={cn(
                'rounded-xl border p-4 text-xs shadow-xs animate-in fade-in duration-200',
                storageTestResult.success
                  ? 'border-success-ink/30 bg-success/15 text-ink'
                  : storageTestResult.status === STORAGE_CONNECTION_STATUS.BUCKET_NOT_FOUND
                  ? 'border-warning-ink/30 bg-warning/15 text-ink'
                  : 'border-danger-ink/30 bg-danger/15 text-ink'
              )}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-lg mt-0.5',
                      storageTestResult.success
                        ? 'bg-success-ink/15 text-success-ink'
                        : storageTestResult.status === STORAGE_CONNECTION_STATUS.BUCKET_NOT_FOUND
                        ? 'bg-warning-ink/15 text-warning-ink'
                        : 'bg-danger-ink/15 text-danger-ink'
                    )}
                  >
                    {storageTestResult.success ? (
                      <HiOutlineCheckCircle className="size-5" />
                    ) : storageTestResult.status === STORAGE_CONNECTION_STATUS.BUCKET_NOT_FOUND ? (
                      <HiOutlineExclamationTriangle className="size-5" />
                    ) : (
                      <HiOutlineXCircle className="size-5" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-ink">
                        {storageTestResult.success
                          ? 'Conexão Estabelecida com Sucesso'
                          : storageTestResult.status === STORAGE_CONNECTION_STATUS.BUCKET_NOT_FOUND
                          ? 'Servidor Ativo, mas Compartimento (Bucket) Inexistente'
                          : storageTestResult.status === STORAGE_CONNECTION_STATUS.NON_S3_SERVICE
                          ? 'Conflito de Porta: Outro Serviço Detectado na Porta'
                          : storageTestResult.status === STORAGE_CONNECTION_STATUS.PORT_CLOSED
                          ? 'Conexão Recusada: Porta Fechada ou Serviço Desligado'
                          : storageTestResult.status === STORAGE_CONNECTION_STATUS.AUTH_FAILED
                          ? 'Falha de Autenticação (403 Forbidden)'
                          : 'Falha de Conexão com o Repositório'}
                      </span>
                      {storageTestResult.latencyMs !== undefined && (
                        <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink-2 border border-border">
                          {storageTestResult.latencyMs}ms
                        </span>
                      )}
                    </div>
                    <p className="text-ink-2 font-medium leading-relaxed">
                      {storageTestResult.message}
                    </p>
                    {storageTestResult.suggestedAction && (
                      <p className="text-ink font-semibold text-[11px] pt-1">
                        💡 {storageTestResult.suggestedAction}
                      </p>
                    )}
                    {storageTestResult.suggestedCommand && (
                      <div className="mt-2 flex items-center gap-2 rounded bg-surface p-2 font-mono text-xs border border-border">
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">$ {storageTestResult.suggestedCommand}</span>
                      </div>
                    )}
                  </div>
                </div>

                {storageTestResult.canCreateBucket && (
                  <button
                    type="button"
                    onClick={handleCreateBucket}
                    disabled={isCreatingBucket || isTestingStorage}
                    className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-xs font-bold text-surface shadow-xs transition-all hover:bg-ink/90 disabled:opacity-50 cursor-pointer"
                  >
                    {isCreatingBucket ? (
                      <>
                        <HiOutlineArrowPath className="size-3.5 animate-spin" />
                        <span>Criando Bucket...</span>
                      </>
                    ) : (
                      <>
                        <HiOutlinePlusCircle className="size-3.5" />
                        <span>Criar Bucket &quot;{watch('s3BucketName')}&quot; Agora</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <Field
                id="s3Endpoint"
                type="url"
                label="Ponto de Conexão do Armazenamento (Endpoint)"
                required
                placeholder="Informe o ponto de conexão do armazenamento"
                {...register('s3Endpoint')}
                error={errors.s3Endpoint?.message}
                valid={isFieldValid('s3Endpoint') && Boolean(watch('s3Endpoint'))}
                help="Informe a URL do serviço de armazenamento compatível com o protocolo S3 (MinIO ou AWS S3)."
              />
            </div>

            <div>
              <Field
                id="s3BucketName"
                label="Nome do Compartimento de Mídia (Bucket)"
                required
                placeholder="Informe o nome do compartimento de mídia"
                {...register('s3BucketName')}
                error={errors.s3BucketName?.message}
                valid={isFieldValid('s3BucketName') && Boolean(watch('s3BucketName'))}
                help="Informe o identificador exclusivo do bucket de armazenamento de arquivos digitais."
              />
            </div>

            <div>
              <Field
                id="s3Region"
                label="Região de Hospedagem do Centro de Dados"
                required
                placeholder="Informe a região de hospedagem"
                {...register('s3Region')}
                error={errors.s3Region?.message}
                valid={isFieldValid('s3Region') && Boolean(watch('s3Region'))}
                help="Informe o identificador geográfico da região do centro de dados de armazenamento."
              />
            </div>

            <div>
              <Field
                id="s3AccessKey"
                label="Chave de Identificação de Acesso (Access Key)"
                required
                placeholder="Informe a chave de identificação de acesso"
                {...register('s3AccessKey')}
                error={errors.s3AccessKey?.message}
                valid={isFieldValid('s3AccessKey') && Boolean(watch('s3AccessKey'))}
                help="Informe o identificador público de autenticação no serviço de armazenamento de objetos."
              />
            </div>

            <div>
              <Field
                id="s3SecretKey"
                type={showSecretKey ? 'text' : 'password'}
                label="Chave Secreta de Segurança (Secret Key)"
                placeholder={initialConfig.hasS3SecretKey ? 'Informe a nova chave secreta para substituir' : 'Informe a chave secreta de segurança'}
                {...register('s3SecretKey')}
                error={errors.s3SecretKey?.message}
                valid={isFieldValid('s3SecretKey') && Boolean(watch('s3SecretKey'))}
                help={initialConfig.hasS3SecretKey ? 'Informe a nova credencial ou deixe em branco para preservar a chave criptografada atualmente em uso.' : 'Informe a credencial secreta de autenticação do serviço S3.'}
                action={
                  <button
                    type="button"
                    onClick={() => setShowSecretKey((p) => !p)}
                    aria-label={showSecretKey ? 'Ocultar segredo' : 'Ver segredo'}
                    className="text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    {showSecretKey ? (
                      <HiOutlineEyeSlash className="size-4" />
                    ) : (
                      <HiOutlineEye className="size-4" />
                    )}
                  </button>
                }
              />
            </div>
          </div>
        </div>

        {/* Card 3: Informações de Frota e Segurança do Sistema */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlineShieldCheck className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Identidade da Instância e Governança Criptográfica</h3>
              <p className="text-xs font-medium text-ink-2">
                Parâmetros estruturais, governança de acesso e controles criptográficos da instalação (Nível NSA / NIST SP 800-53).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-line-subtle bg-surface-2/40 p-3 space-y-1">
              <span className="text-xs font-bold text-ink-2 uppercase tracking-wider">Identificador Institucional da Instância</span>
              <p className="text-xs font-mono font-bold text-ink truncate">{initialConfig.clientId}</p>
            </div>

            <div className="rounded-lg border border-line-subtle bg-surface-2/40 p-3 space-y-1">
              <span className="text-xs font-bold text-ink-2 uppercase tracking-wider">Identidade Visual da Instalação</span>
              <p className="text-xs font-mono font-bold text-ink truncate">{initialConfig.activeClient}</p>
            </div>

            <div className="rounded-lg border border-line-subtle bg-surface-2/40 p-3 space-y-1">
              <span className="text-xs font-bold text-ink-2 uppercase tracking-wider">Criptografia de Dados em Repouso</span>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <HiOutlineCheckCircle className="size-4 shrink-0" />
                {initialConfig.hasEncryptionKey ? 'Chave Master Dedicada (AES-256-GCM)' : 'Derivação Segura via AUTH_SECRET'}
              </p>
            </div>
          </div>

          {/* Seção de Políticas Criptográficas e Governança Ativa (.env) */}
          <div className="rounded-lg border border-line-subtle bg-surface-2/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                <HiOutlineLockClosed className="size-3.5 text-action" />
                Políticas de Segurança e Governança Ativa (.env)
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <HiOutlineCheckCircle className="size-3" />
                Em Conformidade
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Cadeia de Auditoria (Genesis)</span>
                <p className="font-mono text-[11px] font-bold text-ink truncate" title={initialConfig.auditGenesisHash || 'Padrão Determinístico'}>
                  {initialConfig.auditGenesisHash
                    ? `${initialConfig.auditGenesisHash.slice(0, 8)}...${initialConfig.auditGenesisHash.slice(-6)}`
                    : 'SHA-256 RFC 8785'}
                </p>
                <p className="text-[10px] text-ink-muted">AU-9 Hash-chaining</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Sessão & Anti-Hijacking</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {Math.round((initialConfig.sessionTtlSeconds ?? 28800) / 3600)}h TTL • {initialConfig.sessionBindUserAgent !== false ? 'Binding Ativo' : 'Sem Binding'}
                </p>
                <p className="text-[10px] text-ink-muted">NIST SP 800-63B</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Lockout Anti-Bruteforce</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {initialConfig.maxFailedAttempts ?? 5} tentativas • {initialConfig.lockoutDurationMinutes ?? 15}m
                </p>
                <p className="text-[10px] text-ink-muted">OWASP ASVS L3</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Rate Limiter & S3 TTL</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {initialConfig.rateLimitEnabled !== false ? `${initialConfig.rateLimitMaxRequests ?? 60}req/${initialConfig.rateLimitWindowSeconds ?? 60}s` : 'Off'} • S3 {Math.round((initialConfig.presignedTtlSeconds ?? 600) / 60)}m
                </p>
                <p className="text-[10px] text-ink-muted">Defesa em Profundidade</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Limites de Upload (.env)</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {initialConfig.maxUploadSizeMb ?? 25}MB Doc • {initialConfig.maxVideoUploadSizeGb ?? 50}GB Vídeo
                </p>
                <p className="text-[10px] text-ink-muted">Proteção contra Exaustão</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Motor de OCR</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {initialConfig.ocrEnabled !== false ? 'Processamento Ativo' : 'Kill-Switch (Pausado)'}
                </p>
                <p className="text-[10px] text-ink-muted">Indexação Assíncrona</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Alertas SIEM (AU-6)</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {initialConfig.hasSecurityWebhook ? 'Webhook Criptográfico' : 'Padrão Local (Stdout)'}
                </p>
                <p className="text-[10px] text-ink-muted">Monitoramento Contínuo</p>
              </div>

              <div className="rounded-md border border-line-subtle bg-surface p-2.5 space-y-1">
                <span className="font-semibold text-ink-2">Modo Operacional</span>
                <p className="font-mono text-[11px] font-bold text-ink">
                  {initialConfig.maintenanceMode ? 'Manutenção' : initialConfig.readOnlyMode ? 'Somente Leitura' : 'Normal / Produção'}
                </p>
                <p className="text-[10px] text-ink-muted">Resiliência Operacional</p>
              </div>
            </div>
          </div>

          <p className="text-xs font-medium text-ink-2 flex items-center gap-1.5 pt-1">
            <HiOutlineInformationCircle className="size-4 shrink-0 text-action" />
            Para parametrização de servidores de correio eletrônico e mensageria institucional, utilize a seção dedicada em{' '}
            <Link href="/admin/email" className="font-bold text-action hover:underline">
              Servidor de E-mail
            </Link>.
          </p>
        </div>

        {/* Barra de Ações */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isPendingSave}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg bg-action px-6 py-2.5 text-sm font-bold text-on-action shadow-sm transition-all hover:bg-action-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action disabled:opacity-50 disabled:cursor-not-allowed'
            )}
          >
            {isPendingSave ? (
              <>
                <HiOutlineArrowPath className="size-4 animate-spin" />
                Gravando Alterações...
              </>
            ) : (
              <>
                <HiOutlineCheckCircle className="size-4" />
                Salvar Parâmetros de Infraestrutura
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export function EnvironmentSettingsFormSkeleton(): React.JSX.Element {
  return (
    <div data-testid="environment-form-skeleton" className="space-y-8 animate-in fade-in duration-200">
      {/* Banner de Status do Ambiente Skeleton */}
      <div className="rounded-xl border border-line bg-surface-2/40 p-5 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-muted animate-pulse">
            <HiOutlineCommandLine className="size-5" />
          </div>
          <div className="w-full space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-72 rounded bg-surface-2 animate-pulse" />
              <div className="h-5 w-40 rounded-full bg-surface-2 animate-pulse" />
            </div>
            <div className="h-3 w-full max-w-xl rounded bg-surface-2/60 animate-pulse" />
            <div className="h-3 w-full max-w-md rounded bg-surface-2/40 animate-pulse" />
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Card 1: Endereçamento e Rede Skeleton */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-ink-muted animate-pulse">
              <HiOutlineGlobeAlt className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="h-4 w-60 max-w-full rounded bg-surface-2 animate-pulse" />
              <div className="h-3 w-96 max-w-full rounded bg-surface-2/60 animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2">
              <Field
                id="siteUrl"
                label="Endereço Web Oficial do Portal (URL Canônica)"
                loading
                help="Endereço público canônico utilizado para gerar links de convites institucionais, redefinição de senhas e indexação em mecanismos de busca (SEO)."
              />
            </div>

            <div>
              <Field
                id="port"
                label="Porta de Comunicação do Serviço (HTTP)"
                loading
                help="Porta TCP local em que a aplicação escuta e processa requisições de rede."
              />
            </div>

            <div className="md:col-span-2">
              <Select
                label="Nível de Detalhamento de Auditoria e Logs"
                name="logLevel"
                loading
                options={[]}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Armazenamento de Arquivos e Mídia Skeleton */}
        <div className="rounded-xl border border-line bg-raised p-4 sm:p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line-subtle pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-muted animate-pulse">
                <HiOutlineCircleStack className="size-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="h-4 w-72 max-w-full rounded bg-surface-2 animate-pulse" />
                <div className="h-3 w-96 max-w-full rounded bg-surface-2/60 animate-pulse" />
              </div>
            </div>

            <div className="h-9 w-48 max-w-full rounded-lg bg-surface-2 animate-pulse" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field
              id="s3Endpoint"
              label="Ponto de Conexão do Armazenamento (Endpoint URL)"
              loading
              help="URL de conexão da API de armazenamento de objetos S3 ou MinIO."
            />

            <Field
              id="s3BucketName"
              label="Nome do Compartimento de Mídia (Bucket Name)"
              loading
              help="Nome do repositório/bucket destinado ao armazenamento de arquivos."
            />

            <Field
              id="s3Region"
              label="Região de Hospedagem do Centro de Dados (Region)"
              loading
              help="Identificador geográfico do cluster ou região da nuvem."
            />

            <Field
              id="s3AccessKey"
              label="Chave de Identificação de Acesso (Access Key ID)"
              loading
              help="Chave de identificação pública para autenticação na API de armazenamento."
            />

            <div className="md:col-span-2">
              <Field
                id="s3SecretKey"
                label="Chave Secreta de Segurança (Secret Access Key)"
                loading
                help="Credencial criptográfica confidencial de acesso à infraestrutura de armazenamento."
              />
            </div>
          </div>
        </div>

        {/* Card 3: Identidade da Instância e Governança Criptográfica Skeleton */}
        <div className="rounded-xl border border-line bg-raised p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-muted animate-pulse">
              <HiOutlineShieldCheck className="size-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="h-4 w-80 max-w-full rounded bg-surface-2 animate-pulse" />
              <div className="h-3 w-96 max-w-full rounded bg-surface-2/60 animate-pulse" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="rounded-lg border border-line-subtle bg-surface-2/40 p-3 space-y-2 animate-pulse">
                <div className="h-3 w-36 rounded bg-surface-2" />
                <div className="h-4 w-28 rounded bg-surface-2/70" />
              </div>
            ))}
          </div>
        </div>

        {/* Barra de Ações Skeleton */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <div className="h-10 w-64 rounded-lg bg-surface-2 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

