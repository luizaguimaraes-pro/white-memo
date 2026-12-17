"use client";

import { useEffect, useState, useTransition, useId } from "react";
import {
  HiXMark,
  HiEnvelope,
  HiUser,
  HiShieldCheck,
  HiArchiveBox,
  HiDocumentCheck,
  HiPencilSquare,
  HiEye,
  HiEyeSlash,
  HiBriefcase,
  HiBuildingOffice2,
  HiPhone,
  HiLockClosed,
  HiCheckCircle,
  HiExclamationCircle,
  HiKey,
  HiLockOpen,
  HiShieldExclamation,
  HiPaperAirplane,
  HiSparkles,
} from "react-icons/hi2";
import { toast } from "sonner";
import { useBodyScrollLock } from "@/hooks/use-body-scroll-lock";
import { Role } from "@/generated/prisma";
import {
  checkPasswordStrength,
  generateSecureRandomPassword,
  formatPhoneNumber,
} from "@/lib/schemas/user";
import {
  createUserAction,
  updateUserAction,
  unlockUserAction,
  type UserSummary,
} from "@/app/admin/actions/users";

interface RoleOption {
  readonly value: Role;
  readonly label: string;
  readonly description: string;
  readonly icon: React.ComponentType<{ className?: string; size?: number }>;
}

// Papéis de governança institucional — Estilo sóbrio, executivo e 100% com tokens semânticos
const ROLE_OPTIONS: readonly RoleOption[] = [
  {
    value: Role.ADMIN,
    label: "Administrador",
    description: "Controle e governança global, gerenciamento de papéis e segurança",
    icon: HiShieldCheck,
  },
  {
    value: Role.CURADOR,
    label: "Curador",
    description: "Gestão completa do acervo, aprovação e publicação de coleções",
    icon: HiArchiveBox,
  },
  {
    value: Role.REVISOR,
    label: "Revisor",
    description: "Revisão de qualidade e moderação de contribuições de terceiros",
    icon: HiDocumentCheck,
  },
  {
    value: Role.COLABORADOR,
    label: "Colaborador",
    description: "Criação, edição e catalogação de itens e exposições",
    icon: HiPencilSquare,
  },
  {
    value: Role.CONSULTA,
    label: "Consulta",
    description: "Pesquisa avançada com permissão institucional somente-leitura",
    icon: HiEye,
  },
] as const;

const SUGGESTED_TITLES = [
  "Curador-chefe",
  "Arquivista",
  "Historiador",
  "Coordenador de Acervo",
  "Pesquisador",
  "Diretor",
] as const;

const SUGGESTED_DEPARTMENTS = [
  "Acervo Histórico",
  "Preservação e Restauro",
  "Pesquisa e Difusão",
  "Presidência",
  "TI & Inovação",
] as const;

interface UserModalProps {
  readonly isOpen: boolean;
  readonly user: UserSummary | null;
  readonly onClose: () => void;
  readonly onSuccess: (savedUser: UserSummary, inviteUrl?: string) => void;
}

