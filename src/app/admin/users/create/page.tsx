"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  HiOutlineUserPlus,
  HiOutlineArrowLeft,
  HiOutlineEnvelope,
  HiOutlineUser,
  HiOutlineBriefcase,
  HiOutlineBuildingOffice2,
  HiOutlinePhone,
  HiOutlineLockClosed,
  HiOutlineExclamationTriangle,
  HiOutlineKey,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiArrowPath,
} from "react-icons/hi2";
import { toast } from "sonner";
import { ROLE_MAP } from "@/lib/constants";
import {
  createUserSchema,
  INITIAL_PASSWORD_MODE,
  type CreateUserInput,
} from "@/lib/schemas/user";
import { Role } from "@/generated/prisma";
import { Field, Select, Checkbox } from "@/components/admin/ui";
import { createUserAction } from "@/app/admin/actions/users";

const ROLES: readonly { value: Role; description: string }[] = [
  { value: Role.ADMIN, description: "Acesso total, governança e segurança do sistema" },
  { value: Role.CURADOR, description: "Aprovação, publicação e gestão do acervo" },
  { value: Role.REVISOR, description: "Revisão e moderação de contribuições" },
  { value: Role.COLABORADOR, description: "Criação, edição e envio de itens" },
  { value: Role.CONSULTA, description: "Acesso somente leitura e pesquisa interna" },
] as const;

