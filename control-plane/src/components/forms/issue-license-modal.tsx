"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { HiOutlineKey, HiOutlineShieldCheck, HiOutlineSparkles } from "react-icons/hi2";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { Checkbox } from "@/components/ui/checkbox";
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
        control,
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
            features: {
                ocrDeepSearch: true,
                auditChain: true,
                customDomain: true,
                voiceReading: true,
                apiAccess: true,
            },
        },
    });

    const handlePlanChange = (selectedPlan: LicensePlan) => {
        const preset = PLAN_PRESETS[selectedPlan];
        if (preset) {
            setValue("maxItems", preset.defaultMaxItems, { shouldValidate: true });
            setValue("maxStorageGb", preset.defaultMaxStorageGb, { shouldValidate: true });
            setValue("maxUsers", preset.defaultMaxUsers, { shouldValidate: true });
            setValue("gracePeriodDays", preset.defaultGracePeriodDays, { shouldValidate: true });
            
            const featureList = preset.defaultFeatures as readonly string[];
            const featuresMap = {
                ocrDeepSearch: featureList.includes('OCR_DEEP_SEARCH'),
                auditChain: featureList.includes('AUDIT_CHAIN'),
                customDomain: featureList.includes('CUSTOM_DOMAIN'),
                voiceReading: featureList.includes('VOICE_READING'),
                apiAccess: featureList.includes('API_ACCESS'),
            };
            setValue("features", featuresMap, { shouldValidate: true });
        }
    };

    const onSubmit = async (data: LicenseFormValues) => {
        setIsSubmitting(true);
        try {
            // Garante formato ISO correto para a data
            const isoValidUntil = data.validUntil.includes("T")
                ? data.validUntil
                : `${data.validUntil}T23:59:59.999Z`;

            const res = await issueLicenseAction({
                ...data,
                validUntil: isoValidUntil,
                features: data.features ?? {
                    ocrDeepSearch: true,
                    auditChain: true,
                    customDomain: true,
                    voiceReading: true,
                    apiAccess: true,
                },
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
            description="Geração de chave criptográfica e limites contratuais para a instância auto-hospedada."
            maxWidth="xl"
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Controller
                        name="clientId"
                        control={control}
                        render={({ field }) => (
                            <SelectField
                                label="Instituição / Cliente"
                                options={clientOptions}
                                value={field.value}
                                onValueChange={field.onChange}
                                error={errors.clientId?.message}
                                required
                            />
                        )}
                    />

                    <Controller
                        name="plan"
                        control={control}
                        render={({ field }) => (
                            <SelectField
                                label="Plano de Licença"
                                options={planOptions}
                                value={field.value}
                                onValueChange={(val) => {
                                    field.onChange(val);
                                    handlePlanChange(val as LicensePlan);
                                }}
                                error={errors.plan?.message}
                                required
                            />
                        )}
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
                        label="Disco / Storage (GB)"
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
                    <DatePicker
                        label="Vigência Até"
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

                {/* Módulos e Recursos Habilitados com Checkboxes Estilizados */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wider">
                        <HiOutlineSparkles className="size-4 text-amber-400" />
                        <span>Módulos & Recursos Habilitados</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <Controller
                            name="features.ocrDeepSearch"
                            control={control}
                            render={({ field }) => (
                                <Checkbox
                                    label="OCR Profundo & Busca Vetorial"
                                    description="Reconhecimento de texto em manuscritos e PDFs"
                                    checked={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />

                        <Controller
                            name="features.auditChain"
                            control={control}
                            render={({ field }) => (
                                <Checkbox
                                    label="Trilha de Auditoria Criptográfica"
                                    description="Cadeia imutável de logs e integridade"
                                    checked={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />

                        <Controller
                            name="features.customDomain"
                            control={control}
                            render={({ field }) => (
                                <Checkbox
                                    label="Domínio Institucional Próprio"
                                    description="Suporte a subdomínios e DNS dedicados"
                                    checked={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />

                        <Controller
                            name="features.voiceReading"
                            control={control}
                            render={({ field }) => (
                                <Checkbox
                                    label="Leitura por Síntese de Voz"
                                    description="Acessibilidade assistiva para acervo"
                                    checked={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />

                        <Controller
                            name="features.apiAccess"
                            control={control}
                            render={({ field }) => (
                                <Checkbox
                                    label="API RESTful de Integração"
                                    description="Acesso a webhooks e endpoints de ingestão"
                                    checked={field.value}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                    </div>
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
