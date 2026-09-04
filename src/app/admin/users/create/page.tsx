"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  UserPlus, ArrowLeft, Mail, User, Shield, AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { ROLE_MAP } from "@/lib/constants";
import { userFormSchema, type UserFormValues } from "@/lib/schemas/user";
import { Role } from "@/generated/prisma";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROLES: { value: Role; description: string }[] = [
  { value: Role.CONSULTA, description: "Acesso somente leitura" },
  { value: Role.COLABORADOR, description: "Upload e edição de conteúdo" },
  { value: Role.REVISOR, description: "Moderação e revisão" },
  { value: Role.CURADOR, description: "Aprovação e publicação" },
  { value: Role.ADMIN, description: "Acesso total ao sistema" },
];

export default function CreateUserPage() {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: { role: Role.CONSULTA },
  });
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const onSubmit = async (data: UserFormValues) => {
    setServerError(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (res.ok) {
      toast.success("Usuário criado com sucesso!");
      router.push("/admin/users");
    } else {
      setServerError(json.error ?? "Erro ao criar usuário");
    }
  };

  return (
    <div className="container-memo py-10">
      <div className="mx-auto max-w-xl">
        {/* Back link */}
        <Link
          href="/admin/users"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <ArrowLeft size={14} /> Voltar para usuários
        </Link>

        {/* Title */}
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-action/10 text-action">
            <UserPlus size={20} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-ink">Novo Usuário</h1>
            <p className="text-sm text-ink-muted">
              Preencha os dados para criar o acesso
            </p>
          </div>
        </div>

        {/* Form card */}
        <div className="overflow-hidden rounded-card border border-line-subtle bg-raised shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-8" noValidate>
            {/* Server error */}
            {serverError && (
              <div className="flex items-center gap-2.5 rounded-xl border border-danger-ink/20 bg-danger px-4 py-3 text-sm text-danger-ink">
                <AlertCircle size={15} className="shrink-0" />
                {serverError}
              </div>
            )}

            {/* Name */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink-2">
                Nome completo <span className="text-action">*</span>
              </label>
              <div className="relative">
                <User className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={15} />
                <input
                  {...register("name")}
                  className={`w-full rounded-sm border py-2.5 pr-3.5 pl-10 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-1 ${
                    errors.name
                      ? "border-danger-ink/50 focus:border-danger-ink focus:ring-danger-ink/20"
                      : "border-line bg-page focus:border-action focus:ring-action/20"
                  }`}
                  placeholder="Nome completo do usuário"
                />
              </div>
              {errors.name && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-danger-ink">
                  <AlertCircle size={11} /> {errors.name.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink-2">
                E-mail <span className="text-action">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-muted" size={15} />
                <input
                  type="email"
                  {...register("email")}
                  className={`w-full rounded-sm border py-2.5 pr-3.5 pl-10 text-sm text-ink outline-none transition-all placeholder:text-ink-muted focus:ring-1 ${
                    errors.email
                      ? "border-danger-ink/50 focus:border-danger-ink focus:ring-danger-ink/20"
                      : "border-line bg-page focus:border-action focus:ring-action/20"
                  }`}
                  placeholder="usuario@instituicao.org.br"
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-danger-ink">
                  <AlertCircle size={11} /> {errors.email.message}
                </p>
              )}
            </div>

            {/* Role */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink-2">
                Função / Papel <span className="text-action">*</span>
              </label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full rounded-sm border-line bg-page py-2.5 text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20">
                      <div className="flex items-center gap-2">
                        <Shield size={15} className="text-ink-muted" />
                        <SelectValue placeholder="Selecione a função" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map(({ value, description }) => (
                        <SelectItem key={value} value={value}>
                          {ROLE_MAP[value] ?? value} — {description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.role && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-danger-ink">
                  <AlertCircle size={11} /> {errors.role.message}
                </p>
              )}
            </div>

            {/* Note */}
            <div className="rounded-xl border border-warning-ink/20 bg-warning px-4 py-3 text-sm text-warning-ink">
              <strong>Nota:</strong> O usuário poderá fazer login com o e-mail cadastrado. Certifique-se de comunicá-lo sobre o acesso criado.
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <Link
                href="/admin/users"
                className="rounded-pill border border-line bg-page px-4 py-2.5 text-sm font-semibold text-ink-2 transition-all hover:bg-raised"
              >
                Cancelar
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 rounded-pill bg-action px-5 py-2.5 text-sm font-semibold text-on-action shadow-md shadow-action/20 transition-all hover:bg-action-hover disabled:opacity-60"
              >
                {isSubmitting && (
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-on-action/30 border-t-on-action" />
                )}
                {isSubmitting ? "Criando..." : "Criar Usuário"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