export default function CreateUserPage(): React.JSX.Element {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserInput>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      role: Role.CONSULTA,
      title: "",
      department: "",
      phone: "",
      initialPasswordMode: "INVITE",
      password: "",
      forcePasswordChange: false,
      emailVerified: false,
    },
  });

  const mode = watch("initialPasswordMode");

  const onSubmit = async (data: CreateUserInput) => {
    setServerError(null);
    const res = await createUserAction(data);
    if (res.success) {
      toast.success("Usuário criado com sucesso!");
      router.push("/admin/users");
    } else {
      setServerError(res.error);
    }
  };

  return (
    <div className="container-memo py-10">
      <div className="mx-auto max-w-2xl">
        {/* Voltar */}
        <Link
          href="/admin/users"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <HiOutlineArrowLeft size={14} /> Voltar para gerenciar usuários
        </Link>

        {/* Título */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-action/10 text-action">
            <HiOutlineUserPlus size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink">Novo Usuário Institucional</h1>
            <p className="text-xs text-ink-muted">
              Preencha os dados de governança e defina a política de primeiro acesso
            </p>
          </div>
        </div>

        {/* Formulário Card */}
        <div className="overflow-hidden rounded-card border border-line-subtle bg-raised shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} className="p-4 sm:p-8 space-y-6" noValidate>
            {serverError && (
              <div className="flex items-center gap-2.5 rounded-xl border border-danger-ink/20 bg-danger/10 p-3.5 text-xs font-medium text-danger-ink">
                <HiOutlineExclamationTriangle size={16} className="shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nome */}
              <div className="sm:col-span-2">
                <Field
                  id="name"
                  label="Nome Completo"
                  required
                  placeholder="Informe o nome completo do usuário"
                  icon={<HiOutlineUser className="size-4" />}
                  help="Informe o nome completo para identificação no sistema e nos registros de auditoria."
                  {...register("name")}
                  error={errors.name?.message}
                />
              </div>

              {/* E-mail */}
              <div>
                <Field
                  id="email"
                  type="email"
                  label="E-mail Institucional"
                  required
                  placeholder="Informe o e-mail institucional"
                  icon={<HiOutlineEnvelope className="size-4" />}
                  help="Informe o e-mail corporativo utilizado para acesso à plataforma e notificações."
                  {...register("email")}
                  error={errors.email?.message}
                />
              </div>

              {/* Função */}
              <div>
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      label="Função / Papel"
                      name="role"
                      required
                      value={field.value}
                      onValueChange={(val) => field.onChange(val as Role)}
                      options={ROLES.map((r) => ({
                        value: r.value,
                        label: `${ROLE_MAP[r.value] ?? r.value} — ${r.description}`,
                      }))}
                      help="Informe a função institucional com o perfil de permissões de acesso do usuário."
                      error={errors.role?.message}
                    />
                  )}
                />
              </div>

              {/* Cargo */}
              <div>
                <Field
                  id="title"
                  label="Cargo / Função"
                  placeholder="Informe o cargo institucional"
                  icon={<HiOutlineBriefcase className="size-4" />}
                  help="Informe o cargo ou função exercida na instituição."
                  {...register("title")}
                  error={errors.title?.message}
                />
              </div>

              {/* Departamento */}
              <div>
                <Field
                  id="department"
                  label="Departamento / Setor"
                  placeholder="Informe o departamento ou setor"
                  icon={<HiOutlineBuildingOffice2 className="size-4" />}
                  help="Informe o departamento, setor ou núcleo institucional de atuação."
                  {...register("department")}
                  error={errors.department?.message}
                />
              </div>

              {/* Telefone */}
              <div className="sm:col-span-2">
                <Field
                  id="phone"
                  label="Telefone / Ramal"
                  placeholder="Informe o telefone ou ramal institucional"
                  icon={<HiOutlinePhone className="size-4" />}
                  help="Informe o número de telefone de contato ou ramal interno."
                  {...register("phone")}
                  error={errors.phone?.message}
                />
              </div>
            </div>

            {/* Parâmetros de Senha */}
            <div className="rounded-card border border-line-subtle bg-surface-2/30 p-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
                <HiOutlineKey size={16} className="text-action" />
                Segurança & Primeiro Acesso
              </h3>

              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-line p-3.5 bg-page flex-1 hover:border-action transition-colors">
                    <input
                      type="radio"
                      value={INITIAL_PASSWORD_MODE.INVITE}
                      {...register("initialPasswordMode")}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="text-xs font-bold text-ink">Enviar convite com ativação por e-mail</p>
                      <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed">
                        Gera um token criptográfico único para o usuário definir a própria senha com segurança.
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer rounded-lg border border-line p-3.5 bg-page flex-1 hover:border-action transition-colors">
                    <input
                      type="radio"
                      value={INITIAL_PASSWORD_MODE.PASSWORD}
                      {...register("initialPasswordMode")}
                      className="mt-0.5"
                    />
                    <div>
                      <p className="text-xs font-bold text-ink">Definir senha provisória agora</p>
                      <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed">
                        Defina manualmente uma senha forte provisória para entregar ao usuário.
                      </p>
                    </div>
                  </label>
                </div>

                {mode === INITIAL_PASSWORD_MODE.PASSWORD && (
                  <div className="pt-2">
                    <Field
                      id="password"
                      type={showPassword ? "text" : "password"}
                      label="Senha Provisória Forte"
                      required
                      placeholder="Informe a senha provisória segura"
                      icon={<HiOutlineLockClosed className="size-4" />}
                      help="Informe uma senha inicial contendo letras maiúsculas, minúsculas, números e símbolos."
                      {...register("password")}
                      error={errors.password?.message}
                      action={
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? "Ocultar senha" : "Ver senha"}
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
                )}

                <div className="pt-2 flex flex-col sm:flex-row gap-4">
                  <Controller
                    control={control}
                    name="forcePasswordChange"
                    render={({ field }) => (
                      <Checkbox
                        name="forcePasswordChange"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        label="Exigir redefinição de senha no primeiro login"
                      />
                    )}
                  />

                  <Controller
                    control={control}
                    name="emailVerified"
                    render={({ field }) => (
                      <Checkbox
                        name="emailVerified"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        label="Marcar e-mail como já verificado"
                      />
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                href="/admin/users"
                className="rounded-pill border border-line bg-page px-4 py-2.5 text-xs font-semibold text-ink-2 transition-all hover:bg-raised"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 rounded-pill bg-action px-6 py-2.5 text-xs font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting && (
                  <HiArrowPath className="size-3.5 animate-spin" />
                )}
                <span>{isSubmitting ? "Criando usuário…" : "Criar Usuário"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
