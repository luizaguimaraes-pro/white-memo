"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { HiOutlineKey, HiOutlineShieldCheck } from "react-icons/hi2";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
    licenseFormSchema,
    LICENSE_PLANS,
    LICENSE_PLAN_LABELS,
    LicensePlan,
    type LicenseFormValues,
} from "@/lib/schemas/license";
import { PLAN_PRESETS } from "@/lib/constants/governance";
import { issueLicenseAction } from "@/app/actions/control-actions";

export interface IssueLicenseModalProps {
    readonly isOpen: boolean;
    readonly onClose: () => void;
    readonly clients: ReadonlyArray<{ id: string; name: string; slug: string }>;
}

export function IssueLicenseModal({
    isOpen,
    onClose,
    clients,
}: IssueLicenseModalProps): React.JSX.Element {
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    const defaultValidUntil = React.useMemo(() => {
        const d = new Date();
        d.setFullYear(d.getFullYear() + 1);
        return d.toISOString().slice(0, 10);
    }, []);

    const defaultPlanPreset = PLAN_PRESETS[LicensePlan.PRO];

    const {
        register,
        handleSubmit,
        setValue,
        reset,
        formState: { errors },
    } = useForm<LicenseFormValues>({
        resolver: zodResolver(licenseFormSchema),
        defaultValues: {
            clientId: clients[0]?.id || "",
            plan: "PRO",
            validUntil: defaultValidUntil,
            gracePeriodDays: defaultPlanPreset.defaultGracePeriodDays,
            maxItems: defaultPlanPreset.defaultMaxItems,
            maxStorageGb: defaultPlanPreset.defaultMaxStorageGb,
            maxUsers: defaultPlanPreset.defaultMaxUsers,
        },
    });

    const handlePlanChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedPlan = e.target.value as LicensePlan;
        const preset = PLAN_PRESETS[selectedPlan];
        if (preset) {
            setValue("maxItems", preset.defaultMaxItems, { shouldValidate: true });
            setValue("maxStorageGb", preset.defaultMaxStorageGb, { shouldValidate: true });
            setValue("maxUsers", preset.defaultMaxUsers, { shouldValidate: true });
            setValue("gracePeriodDays", preset.defaultGracePeriodDays, { shouldValidate: true });
        }
    };

    const onSubmit = async (data: LicenseFormValues) => {
        setIsSubmitting(true);
        try {
            // Garante formato ISO correto para a data
            const isoValidUntil = data.validUntil.includes("T")
                ? data.validUntil
                : `${data.validUntil}T23:59:59.999Z`;

            const preset = PLAN_PRESETS[data.plan as LicensePlan];
            const enabledFeaturesMap: Record<string, boolean> = {};
            if (preset) {
                for (const f of preset.defaultFeatures) {
                    enabledFeaturesMap[f] = true;
                }
            }

            const res = await issueLicenseAction({
                ...data,
                validUntil: isoValidUntil,
                features: enabledFeaturesMap,
            });

            if (res.success) {
                toast.success(`Licença ${res.data.licenseKey} emitida com sucesso!`);
                reset();
                onClose();
            } else {
                toast.error(res.error || "Erro ao emitir licença.");
            }
        } catch {
            toast.error("Erro de conexão com o servidor central.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const planOptions = LICENSE_PLANS.map((p) => ({
        value: p,
        label: LICENSE_PLAN_LABELS[p],
    }));

    const clientOptions = clients.map((c) => ({
        value: c.id,
        label: `${c.name} (${c.slug})`,
    }));

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Emitir Nova Licença Digital"
            description="Geração de chave de alta integridade com assinatura criptográfica e limites contratuais."
            maxWidth="xl"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <SelectField
                        label="Instituição / Cliente"
                        options={clientOptions}
                        error={errors.clientId?.message}
                        required
                        {...register("clientId")}
                    />

                    <SelectField
                        label="Plano de Licença"
                        options={planOptions}
                        error={errors.plan?.message}
                        required
                        {...register("plan", { onChange: handlePlanChange })}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Field
                        label="Cota de Itens"
                        type="number"
                        placeholder="Ex: 50000"
                        error={errors.maxItems?.message}
                        required
                        {...register("maxItems", { valueAsNumber: true })}
                    />

                    <Field
                        label="Storage Máx (GB)"
                        type="number"
                        placeholder="Ex: 100"
                        error={errors.maxStorageGb?.message}
                        required
                        {...register("maxStorageGb", { valueAsNumber: true })}
                    />

                    <Field
                        label="Usuários Concorrentes"
                        type="number"
                        placeholder="Ex: 20"
                        error={errors.maxUsers?.message}
                        required
                        {...register("maxUsers", { valueAsNumber: true })}
                    />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field
                        label="Vigência Até"
                        type="date"
                        error={errors.validUntil?.message}
                        required
                        {...register("validUntil")}
                    />

                    <Field
                        label="Carência pós-expiração (dias)"
                        type="number"
                        placeholder="Ex: 15"
                        error={errors.gracePeriodDays?.message}
                        required
                        {...register("gracePeriodDays", { valueAsNumber: true })}
                    />
                </div>

                <div className="p-3.5 rounded-xl bg-blue-950/40 border border-blue-800/40 flex items-start gap-3">
                    <HiOutlineShieldCheck className="size-5 text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-xs text-blue-200">
                        <span className="font-semibold block text-blue-100">
                            Assinatura Digital Automática
                        </span>
                        A chave gerada conterá um selo criptográfico assinado pela autoridade
                        central do Control Plane.
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
                    <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
                        Cancelar
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        loading={isSubmitting}
                        icon={<HiOutlineKey className="size-4" />}
                    >
                        Emitir e Assinar Licença
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
