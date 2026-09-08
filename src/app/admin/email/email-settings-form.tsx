'use client';

import * as React from 'react';
import { useState, useTransition, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  HiOutlineEnvelope,
  HiOutlineServerStack,
  HiOutlineShieldCheck,
  HiOutlineKey,
  HiOutlinePaperAirplane,
  HiOutlineCheckCircle,
  HiOutlineExclamationTriangle,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineBolt,
  HiOutlineArrowPath,
  HiOutlineGlobeAlt,
  HiOutlineClipboardDocument,
  HiOutlineCheckBadge,
  HiOutlineCpuChip,
} from 'react-icons/hi2';
import {
  emailConfigSchema,
  testEmailSchema,
  verifyDomainSchema,
  type EmailConfigInput,
  type EmailConfigValues,
  type SafeEmailConfig,
  type EmailSecurityMode,
  EMAIL_SECURITY_LABELS,
} from '@/lib/schemas/email-config';
import {
  saveEmailSettingsAction,
  testEmailSettingsAction,
  verifyDomainDnsAction,
  enqueueTestEmailAction,
  enqueueVerifyDnsAction,
  getEmailTaskStatusAction,
} from '@/app/admin/actions/email';
import {
  EmailTaskType,
  EmailTaskStatus,
  type SafeEmailTaskJob,
} from '@/lib/queue/email-task-contracts';
import { extractDomain } from '@/lib/utils/domain';
import type { DomainHealthResult } from '@/lib/email/types';
import { Field, Select, Checkbox } from '@/components/admin/ui';
import { cn } from '@/lib/utils';

export interface EmailSettingsFormProps {
  readonly initialConfig: SafeEmailConfig;
  readonly adminEmail?: string;
}

interface SmtpPreset {
  readonly name: string;
  readonly host: string;
  readonly port: number;
  readonly security: EmailSecurityMode;
  readonly authRequired: boolean;
  readonly note: string;
}

const SMTP_PRESETS: readonly SmtpPreset[] = [
  {
    name: 'Google Workspace',
    host: 'smtp.gmail.com',
    port: 587,
    security: 'TLS',
    authRequired: true,
    note: 'Utilize uma Senha de App criada nas configurações de segurança da conta Google.',
  },
  {
    name: 'Microsoft 365',
    host: 'smtp.office365.com',
    port: 587,
    security: 'TLS',
    authRequired: true,
    note: 'Utilize sua conta institucional com envio SMTP habilitado pelo administrador do Microsoft 365.',
  },
  {
    name: 'Amazon SES',
    host: 'email-smtp.us-east-1.amazonaws.com',
    port: 587,
    security: 'TLS',
    authRequired: true,
    note: 'Insira o usuário e a senha de SMTP gerados no painel do Amazon SES.',
  },
  {
    name: 'Servidor Local / Rede Interna',
    host: '127.0.0.1',
    port: 25,
    security: 'NONE',
    authRequired: false,
    note: 'Para servidores de correio internos na mesma rede da instituição (sem autenticação).',
  },
] as const;