export function UserModal({
  isOpen,
  user,
  onClose,
  onSuccess,
}: UserModalProps) {
  useBodyScrollLock(isOpen);
  const isEditing = Boolean(user);
  const nameId = useId();
  const emailId = useId();
  const titleId = useId();
  const deptId = useId();
  const phoneId = useId();
  const passId = useId();

  // Estados dos campos
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(Role.CONSULTA);
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");
  const [active, setActive] = useState(true);
  const [initialPasswordMode, setInitialPasswordMode] = useState<"INVITE" | "PASSWORD">("INVITE");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forcePasswordChange, setForcePasswordChange] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  // Estados de toque para validação visual instantânea
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isPending, startTransition] = useTransition();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // Análise em tempo real de senha forte
  const passwordStrength = checkPasswordStrength(password);

  // Validações em tempo real
  const isNameValid = name.trim().length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const [prevUser, setPrevUser] = useState(user);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);

  if ((isOpen && !prevIsOpen) || (isOpen && user !== prevUser)) {
    setPrevIsOpen(true);
    setPrevUser(user);
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setRole(user.role);
      setTitle(user.title || "");
      setDepartment(user.department || "");
      setPhone(user.phone || "");
      setActive(user.active);
      setForcePasswordChange(user.forcePasswordChange);
      setEmailVerified(Boolean(user.emailVerifiedAt));
      setPassword("");
    } else {
      setName("");
      setEmail("");
      setRole(Role.CONSULTA);
      setTitle("");
      setDepartment("");
      setPhone("");
      setActive(true);
      setInitialPasswordMode("INVITE");
      setPassword("");
      setForcePasswordChange(false);
      setEmailVerified(false);
    }
    setTouched({});
    setFieldErrors({});
    setServerError(null);
    setShowPassword(false);
  } else if (!isOpen && prevIsOpen) {
    setPrevIsOpen(false);
  }

  if (!isOpen) return null;

  const isLocked = Boolean(user?.lockedUntil && new Date(user.lockedUntil) > new Date());

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhone(formatPhoneNumber(e.target.value));
  };

  const handleGeneratePassword = () => {
    const generated = generateSecureRandomPassword();
    setPassword(generated);
    setShowPassword(true);
    setTouched((p) => ({ ...p, password: true }));
    toast.success("Senha segura de alta entropia gerada com sucesso!");
  };

  const handleUnlock = async () => {
    if (!user) return;
    const res = await unlockUserAction(user.id);
    if (res.success) {
      toast.success("Conta desbloqueada com sucesso!");
      const updatedUser: UserSummary = {
        ...user,
        lockedUntil: null,
        failedLoginAttempts: 0,
      };
      onSuccess(updatedUser);
    } else {
      toast.error(res.error);
    }
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    setServerError(null);
    setFieldErrors({});

    startTransition(async () => {
      if (isEditing) {
        if (!user) return;
        const res = await updateUserAction({
          id: user.id,
          name: name.trim(),
          email: email.trim(),
          role,
          title: title.trim() || undefined,
          department: department.trim() || undefined,
          phone: phone.trim() || undefined,
          active,
          forcePasswordChange,
          emailVerified,
        });

        if (res.success) {
          toast.success("Usuário atualizado com sucesso!");
          onSuccess(res.data);
          onClose();
        } else {
          setServerError(res.error);
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        }
      } else {
        const res = await createUserAction({
          name: name.trim(),
          email: email.trim(),
          role,
          title: title.trim() || undefined,
          department: department.trim() || undefined,
          phone: phone.trim() || undefined,
          initialPasswordMode,
          password: initialPasswordMode === "PASSWORD" ? password : undefined,
          forcePasswordChange: true,
          emailVerified,
        });

        if (res.success) {
          toast.success("Usuário criado com sucesso!");
          const { inviteUrl, ...createdUser } = res.data;
          onSuccess(createdUser, inviteUrl);
          onClose();
        } else {
          setServerError(res.error);
          if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        }
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl my-8 overflow-hidden rounded-2xl border border-line bg-page shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ─── Header ─── */}
        <div className="flex items-center justify-between gap-3 border-b border-line-subtle px-4 py-4 sm:px-6 sm:py-5 bg-raised">
          <div className="flex items-center gap-3 min-w-0 sm:gap-3.5">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink border border-line-subtle shadow-2xs">
              <HiUser size={24} className="text-action" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight text-ink sm:text-lg">
                {isEditing ? "Editar Usuário Institucional" : "Novo Usuário Institucional"}
              </h2>
              <p className="text-xs text-ink-muted">
                {isEditing
                  ? "Atualize perfil, lotação, função de governança e credenciais de segurança"
                  : "Cadastre um novo colaborador e configure privilégios institucionais de acesso"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Fechar formulário"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-subtle bg-page text-ink-muted transition-all hover:bg-raised hover:text-ink hover:border-line"
          >
            <HiXMark size={22} />
          </button>
        </div>

        {/* ─── Alerta de Lockout se bloqueado ─── */}
        {isEditing && isLocked && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-danger/10 border-b border-danger-ink/20 px-4 sm:px-6 py-3.5 text-xs text-danger-ink">
            <div className="flex items-center gap-2.5">
              <HiShieldExclamation size={22} className="shrink-0 text-danger-ink" />
              <span>
                Esta conta está em <strong>lockout preventivo</strong> após tentativas consecutivas inválidas de senha.
              </span>
            </div>
            <button
              type="button"
              onClick={handleUnlock}
              className="flex items-center gap-2 rounded-xl bg-danger-ink px-4 py-2 text-xs text-on-action font-bold hover:opacity-90 transition-opacity shadow-xs"
            >
              <HiLockOpen size={16} />
              <span>Desbloquear Agora</span>
            </button>
          </div>
        )}

        {/* ─── Formulário ─── */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {serverError && (
            <div className="flex items-center gap-2.5 rounded-xl border border-danger-ink/30 bg-danger/10 p-3.5 text-xs font-semibold text-danger-ink">
              <HiExclamationCircle size={20} className="shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Seção 1: Identificação & Contato */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line-subtle pb-2">
              <HiUser size={20} className="text-action" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                Identificação & Contato
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nome Completo */}
              <div className="sm:col-span-2">
                <label htmlFor={nameId} className="mb-1.5 flex items-center justify-between text-xs font-bold text-ink">
                  <span>
                    Nome Completo <span className="text-action">*</span>
                  </span>
                  {touched.name && (
                    <span className={`text-[11px] font-semibold ${isNameValid ? "text-success-ink" : "text-danger-ink"}`}>
                      {isNameValid ? "✓ Válido" : "Mínimo 2 caracteres"}
                    </span>
                  )}
                </label>
                <div className="relative">
                  <HiUser className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
                  <input
                    id={nameId}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!touched.name) setTouched((p) => ({ ...p, name: true }));
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, name: true }))}
                    required
                    placeholder="Informe o nome completo do usuário"
                    className={`h-11 w-full rounded-xl border bg-page pr-10 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted/50 ${
                      touched.name && !isNameValid
                        ? "border-danger-ink/50 focus:ring-2 focus:ring-danger-ink/20"
                        : "border-line focus:border-action focus:ring-2 focus:ring-action/15"
                    }`}
                  />
                  {touched.name && (
                    <div className="absolute top-1/2 right-3 -translate-y-1/2">
                      {isNameValid ? (
                        <HiCheckCircle size={20} className="text-success-ink" />
                      ) : (
                        <HiExclamationCircle size={20} className="text-danger-ink" />
                      )}
                    </div>
                  )}
                </div>
                {fieldErrors.name ? (
                  <p className="mt-1 text-[11px] font-semibold text-danger-ink">{fieldErrors.name[0]}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Informe o nome completo para identificação no sistema e nos registros de auditoria.
                  </p>
                )}
              </div>

              {/* E-mail */}
              <div>
                <label htmlFor={emailId} className="mb-1.5 flex items-center justify-between text-xs font-bold text-ink">
                  <span>
                    E-mail Institucional <span className="text-action">*</span>
                  </span>
                  {touched.email && (
                    <span className={`text-[11px] font-semibold ${isEmailValid ? "text-success-ink" : "text-danger-ink"}`}>
                      {isEmailValid ? "✓ Válido" : "E-mail inválido"}
                    </span>
                  )}
                </label>
                <div className="relative">
                  <HiEnvelope className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
                  <input
                    id={emailId}
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (!touched.email) setTouched((p) => ({ ...p, email: true }));
                    }}
                    onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                    required
                    placeholder="Informe o e-mail institucional"
                    className={`h-11 w-full rounded-xl border bg-page pr-10 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted/50 ${
                      touched.email && !isEmailValid
                        ? "border-danger-ink/50 focus:ring-2 focus:ring-danger-ink/20"
                        : "border-line focus:border-action focus:ring-2 focus:ring-action/15"
                    }`}
                  />
                  {touched.email && (
                    <div className="absolute top-1/2 right-3 -translate-y-1/2">
                      {isEmailValid ? (
                        <HiCheckCircle size={20} className="text-success-ink" />
                      ) : (
                        <HiExclamationCircle size={20} className="text-danger-ink" />
                      )}
                    </div>
                  )}
                </div>
                {fieldErrors.email ? (
                  <p className="mt-1 text-[11px] font-semibold text-danger-ink">{fieldErrors.email[0]}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Informe o e-mail corporativo utilizado para acesso à plataforma e notificações.
                  </p>
                )}
              </div>

              {/* Telefone / Ramal */}
              <div>
                <label htmlFor={phoneId} className="mb-1.5 block text-xs font-bold text-ink">
                  Telefone / Ramal Institucional
                </label>
                <div className="relative">
                  <HiPhone className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
                  <input
                    id={phoneId}
                    value={phone}
                    onChange={handlePhoneChange}
                    placeholder="Informe o telefone ou ramal institucional"
                    className="h-11 w-full rounded-xl border border-line bg-page pr-3 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted/50 focus:border-action focus:ring-2 focus:ring-action/15"
                  />
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Informe o número de telefone profissional ou ramal de contato da instituição.
                </p>
              </div>
            </div>
          </div>

          {/* Seção 2: Governança Institucional */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line-subtle pb-2">
              <HiShieldCheck size={20} className="text-action" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                Função de Governança no Sistema
              </h3>
            </div>

            {/* Seletor Visual de Papéis com Estilo Executivo */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ROLE_OPTIONS.map((opt) => {
                const isSelected = role === opt.value;
                const IconComponent = opt.icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRole(opt.value)}
                    className={`group flex flex-col items-start rounded-xl border p-4 text-left transition-all relative ${
                      isSelected
                        ? "border-action bg-surface-2/40 ring-2 ring-action/15 shadow-xs"
                        : "border-line-subtle bg-raised hover:border-line hover:bg-page"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <div className="flex items-center gap-3 font-bold text-ink">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                            isSelected
                              ? "bg-action text-on-action border-action shadow-2xs"
                              : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                          }`}
                        >
                          <IconComponent size={22} />
                        </div>
                        <span className="text-sm">{opt.label}</span>
                      </div>
                      <div
                        className={`h-4 w-4 rounded-full border flex items-center justify-center transition-all ${
                          isSelected ? "border-action bg-action" : "border-line bg-page"
                        }`}
                      >
                        {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-on-action" />}
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Cargo e Departamento com Chips Sugeridos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Cargo */}
              <div>
                <label htmlFor={titleId} className="mb-1.5 block text-xs font-bold text-ink">
                  Cargo Institucional
                </label>
                <div className="relative">
                  <HiBriefcase className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
                  <input
                    id={titleId}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Informe o cargo institucional"
                    className="h-11 w-full rounded-xl border border-line bg-page pr-3 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted/50 focus:border-action focus:ring-2 focus:ring-action/15"
                  />
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Informe o cargo ou atribuição funcional exercida na instituição.
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SUGGESTED_TITLES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTitle(t)}
                      className="rounded-lg border border-line-subtle bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:border-line hover:text-ink transition-all"
                    >
                      + {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Departamento */}
              <div>
                <label htmlFor={deptId} className="mb-1.5 block text-xs font-bold text-ink">
                  Departamento / Setor
                </label>
                <div className="relative">
                  <HiBuildingOffice2 className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
                  <input
                    id={deptId}
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Informe o departamento ou setor"
                    className="h-11 w-full rounded-xl border border-line bg-page pr-3 pl-11 text-sm text-ink outline-none transition-all placeholder:text-ink-muted/50 focus:border-action focus:ring-2 focus:ring-action/15"
                  />
                </div>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Informe a unidade organizacional ou departamento de lotação do usuário.
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SUGGESTED_DEPARTMENTS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDepartment(d)}
                      className="rounded-lg border border-line-subtle bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-ink-muted hover:border-line hover:text-ink transition-all"
                    >
                      + {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Seção 3: Parâmetros de Segurança Criptográfica */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-line-subtle pb-2">
              <HiKey size={20} className="text-action" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                Segurança Criptográfica & Credenciais
              </h3>
            </div>

            {!isEditing ? (
              /* Modo Criação: Escolha entre Convite ou Senha Manual */
              <div className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Opção A: Convite Criptográfico */}
                  <button
                    type="button"
                    onClick={() => setInitialPasswordMode("INVITE")}
                    className={`group flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                      initialPasswordMode === "INVITE"
                        ? "border-action bg-surface-2/40 ring-2 ring-action/15 shadow-xs"
                        : "border-line-subtle bg-raised hover:border-line hover:bg-page"
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        initialPasswordMode === "INVITE"
                          ? "bg-action text-on-action border-action"
                          : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                      }`}
                    >
                      <HiPaperAirplane size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-ink">Enviar Convite por E-mail</span>
                        <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success-ink border border-success-ink/20">
                          Recomendado
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                        Gera link criptográfico de 256 bits com validade de 24h para o próprio usuário definir sua credencial.
                      </p>
                    </div>
                  </button>

                  {/* Opção B: Senha Manual */}
                  <button
                    type="button"
                    onClick={() => setInitialPasswordMode("PASSWORD")}
                    className={`group flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                      initialPasswordMode === "PASSWORD"
                        ? "border-action bg-surface-2/40 ring-2 ring-action/15 shadow-xs"
                        : "border-line-subtle bg-raised hover:border-line hover:bg-page"
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        initialPasswordMode === "PASSWORD"
                          ? "bg-action text-on-action border-action"
                          : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                      }`}
                    >
                      <HiKey size={22} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-ink">Definir Senha Inicial Agora</span>
                      <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                        Permite definir manualmente uma senha inicial com medidor de força NIST e checklist visual.
                      </p>
                    </div>
                  </button>
                </div>

                {initialPasswordMode === "PASSWORD" && (
                  <div className="rounded-2xl border border-line bg-surface-2/40 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <label htmlFor={passId} className="text-xs font-bold text-ink">
                        Senha Inicial Provisória <span className="text-action">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleGeneratePassword}
                        className="flex items-center gap-1.5 text-xs font-bold text-action hover:underline"
                      >
                        <HiSparkles size={16} />
                        <span>Gerar Senha Forte Aleatória</span>
                      </button>
                    </div>

                    <div className="relative">
                      <HiLockClosed className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={20} />
                      <input
                        id={passId}
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (!touched.password) setTouched((p) => ({ ...p, password: true }));
                        }}
                        onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                        placeholder="Informe a senha inicial segura"
                        className="h-11 w-full rounded-xl border border-line bg-page pr-20 pl-11 text-sm font-mono text-ink outline-none transition-all placeholder:font-sans placeholder:text-ink-muted/50 focus:border-action focus:ring-2 focus:ring-action/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted hover:text-ink p-1"
                        title={showPassword ? "Ocultar senha" : "Exibir senha"}
                      >
                        {showPassword ? <HiEyeSlash size={20} /> : <HiEye size={20} />}
                      </button>
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      Informe uma senha provisória contendo letras maiúsculas, minúsculas, números e símbolos.
                    </p>

                    {/* Barra de Força da Senha */}
                    {password && (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-ink-muted">Força da Senha:</span>
                          <span
                            className={`font-bold ${
                              passwordStrength.score === 100
                                ? "text-success-ink"
                                : passwordStrength.score >= 60
                                ? "text-warning-ink"
                                : "text-danger-ink"
                            }`}
                          >
                            {passwordStrength.feedback} ({passwordStrength.score}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-line-subtle">
                          <div
                            className={`h-full transition-all duration-300 ${
                              passwordStrength.score === 100
                                ? "bg-success-ink"
                                : passwordStrength.score >= 60
                                ? "bg-warning-ink"
                                : "bg-danger-ink"
                            }`}
                            style={{ width: `${passwordStrength.score}%` }}
                          />
                        </div>
                        {/* Checklist de requisitos */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
                          <span
                            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              passwordStrength.hasMinLength
                                ? "bg-success/15 text-success-ink border border-success-ink/20"
                                : "bg-surface-2 text-ink-muted border border-line-subtle"
                            }`}
                          >
                            {passwordStrength.hasMinLength ? "✓" : "○"} 8+ chars
                          </span>
                          <span
                            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              passwordStrength.hasUpper
                                ? "bg-success/15 text-success-ink border border-success-ink/20"
                                : "bg-surface-2 text-ink-muted border border-line-subtle"
                            }`}
                          >
                            {passwordStrength.hasUpper ? "✓" : "○"} Maiúscula
                          </span>
                          <span
                            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              passwordStrength.hasLower
                                ? "bg-success/15 text-success-ink border border-success-ink/20"
                                : "bg-surface-2 text-ink-muted border border-line-subtle"
                            }`}
                          >
                            {passwordStrength.hasLower ? "✓" : "○"} Minúscula
                          </span>
                          <span
                            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              passwordStrength.hasNumber
                                ? "bg-success/15 text-success-ink border border-success-ink/20"
                                : "bg-surface-2 text-ink-muted border border-line-subtle"
                            }`}
                          >
                            {passwordStrength.hasNumber ? "✓" : "○"} Número
                          </span>
                          <span
                            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              passwordStrength.hasSpecial
                                ? "bg-success/15 text-success-ink border border-success-ink/20"
                                : "bg-surface-2 text-ink-muted border border-line-subtle"
                            }`}
                          >
                            {passwordStrength.hasSpecial ? "✓" : "○"} Símbolo
                          </span>
                        </div>
                      </div>
                    )}
                    {fieldErrors.password && (
                      <p className="text-[11px] font-semibold text-danger-ink">{fieldErrors.password[0]}</p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Modo Edição: Switches de status e verificação */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Switch Ativo */}
                <button
                  type="button"
                  onClick={() => setActive((p) => !p)}
                  className={`group flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                    active
                      ? "border-action/40 bg-surface-2/40 ring-1 ring-action/20"
                      : "border-line-subtle bg-raised"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                        active
                          ? "bg-action text-on-action border-action"
                          : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                      }`}
                    >
                      <HiCheckCircle size={22} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-ink">Conta Ativa</span>
                      <p className="text-xs text-ink-muted">Permite autenticação no sistema</p>
                    </div>
                  </div>
                  <div
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      active ? "bg-action" : "bg-line"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-action shadow-xs transition duration-200 ease-in-out ${
                        active ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </div>
                </button>

                {/* Switch E-mail Verificado */}
                <button
                  type="button"
                  onClick={() => setEmailVerified((p) => !p)}
                  className={`group flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                    emailVerified
                      ? "border-action/40 bg-surface-2/40 ring-1 ring-action/20"
                      : "border-line-subtle bg-raised"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                        emailVerified
                          ? "bg-action text-on-action border-action"
                          : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                      }`}
                    >
                      <HiEnvelope size={22} />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-ink">E-mail Confirmado</span>
                      <p className="text-xs text-ink-muted">Validação de posse do endereço</p>
                    </div>
                  </div>
                  <div
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                      emailVerified ? "bg-action" : "bg-line"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-on-action shadow-xs transition duration-200 ease-in-out ${
                        emailVerified ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </div>
                </button>
              </div>
            )}

            {/* Switch Forçar Troca de Senha */}
            <button
              type="button"
              onClick={() => setForcePasswordChange((p) => !p)}
              className={`group w-full flex items-center justify-between rounded-xl border p-4 text-left transition-all ${
                forcePasswordChange
                  ? "border-warning-ink/40 bg-warning/10 ring-1 ring-warning-ink/20"
                  : "border-line-subtle bg-raised"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                    forcePasswordChange
                      ? "bg-warning/20 text-warning-ink border-warning-ink/30"
                      : "bg-surface-2 text-ink-muted border-line-subtle group-hover:text-ink"
                  }`}
                >
                  <HiKey size={22} />
                </div>
                <div>
                  <span className="text-xs font-bold text-ink">
                    Exigir Redefinição de Senha no Próximo Login
                  </span>
                  <p className="text-xs text-ink-muted">
                    Garante que o usuário crie sua credencial privada no primeiro acesso
                  </p>
                </div>
              </div>
              <div
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                  forcePasswordChange ? "bg-warning-ink" : "bg-line"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                    forcePasswordChange ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </div>
            </button>
          </div>

          {/* ─── Footer & Botões de Ação ─── */}
          <div className="flex items-center justify-end gap-3 border-t border-line-subtle pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="h-11 rounded-xl border border-line bg-page px-6 text-xs font-bold text-ink transition-all hover:bg-raised disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex h-11 items-center gap-2 rounded-xl bg-action px-7 text-xs font-bold text-on-action shadow-sm transition-all hover:-translate-y-0.5 hover:bg-action-hover hover:shadow-md disabled:opacity-50"
            >
              {isPending && (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-on-action/30 border-t-on-action" />
              )}
              <span>{isPending ? "Salvando..." : isEditing ? "Salvar Alterações" : "Criar Usuário"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