export function EmailSettingsForm({
  initialConfig,
  adminEmail = '',
}: EmailSettingsFormProps): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false);
  const [hasStoredPassword, setHasStoredPassword] = useState(initialConfig.hasPassword);
  const [isPendingSave, startTransitionSave] = useTransition();

  // Estados da Fila Assíncrona para Teste de E-mail
  const [testQueueJob, setTestQueueJob] = useState<SafeEmailTaskJob | null>(null);
  const [isEnqueuingTest, setIsEnqueuingTest] = useState(false);
  const testPollingRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  // Estados da Fila Assíncrona para Verificação DNS
  const [dnsQueueJob, setDnsQueueJob] = useState<SafeEmailTaskJob | null>(null);
  const [isEnqueuingDns, setIsEnqueuingDns] = useState(false);
  const dnsPollingRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  // Limpa eventuais timers pendentes no unmount
  useEffect(() => {
    return () => {
      if (testPollingRef.current) clearInterval(testPollingRef.current);
      if (dnsPollingRef.current) clearInterval(dnsPollingRef.current);
    };
  }, []);

  const [testEmail, setTestEmail] = useState(adminEmail);
  const [testResult, setTestResult] = useState<{
    status: 'idle' | 'success' | 'error';
    message: string;
  }>({ status: 'idle', message: '' });

  // Diagnóstico de Domínio e DNS
  const initialDomain = extractDomain(initialConfig.fromEmail || initialConfig.customAppUrl || '');
  const [domainQuery, setDomainQuery] = useState(initialDomain);
  const [dnsHealth, setDnsHealth] = useState<DomainHealthResult | null>(null);
  const [activeGuideTab, setActiveGuideTab] = useState<'vps' | 'cpanel' | 'cloudflare'>('vps');

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    control,
    formState: { errors, touchedFields, dirtyFields },
  } = useForm<EmailConfigInput, unknown, EmailConfigValues>({
    resolver: zodResolver(emailConfigSchema),
    mode: 'onTouched',
    defaultValues: {
      enabled: initialConfig.enabled,
      host: initialConfig.host,
      port: initialConfig.port,
      security: initialConfig.security,
      authRequired: initialConfig.authRequired,
      user: initialConfig.user,
      pass: '',
      ignoreTlsErrors: initialConfig.ignoreTlsErrors,
      fromName: initialConfig.fromName,
      fromEmail: initialConfig.fromEmail,
      replyTo: initialConfig.replyTo,
      customAppUrl: initialConfig.customAppUrl,
    },
  });

  const isFieldValid = (field: keyof EmailConfigInput): boolean => {
    return Boolean((touchedFields[field] || dirtyFields[field]) && !errors[field]);
  };

  const isEnabled = watch('enabled');
  const authRequired = watch('authRequired');
  const watchedFromEmail = watch('fromEmail');

  // Atualiza automaticamente a sugestão de domínio ao digitar o e-mail de remetente
  useEffect(() => {
    const extracted = extractDomain(watchedFromEmail);
    if (extracted && !dnsHealth && !domainQuery) {
      setDomainQuery(extracted);
    }
  }, [watchedFromEmail, dnsHealth, domainQuery]);

  const applyPreset = (preset: SmtpPreset) => {
    setValue('host', preset.host, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    setValue('port', preset.port, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    setValue('security', preset.security, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    setValue('authRequired', preset.authRequired, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    toast.info(`Modelo "${preset.name}" aplicado!`, {
      description: preset.note,
    });
  };

  const onSubmit = (values: EmailConfigValues) => {
    startTransitionSave(async () => {
      const result = await saveEmailSettingsAction(values);
      if (result.success) {
        toast.success('Configurações de e-mail salvas com sucesso!', {
          description: 'O serviço de mensagens já está pronto para uso.',
        });
        if (values.pass && values.pass.trim().length > 0) {
          setHasStoredPassword(true);
          setValue('pass', '', { shouldDirty: false, shouldTouch: false });
        }
      } else {
        if (result.fieldErrors) {
          for (const [key, messages] of Object.entries(result.fieldErrors)) {
            if (messages && messages[0]) {
              setError(key as keyof EmailConfigInput, {
                type: 'server',
                message: messages[0],
              });
            }
          }
        }
        toast.error(result.error || 'Não foi possível salvar as configurações.');
      }
    });
  };

  const handleTestConnection = async () => {
    const parse = testEmailSchema.safeParse({ recipientEmail: testEmail });
    if (!parse.success) {
      toast.error(parse.error.issues[0]?.message || 'Informe um e-mail válido para o teste.');
      return;
    }

    if (
      testQueueJob &&
      (testQueueJob.status === EmailTaskStatus.QUEUED || testQueueJob.status === EmailTaskStatus.PROCESSING)
    ) {
      toast.info('Um teste de e-mail já está sendo processado na fila.');
      return;
    }

    setIsEnqueuingTest(true);
    setTestResult({ status: 'idle', message: '' });

    try {
      const res = await enqueueTestEmailAction({ recipientEmail: testEmail });
      setIsEnqueuingTest(false);

      if (!res.success) {
        setTestResult({
          status: 'error',
          message: res.error,
        });
        toast.error(res.error || 'Falha ao enfileirar e-mail de teste.');
        return;
      }

      const jobId = res.data.jobId;
      setTestQueueJob({
        id: jobId,
        type: EmailTaskType.TEST_EMAIL,
        status: EmailTaskStatus.QUEUED,
        createdAt: new Date().toISOString(),
      });

      toast.info('E-mail de teste enfileirado!', {
        description: 'O envio está sendo processado em segundo plano pela fila.',
      });

      if (testPollingRef.current) clearInterval(testPollingRef.current);

      testPollingRef.current = setInterval(async () => {
        try {
          const pollRes = await getEmailTaskStatusAction(jobId);
          if (!pollRes.success) return;

          const job = pollRes.data;
          setTestQueueJob(job);

          if (job.status === EmailTaskStatus.COMPLETED) {
            if (testPollingRef.current) clearInterval(testPollingRef.current);
            const resData = job.result as { message?: string } | undefined;
            setTestResult({
              status: 'success',
              message: resData?.message || 'E-mail enviado e validado com sucesso!',
            });
            toast.success('E-mail de teste enviado com sucesso!');
          } else if (job.status === EmailTaskStatus.FAILED) {
            if (testPollingRef.current) clearInterval(testPollingRef.current);
            setTestResult({
              status: 'error',
              message: job.error || 'Falha ao comunicar com o servidor de e-mail.',
            });
            toast.error(job.error || 'Falha ao comunicar com o servidor de e-mail.');
          }
        } catch {
          // Ignora oscilações pontuais de rede durante o polling
        }
      }, 750);
    } catch (err: unknown) {
      setIsEnqueuingTest(false);
      const msg = err instanceof Error ? err.message : 'Erro ao enfileirar e-mail de teste.';
      setTestResult({ status: 'error', message: msg });
      toast.error(msg);
    }
  };

  const handleVerifyDns = async () => {
    const parse = verifyDomainSchema.safeParse({ domainOrEmail: domainQuery });
    if (!parse.success) {
      toast.error(parse.error.issues[0]?.message || 'Informe um domínio ou e-mail válido.');
      return;
    }

    if (
      dnsQueueJob &&
      (dnsQueueJob.status === EmailTaskStatus.QUEUED || dnsQueueJob.status === EmailTaskStatus.PROCESSING)
    ) {
      toast.info('Uma verificação de DNS já está em processamento na fila.');
      return;
    }

    setIsEnqueuingDns(true);

    try {
      const res = await enqueueVerifyDnsAction({ domainOrEmail: domainQuery });
      setIsEnqueuingDns(false);

      if (!res.success) {
        toast.error(res.error || 'Não foi possível enfileirar a consulta DNS.');
        return;
      }

      const jobId = res.data.jobId;
      setDnsQueueJob({
        id: jobId,
        type: EmailTaskType.VERIFY_DNS,
        status: EmailTaskStatus.QUEUED,
        createdAt: new Date().toISOString(),
      });

      toast.info('Consulta DNS enfileirada com sucesso!', {
        description: 'Os apontamentos SPF, DKIM e DMARC estão sendo consultados pela fila.',
      });

      if (dnsPollingRef.current) clearInterval(dnsPollingRef.current);

      dnsPollingRef.current = setInterval(async () => {
        try {
          const pollRes = await getEmailTaskStatusAction(jobId);
          if (!pollRes.success) return;

          const job = pollRes.data;
          setDnsQueueJob(job);

          if (job.status === EmailTaskStatus.COMPLETED) {
            if (dnsPollingRef.current) clearInterval(dnsPollingRef.current);
            const healthResult = job.result as DomainHealthResult;
            setDnsHealth(healthResult);
            if (healthResult.isHealthy) {
              toast.success('Apontamentos de DNS validados com excelente conformidade!');
            } else {
              toast.warning('Alguns registros recomendados de DNS ainda não foram detectados.');
            }
          } else if (job.status === EmailTaskStatus.FAILED) {
            if (dnsPollingRef.current) clearInterval(dnsPollingRef.current);
            toast.error(job.error || 'Não foi possível consultar o DNS no momento.');
          }
        } catch {
          // Ignora oscilações pontuais de rede durante o polling
        }
      }, 750);
    } catch (err: unknown) {
      setIsEnqueuingDns(false);
      const msg = err instanceof Error ? err.message : 'Erro ao enfileirar consulta DNS.';
      toast.error(msg);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      toast.success(`${label} copiado para a área de transferência!`);
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner de Soberania e Privacidade */}
      <div className="rounded-xl border border-line bg-surface-2/40 p-5 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-action/10 text-action">
            <HiOutlineShieldCheck className="size-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-ink">Comunicação Direta e Protegida</h2>
            <p className="text-xs text-ink-muted leading-relaxed">
              As mensagens são enviadas diretamente pelo servidor de correio da sua instituição,
              preservando a privacidade dos dados e o domínio oficial do seu acervo.
              Todas as senhas e chaves de acesso são salvas com criptografia protegida no banco de dados local.
            </p>
          </div>
        </div>
      </div>

      {/* Indicador de Origem da Configuração (.env vs Banco de Dados) */}
      {initialConfig.configSource === 'env' && (
        <div className="rounded-xl border border-action/30 bg-action/5 p-4 text-xs text-ink flex items-start gap-3 shadow-2xs">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-action/10 text-action mt-0.5">
            <HiOutlineCpuChip className="size-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink">
                Parâmetros Carregados das Variáveis de Ambiente (.env)
              </span>
              <span className="rounded-pill bg-action/10 px-2 py-0.5 text-[10px] font-bold text-action">
                Modo Infraestrutura
              </span>
            </div>
            <p className="text-ink-muted leading-relaxed">
              Os campos abaixo foram pré-preenchidos a partir das variáveis de ambiente configuradas no servidor (ex: Docker Compose ou arquivo <code className="font-mono text-ink">.env</code>).
              Ao salvar o formulário abaixo, as configurações serão persistidas de forma prioritária e criptografadas no banco de dados local.
            </p>
          </div>
        </div>
      )}

      {initialConfig.configSource === 'database' && (
        <div className="rounded-xl border border-success-ink/25 bg-success/15 p-4 text-xs text-ink flex items-start gap-3.5 shadow-2xs">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-success-ink/15 text-success-ink mt-0.5">
            <HiOutlineShieldCheck className="size-4.5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-ink">
                Configuração Ativa no Banco de Dados
              </span>
              <span className="rounded-pill bg-success-ink/15 border border-success-ink/25 px-2 py-0.5 text-[10px] font-bold text-success-ink">
                AES-256-GCM
              </span>
            </div>
            <p className="text-ink-muted leading-relaxed">
              O serviço está operando com as credenciais salvas com segurança no banco de dados da instituição (prioritárias sobre o <code className="font-mono text-ink">.env</code>).
              {initialConfig.updatedAt && (
                <span className="block mt-0.5 text-[11px] text-ink-muted/80">
                  Última atualização em {new Date(initialConfig.updatedAt).toLocaleDateString('pt-BR')} às {new Date(initialConfig.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Card 1: Status Geral de Envio */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
                <HiOutlineEnvelope className="size-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink">Envio Automático de E-mails</h3>
                <p className="text-xs text-ink-muted">
                  Ative para enviar automaticamente convites a novos membros e instruções de acesso.
                </p>
              </div>
            </div>

            <Controller
              control={control}
              name="enabled"
              render={({ field }) => (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    id="email-enabled-switch"
                    aria-checked={Boolean(field.value)}
                    onClick={() => {
                      const next = !field.value;
                      field.onChange(next);
                      if (next) {
                        toast.info('Envio automático ativado', {
                          description: 'Clique em "Salvar Configurações" no rodapé para persistir a alteração.',
                        });
                      }
                    }}
                    className={cn(
                      'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-action',
                      field.value ? 'bg-action' : 'bg-surface-2 border border-line'
                    )}
                  >
                    <span className="sr-only">Ativar envio automático de e-mails</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none inline-block h-6 w-6 transform rounded-full shadow-md transition duration-200 ease-in-out',
                        field.value ? 'translate-x-5 bg-on-action' : 'translate-x-0 bg-ink-muted'
                      )}
                    />
                  </button>
                  <span className="text-xs font-bold text-ink select-none">
                    {field.value ? (
                      <span className="inline-flex items-center gap-1.5 text-success-ink font-bold">
                        <HiOutlineCheckCircle className="size-4" /> Ativado
                      </span>
                    ) : (
                      <span className="text-ink-muted">Desativado</span>
                    )}
                  </span>
                </div>
              )}
            />
          </div>

          {!isEnabled && (
            <div className="mt-4 rounded-lg bg-surface-2/60 border border-line-subtle p-3 text-xs text-ink-muted">
              <strong>Modo manual ativo:</strong> Com o envio automático desativado, os links de convite e recuperação de senha continuarão sendo gerados normalmente na tela para você copiar e compartilhar diretamente com os usuários.
            </div>
          )}
        </div>

        {/* Card 2: Modelos Recomendados (Presets) */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlineBolt className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Configuração Rápida</h3>
              <p className="text-xs text-ink-muted">
                Selecione seu provedor para preencher os dados recomendados com um clique.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {SMTP_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyPreset(preset)}
                className="flex flex-col items-start p-3.5 rounded-lg border border-line-subtle bg-surface-2/40 hover:bg-surface-2 hover:border-action/50 transition-all text-left group"
              >
                <span className="text-xs font-bold text-ink group-hover:text-action transition-colors">
                  {preset.name}
                </span>
                <span className="text-[11px] text-ink-muted mt-1 truncate w-full font-mono">
                  {preset.host}:{preset.port}
                </span>
                <span className="text-[10px] text-ink-muted/80 mt-2 line-clamp-2">
                  {preset.note}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Card 3: Servidor de E-mail */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlineServerStack className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Dados do Servidor de E-mail</h3>
              <p className="text-xs text-ink-muted">
                Endereço e parâmetros de conexão fornecidos pela sua equipe de tecnologia ou provedor.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Host */}
            <div className="md:col-span-2">
              <Field
                id="host"
                label="Servidor de Saída (Host)"
                required
                placeholder="Informe o servidor de saída (host)"
                {...register('host')}
                error={errors.host?.message}
                valid={isFieldValid('host') && Boolean(watch('host'))}
                help="Informe o endereço do servidor SMTP para tráfego de e-mails da instituição."
              />
            </div>

            {/* Porta */}
            <div>
              <Field
                id="port"
                type="number"
                label="Porta"
                required
                placeholder="Informe a porta de conexão"
                {...register('port')}
                error={errors.port?.message}
                valid={isFieldValid('port') && Boolean(watch('port'))}
                help="Informe a porta de comunicação do servidor SMTP (portas habituais: 587 para TLS ou 465 para SSL)."
              />
            </div>

            {/* Tipo de Criptografia */}
            <div className="md:col-span-2">
              <Controller
                control={control}
                name="security"
                render={({ field }) => (
                  <Select
                    label="Criptografia da Conexão"
                    name="security"
                    value={field.value}
                    onValueChange={(val) => field.onChange(val as EmailSecurityMode)}
                    valid={isFieldValid('security') && Boolean(field.value)}
                    options={[
                      { value: 'TLS', label: EMAIL_SECURITY_LABELS.TLS },
                      { value: 'SSL', label: EMAIL_SECURITY_LABELS.SSL },
                      { value: 'NONE', label: EMAIL_SECURITY_LABELS.NONE },
                    ]}
                    error={errors.security?.message}
                  />
                )}
              />
            </div>

            {/* Certificados Autoassinados */}
            <div className="md:col-span-3 pt-2">
              <Controller
                control={control}
                name="ignoreTlsErrors"
                render={({ field }) => (
                  <Checkbox
                    name="ignoreTlsErrors"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Permitir certificados internos ou corporativos"
                    help="Ative apenas se o servidor de e-mail estiver em uma rede restrita da instituição e usar certificado próprio."
                  />
                )}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Autenticação */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlineKey className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Acesso e Credenciais</h3>
              <p className="text-xs text-ink-muted">
                Conta autorizada a enviar mensagens em nome do sistema.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <Controller
              control={control}
              name="authRequired"
              render={({ field }) => (
                <Checkbox
                  name="authRequired"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="O servidor exige usuário e senha para envio"
                  help="Mantenha ativo na maioria dos provedores institucionais e comerciais."
                />
              )}
            />

            {authRequired && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                {/* Usuário */}
                <div>
                  <Field
                    id="user"
                    label="Usuário / E-mail de Envio"
                    required
                    placeholder="Informe o usuário de envio"
                    {...register('user')}
                    error={errors.user?.message}
                    valid={isFieldValid('user') && Boolean(watch('user'))}
                    help="Informe o usuário ou endereço de e-mail institucional utilizado na autenticação SMTP."
                  />
                </div>

                {/* Senha */}
                <div>
                  <Field
                    id="pass"
                    type={showPassword ? 'text' : 'password'}
                    label="Senha ou Chave de Acesso"
                    placeholder={hasStoredPassword ? 'Informe a nova senha para substituir' : 'Informe a senha ou chave de acesso'}
                    {...register('pass')}
                    error={errors.pass?.message}
                    valid={isFieldValid('pass') && Boolean(watch('pass'))}
                    help={hasStoredPassword ? 'Informe a nova credencial ou deixe em branco para manter a senha já configurada e protegida.' : 'Informe a credencial ou senha de aplicativo do provedor SMTP.'}
                    action={
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Ocultar senha' : 'Ver senha'}
                        className="text-ink-muted hover:text-ink transition-colors cursor-pointer"
                      >
                        {showPassword ? (
                          <HiOutlineEyeSlash className="size-4" />
                        ) : (
                          <HiOutlineEye className="size-4" />
                        )}
                      </button>
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card 5: Identidade e Remetente */}
        <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlinePaperAirplane className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Identificação do Remetente</h3>
              <p className="text-xs text-ink-muted">
                Como a sua instituição será apresentada aos destinatários das mensagens.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Nome do Remetente */}
            <div>
              <Field
                id="fromName"
                label="Nome de Exibição"
                required
                placeholder="Informe o nome de exibição"
                {...register('fromName')}
                error={errors.fromName?.message}
                valid={isFieldValid('fromName') && Boolean(watch('fromName'))}
                help="Informe o nome oficial ou departamento exibido como remetente nas mensagens enviadas."
              />
            </div>

            {/* E-mail do Remetente */}
            <div>
              <Field
                id="fromEmail"
                type="email"
                label="E-mail do Remetente"
                required
                placeholder="Informe o e-mail do remetente"
                {...register('fromEmail')}
                error={errors.fromEmail?.message}
                valid={isFieldValid('fromEmail') && Boolean(watch('fromEmail'))}
                help="Informe o endereço de e-mail institucional associado ao remetente das mensagens."
              />
            </div>

            {/* E-mail de Resposta */}
            <div>
              <Field
                id="replyTo"
                type="email"
                label="E-mail para Respostas (opcional)"
                placeholder="Informe o e-mail para respostas"
                {...register('replyTo')}
                error={errors.replyTo?.message}
                valid={isFieldValid('replyTo') && Boolean(watch('replyTo'))}
                help="Informe o endereço de e-mail que receberá as respostas enviadas pelos destinatários."
              />
            </div>

            {/* URL Base da Instalação */}
            <div>
              <Field
                id="customAppUrl"
                type="url"
                label="Endereço do Sistema na Web (URL)"
                placeholder="Informe o endereço web do sistema"
                {...register('customAppUrl')}
                error={errors.customAppUrl?.message}
                valid={isFieldValid('customAppUrl') && Boolean(watch('customAppUrl'))}
                help="Informe o endereço público canônico da aplicação para composição dos links nos e-mails."
              />
            </div>
          </div>
        </div>

        {/* Barra de Ações: Salvar */}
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
                Salvando...
              </>
            ) : (
              <>
                <HiOutlineCheckCircle className="size-4" />
                Salvar Configurações
              </>
            )}
          </button>
        </div>
      </form>

      {/* Card 6: Assistente de Domínio e Entregabilidade (DNS / SPF / DMARC / Hospedagens) */}
      <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line-subtle pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
              <HiOutlineGlobeAlt className="size-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-ink">Assistente de Domínio e Entregabilidade (DNS)</h3>
              <p className="text-xs text-ink-muted">
                Verifique se o domínio do seu e-mail possui os apontamentos recomendados para nunca cair no spam.
              </p>
            </div>
          </div>

          {dnsHealth && (
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-xs font-medium text-ink-muted">Pontuação de Entrega:</span>
              <span
                className={cn(
                  'rounded-pill px-2.5 py-1 text-xs font-bold border',
                  dnsHealth.score >= 80
                    ? 'bg-success/20 text-success-ink border-success-ink/30'
                    : dnsHealth.score >= 50
                    ? 'bg-warning/20 text-warning-ink border-warning-ink/30'
                    : 'bg-danger/20 text-danger-ink border-danger-ink/30'
                )}
              >
                {dnsHealth.score}% {dnsHealth.score >= 80 ? 'Excelente' : dnsHealth.score >= 50 ? 'Bom' : 'Atenção'}
              </span>
            </div>
          )}
        </div>

        {/* Campo de Consulta de Domínio */}
        <div className="space-y-1.5">
          <label htmlFor="domainQuery" className="block text-sm font-semibold text-ink-2">
            Domínio da Instituição para Verificação
          </label>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <input
                id="domainQuery"
                type="text"
                value={domainQuery}
                onChange={(e) => setDomainQuery(e.target.value)}
                placeholder="Informe o domínio da instituição"
                className={cn(
                  'w-full h-10 rounded-lg border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
                  Boolean(domainQuery && domainQuery.trim().length >= 3 && extractDomain(domainQuery)) &&
                    'border-success-ink/60 focus:border-success-ink focus:ring-success-ink/20 pr-10'
                )}
                style={{ borderWidth: 'var(--t-border-width)' }}
              />
              {Boolean(domainQuery && domainQuery.trim().length >= 3 && extractDomain(domainQuery)) && (
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-success-ink">
                  <HiOutlineCheckCircle className="size-4" />
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleVerifyDns}
                disabled={isEnqueuingDns || !domainQuery}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-surface-2 border border-line px-5 text-sm font-bold text-ink transition-colors hover:border-action hover:text-action focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
              >
                {isEnqueuingDns ? (
                  <>
                    <HiOutlineArrowPath className="size-4 animate-spin" />
                    Enfileirando...
                  </>
                ) : (
                  <>
                    <HiOutlineGlobeAlt className="size-4" />
                    Verificar Apontamentos (DNS)
                  </>
                )}
              </button>

              {dnsQueueJob &&
                (dnsQueueJob.status === EmailTaskStatus.QUEUED || dnsQueueJob.status === EmailTaskStatus.PROCESSING) && (
                  <div className="inline-flex h-10 items-center gap-2 rounded-lg bg-surface-2 border border-line px-3 text-xs font-semibold text-action shrink-0 animate-pulse">
                    <HiOutlineArrowPath className="size-3.5 animate-spin" />
                    <span>
                      {dnsQueueJob.status === EmailTaskStatus.QUEUED
                        ? 'Na fila de consulta...'
                        : 'Verificando DNS na fila...'}
                    </span>
                  </div>
                )}
            </div>
          </div>

          <p className="text-xs text-ink-muted">
            Informe o domínio institucional para consulta e validação dos registros SPF, DKIM e DMARC.
          </p>
        </div>

        {/* Resultados dos Registros de DNS */}
        {dnsHealth && dnsHealth.records.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {dnsHealth.records.map((rec) => (
                <div
                  key={rec.recordType}
                  className="flex flex-col justify-between rounded-xl border border-line bg-page p-4 shadow-2xs space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-ink font-mono">{rec.recordType}</span>
                      {rec.status === 'VERIFIED' ? (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-success/20 border border-success-ink/30 px-2 py-0.5 text-[11px] font-bold text-success-ink">
                          <HiOutlineCheckBadge className="size-3.5" /> Válido
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-pill bg-warning/20 border border-warning-ink/30 px-2 py-0.5 text-[11px] font-bold text-warning-ink">
                          <HiOutlineExclamationTriangle className="size-3.5" /> Recomendado
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-bold text-ink">{rec.title}</h4>
                    <p className="text-[11px] text-ink-muted leading-relaxed">{rec.description}</p>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-line-subtle">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-ink-muted uppercase">
                      <span>Registro Sugerido:</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(rec.recommendedValue, `Registro ${rec.recordType}`)}
                        className="inline-flex items-center gap-1 text-action hover:underline"
                      >
                        <HiOutlineClipboardDocument className="size-3" /> Copiar
                      </button>
                    </div>
                    <code className="block rounded bg-surface-2 p-2 text-[10px] font-mono text-ink break-all select-all">
                      {rec.recommendedValue}
                    </code>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Guias Rápidos por Provedor / VPS */}
        <div className="rounded-xl border border-line-subtle bg-surface-2/30 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <HiOutlineCpuChip className="size-5 text-action" />
            <h4 className="text-xs font-bold text-ink uppercase tracking-wide">
              Guias de Instalação Rápida por Ambiente
            </h4>
          </div>

          <div className="flex border-b border-line-subtle gap-2">
            <button
              type="button"
              onClick={() => setActiveGuideTab('vps')}
              className={cn(
                'px-3 py-1.5 text-xs font-bold border-b-2 transition-all',
                activeGuideTab === 'vps'
                  ? 'border-action text-action'
                  : 'border-transparent text-ink-muted hover:text-ink'
              )}
            >
              Servidores VPS & Nuvem
            </button>
            <button
              type="button"
              onClick={() => setActiveGuideTab('cpanel')}
              className={cn(
                'px-3 py-1.5 text-xs font-bold border-b-2 transition-all',
                activeGuideTab === 'cpanel'
                  ? 'border-action text-action'
                  : 'border-transparent text-ink-muted hover:text-ink'
              )}
            >
              cPanel & Hospedagens
            </button>
            <button
              type="button"
              onClick={() => setActiveGuideTab('cloudflare')}
              className={cn(
                'px-3 py-1.5 text-xs font-bold border-b-2 transition-all',
                activeGuideTab === 'cloudflare'
                  ? 'border-action text-action'
                  : 'border-transparent text-ink-muted hover:text-ink'
              )}
            >
              DNS (Cloudflare / Registro.br)
            </button>
          </div>

          <div className="text-xs space-y-3">
            {dnsHealth?.guides ? (
              (() => {
                const currentGuide = dnsHealth.guides.find((g) => g.id === activeGuideTab);
                if (!currentGuide) return null;
                return (
                  <div className="space-y-2.5">
                    <ol className="list-decimal list-inside space-y-1.5 text-ink-muted">
                      {currentGuide.steps.map((step, idx) => (
                        <li key={idx} className="leading-relaxed">
                          <span className="text-ink">{step}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="text-[11px] text-ink-muted/80 bg-surface-2/60 p-2.5 rounded-lg border border-line-subtle">
                      <strong>Dica prática:</strong> {currentGuide.tip}
                    </p>
                  </div>
                );
              })()
            ) : (
              <p className="text-ink-muted">
                Clique no botão &quot;Verificar Apontamentos (DNS)&quot; acima para carregar os passos detalhados personalizados para o seu domínio.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Card 7: Teste de Envio */}
      <div className="rounded-xl border border-line bg-raised p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-3 border-b border-line-subtle pb-4">
          <div className="flex size-10 items-center justify-center rounded-xl bg-surface-2 text-action">
            <HiOutlinePaperAirplane className="size-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-ink">Testar Envio de Mensagem</h3>
            <p className="text-xs text-ink-muted">
              Envie um e-mail de teste para confirmar que a comunicação com o servidor está funcionando.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="testEmail" className="block text-sm font-semibold text-ink-2">
            E-mail de Destino para o Teste
          </label>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <input
                id="testEmail"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Informe o e-mail de destino para o teste"
                className={cn(
                  'w-full h-10 rounded-lg border border-line bg-page px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-action focus:ring-1 focus:ring-action/20 disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
                  Boolean(testEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) &&
                    'border-success-ink/60 focus:border-success-ink focus:ring-success-ink/20 pr-10'
                )}
                style={{ borderWidth: 'var(--t-border-width)' }}
              />
              {Boolean(testEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) && (
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-success-ink">
                  <HiOutlineCheckCircle className="size-4" />
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isEnqueuingTest || !testEmail}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line px-5 text-sm font-bold text-ink transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
              >
                {isEnqueuingTest ? (
                  <>
                    <HiOutlineArrowPath className="size-4 animate-spin" />
                    Enfileirando...
                  </>
                ) : (
                  <>
                    <HiOutlinePaperAirplane className="size-4" />
                    Enviar E-mail de Teste
                  </>
                )}
              </button>

              {testQueueJob &&
                (testQueueJob.status === EmailTaskStatus.QUEUED ||
                  testQueueJob.status === EmailTaskStatus.PROCESSING) && (
                  <div className="inline-flex h-10 items-center gap-2 rounded-lg bg-surface-2 border border-line px-3 text-xs font-semibold text-action shrink-0 animate-pulse">
                    <HiOutlineArrowPath className="size-3.5 animate-spin" />
                    <span>
                      {testQueueJob.status === EmailTaskStatus.QUEUED
                        ? 'Na fila de envio...'
                        : 'Processando envio na fila...'}
                    </span>
                  </div>
                )}
            </div>
          </div>

          <p className="text-xs text-ink-muted">
            Informe o endereço de e-mail que receberá a mensagem de teste de conectividade.
          </p>
        </div>

        {/* Feedback do Teste */}
        {testResult.status === 'success' && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 p-4.5 text-xs flex items-start gap-3.5 shadow-xs transition-all animate-in fade-in-50 duration-200">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs mt-0.5">
              <HiOutlineCheckCircle className="size-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="font-bold text-sm sm:text-base text-emerald-950 dark:text-emerald-100">
                E-mail enviado com sucesso!
              </p>
              <p className="leading-relaxed text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 font-medium">
                {testResult.message}
              </p>
            </div>
          </div>
        )}

        {testResult.status === 'error' && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/40 p-4.5 text-xs flex items-start gap-3.5 shadow-xs transition-all animate-in fade-in-50 duration-200">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs mt-0.5">
              <HiOutlineExclamationTriangle className="size-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <p className="font-bold text-sm sm:text-base text-rose-950 dark:text-rose-100">
                Não foi possível enviar o e-mail
              </p>
              <p className="leading-relaxed text-xs sm:text-sm text-rose-900 dark:text-rose-200 font-medium">
                {testResult.message}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
