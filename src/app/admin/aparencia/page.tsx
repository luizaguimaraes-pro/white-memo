import { CAN_EDIT, requireRole } from "@/lib/auth";
import { getTenantConfig } from "@/lib/brand/tenant";
import { getTenantVocabulary } from "@/lib/brand/tenant";
import { SKINS } from "@/lib/brand/skins";
import { SmartSelect } from '@/components/ui/smart-select';
import { ColorPicker } from '@/components/ui/color-picker';

import { Toggle } from "./toggle";
import { LogoUploader } from "./logo-uploader";

import { FormWithToast } from "./form-with-toast";

export const metadata = { title: "Aparência" };

export default async function AparenciaPage() {
    await requireRole(CAN_EDIT, "/admin");
    const config = await getTenantConfig();
    const vocabulary = await getTenantVocabulary();

    return (
        <div className="container-memo py-10">
            <div className="mb-8">
                <h1 className="bg-gradient-to-r from-ink to-ink-muted bg-clip-text text-2xl font-extrabold tracking-tight text-transparent sm:text-3xl">
                    Aparência e Configuração
                </h1>
                <p className="mt-2 text-sm text-ink-muted">
                    Personalize a identidade visual, navegação e funcionalidades da plataforma.
                </p>
            </div>

            <FormWithToast>
                {/* ── Instituição ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Instituição
                    </legend>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <FormField
                            label="Nome do Centro de Memória"
                            name="institution.name"
                            defaultValue={config.institution.name}
                            required
                        />
                        <FormField
                            label="Nome curto"
                            name="institution.shortName"
                            defaultValue={config.institution.shortName}
                        />
                        <FormField
                            label="Organização mantenedora"
                            name="institution.organization"
                            defaultValue={config.institution.organization}
                        />
                        <FormField
                            label="Razão social"
                            name="institution.legalName"
                            defaultValue={config.institution.legalName}
                        />
                        <FormField
                            label="Assinatura (tagline)"
                            name="institution.tagline"
                            defaultValue={config.institution.tagline}
                            className="sm:col-span-2"
                        />
                        <FormField
                            label="Descrição"
                            name="institution.description"
                            defaultValue={config.institution.description}
                            textarea
                            className="sm:col-span-2"
                        />
                        <FormField
                            label="URL do site"
                            name="institution.url"
                            defaultValue={config.institution.url}
                            type="url"
                        />
                        <SelectField
                            label="Locale (Idioma/Região)"
                            name="institution.locale"
                            defaultValue={config.institution.locale || 'pt-BR'}
                            options={[
                                { value: 'pt-BR', label: 'Português (Brasil)' },
                                { value: 'en-US', label: 'Inglês (Estados Unidos)' },
                                { value: 'es-ES', label: 'Espanhol (Espanha)' },
                            ]}
                        />
                    </div>
                </fieldset>

                {/* ── Marca e Cores ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Marca e Cores
                    </legend>
                    <div className="mt-4 grid gap-6 sm:grid-cols-3">
                        <div className="sm:col-span-3 pb-4 border-b border-line-subtle">
                            <label className="mb-1.5 block text-sm font-bold text-ink">
                                Kit de Logos e Identidade Visual
                            </label>
                            <p className="text-xs text-ink-muted mb-4">
                                Gerencie as variações oficiais da marca previstas no Manual de Identidade Visual. O sistema aplicará a versão ideal automaticamente em cada contexto.
                            </p>
                            <LogoUploader
                                logos={config.brand.logo}
                                currentLogoUrl={config.brand.logo?.header?.src || config.brand.logo?.mark?.src}
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-ink-2">
                                Cor primária
                            </label>
                            <ColorPicker
                                name="brand.primary"
                                defaultValue={config.brand.primary}
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-ink-2">
                                Cor secundária (opcional)
                            </label>
                            <ColorPicker
                                name="brand.secondary"
                                defaultValue={config.brand.secondary || "#6366F1"}
                            />
                        </div>
                        <SelectField
                            label="Matiz dos neutros"
                            name="brand.neutralTint"
                            defaultValue={config.brand.neutralTint || "cool"}
                            options={[
                                { value: "pure", label: "Puro (cinza)" },
                                { value: "warm", label: "Quente" },
                                { value: "cool", label: "Frio" },
                                { value: "brand", label: "Marca" },
                            ]}
                        />
                        <SelectField
                            label="Estilo do cabeçalho"
                            name="brand.headerStyle"
                            defaultValue={config.brand.headerStyle || "band"}
                            options={[
                                { value: "band", label: "Faixa Institucional (cor da marca no topo)" },
                                { value: "clean", label: "Claro Contemporâneo (fundo claro com fio de marca)" },
                            ]}
                        />
                    </div>
                </fieldset>

                {/* ── Estilo Visual ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Estilo Visual
                    </legend>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <SelectField
                            label="Skin"
                            name="skin"
                            defaultValue={config.skin}
                            options={Object.entries(SKINS).map(([id, s]) => ({
                                value: id,
                                label: `${s.label} — ${s.audience.slice(0, 50)}…`,
                            }))}
                        />
                        <SelectField
                            label="Aparência"
                            name="appearance"
                            defaultValue={config.appearance || "light"}
                            options={[
                                { value: "light", label: "Claro" },
                                { value: "dark", label: "Escuro" },
                                { value: "system", label: "Automático (sistema)" },
                            ]}
                        />
                        <SelectField
                            label="Raio dos cantos"
                            name="form.radius"
                            defaultValue={config.form.radius}
                            options={[
                                { value: "sharp", label: "Reto" },
                                { value: "soft", label: "Suave" },
                                { value: "round", label: "Arredondado" },
                            ]}
                        />
                        <SelectField
                            label="Elevação"
                            name="form.elevation"
                            defaultValue={config.form.elevation}
                            options={[
                                { value: "flat", label: "Plano" },
                                { value: "layered", label: "Camadas (sombras)" },
                            ]}
                        />
                        <SelectField
                            label="Animações"
                            name="motion"
                            defaultValue={config.motion}
                            options={[
                                { value: "none", label: "Nenhuma" },
                                { value: "subtle", label: "Sutil" },
                                { value: "expressive", label: "Expressiva" },
                            ]}
                        />
                        <FormField
                            label="URL da folha de fontes"
                            name="typography.stylesheet"
                            defaultValue={config.typography.stylesheet || ""}
                            placeholder="https://fonts.googleapis.com/css2?family=..."
                        />
                    </div>
                </fieldset>

                {/* ── Vocabulário ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Vocabulário
                    </legend>
                    <p className="mt-2 text-sm text-ink-muted">
                        Como a instituição chama as próprias coisas. Deixe em branco para usar os
                        padrões.
                    </p>
                    <div className="mt-4 space-y-4">
                        {(["group", "collection", "item", "person", "archive"] as const).map(
                            (key) => (
                                <div key={key} className="grid grid-cols-4 gap-3">
                                    <span className="self-center text-xs font-semibold text-ink-muted uppercase">
                                        {key === "group"
                                            ? "Grupo"
                                            : key === "collection"
                                              ? "Coleção"
                                              : key === "item"
                                                ? "Item"
                                                : key === "person"
                                                  ? "Pessoa"
                                                  : "Acervo"}
                                    </span>
                                    <input
                                        name={`vocabulary.${key}.one`}
                                        defaultValue={vocabulary[key]?.one || ""}
                                        placeholder="Singular"
                                        className="rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm"
                                    />
                                    <input
                                        name={`vocabulary.${key}.many`}
                                        defaultValue={vocabulary[key]?.many || ""}
                                        placeholder="Plural"
                                        className="rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm"
                                    />
                                    <SmartSelect
                                        name={`vocabulary.${key}.gender`}
                                        defaultValue={vocabulary[key]?.gender || "m"}
                                        options={[
                                            { value: "m", label: "Masculino" },
                                            { value: "f", label: "Feminino" }
                                        ]}
                                    />
                                </div>
                            ),
                        )}
                    </div>
                </fieldset>

                {/* ── Navegação ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Menu de Navegação
                    </legend>
                    <div className="mt-4 space-y-3">
                        {config.navigation.map((item, i) => (
                            <div key={i} className="flex gap-3">
                                <input
                                    name="nav.label"
                                    defaultValue={item.label}
                                    placeholder="Rótulo"
                                    className="w-1/3 rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm"
                                />
                                <input
                                    name="nav.href"
                                    defaultValue={item.href}
                                    placeholder="/g/slug ou /busca?tipo=VIDEO"
                                    className="flex-1 rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm font-mono"
                                />
                            </div>
                        ))}
                        {/* Slots extras para adicionar novos itens */}
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div
                                key={`extra-${i}`}
                                className="flex gap-3 opacity-50 focus-within:opacity-100 transition-opacity"
                            >
                                <input
                                    name="nav.label"
                                    defaultValue=""
                                    placeholder="Novo rótulo"
                                    className="w-1/3 rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm"
                                />
                                <input
                                    name="nav.href"
                                    defaultValue=""
                                    placeholder="/g/slug"
                                    className="flex-1 rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm font-mono"
                                />
                            </div>
                        ))}
                    </div>
                </fieldset>

                {/* ── IA ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Assistente de IA
                    </legend>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <Toggle
                                key={`ai-${config.ai.enabled}`}
                                name="ai.enabled"
                                label="Habilitar assistente de IA"
                                defaultChecked={config.ai.enabled}
                            />
                        </div>
                        <FormField
                            label="Nome do assistente"
                            name="ai.assistantName"
                            defaultValue={config.ai.assistantName}
                        />
                        <FormField
                            label="Saudação"
                            name="ai.greeting"
                            defaultValue={config.ai.greeting}
                        />
                        <FormField
                            label="Escopo"
                            name="ai.scope"
                            defaultValue={config.ai.scope}
                            textarea
                            className="sm:col-span-2"
                        />
                        <FormField
                            label="Tom"
                            name="ai.tone"
                            defaultValue={config.ai.tone}
                            textarea
                            className="sm:col-span-2"
                        />
                    </div>
                </fieldset>

                {/* ── Contato ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Contato
                    </legend>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <FormField
                            label="E-mail"
                            name="contact.email"
                            defaultValue={config.contact.email || ""}
                            type="email"
                        />
                        <FormField
                            label="Telefone"
                            name="contact.phone"
                            defaultValue={config.contact.phone || ""}
                        />
                        <FormField
                            label="Endereço"
                            name="contact.address"
                            defaultValue={config.contact.address || ""}
                            className="sm:col-span-2"
                        />
                    </div>
                </fieldset>

                {/* ── Features ── */}
                <fieldset className="rounded-card border border-line-subtle bg-raised p-6">
                    <legend className="px-2 text-sm font-bold tracking-wide text-ink-muted uppercase">
                        Funcionalidades
                    </legend>
                    <div className="mt-4 flex flex-wrap gap-6">
                        <Toggle
                            key={`pubReg-${config.features.publicRegistration}`}
                            name="features.publicRegistration"
                            label="Cadastro público"
                            defaultChecked={config.features.publicRegistration}
                        />
                        <Toggle
                            key={`dl-${config.features.downloads}`}
                            name="features.downloads"
                            label="Downloads"
                            defaultChecked={config.features.downloads}
                        />
                        <Toggle
                            key={`sem-${config.features.semanticSearch}`}
                            name="features.semanticSearch"
                            label="Busca semântica"
                            defaultChecked={config.features.semanticSearch}
                        />
                        <Toggle
                            key={`pwr-${config.features.poweredBy}`}
                            name="features.poweredBy"
                            label='Assinatura "Desenvolvido com"'
                            defaultChecked={config.features.poweredBy}
                        />
                    </div>
                </fieldset>
            </FormWithToast>
        </div>
    );
}

/* ── Componentes auxiliares do formulário ── */

function FormField({
    label,
    name,
    defaultValue,
    required,
    type = "text",
    textarea,
    placeholder,
    className = "",
}: {
    label: string;
    name: string;
    defaultValue?: string;
    required?: boolean;
    type?: string;
    textarea?: boolean;
    placeholder?: string;
    className?: string;
}) {
    const inputClass =
        "w-full rounded-sm border border-line-subtle bg-surface px-3 py-2 text-sm transition-colors focus:border-action focus:ring-1 focus:ring-action/20";
    return (
        <div className={className}>
            <label className="mb-1.5 block text-sm font-medium text-ink-2">{label}</label>
            {textarea ? (
                <textarea
                    name={name}
                    defaultValue={defaultValue}
                    rows={3}
                    placeholder={placeholder}
                    className={`${inputClass} resize-y`}
                />
            ) : (
                <input
                    type={type}
                    name={name}
                    defaultValue={defaultValue}
                    required={required}
                    placeholder={placeholder}
                    className={inputClass}
                />
            )}
        </div>
    );
}

function SelectField({
    label,
    name,
    defaultValue,
    options,
}: {
    label: string;
    name: string;
    defaultValue?: string;
    options: { value: string; label: string }[];
}) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-2">{label}</label>
            <SmartSelect
                name={name}
                defaultValue={defaultValue}
                options={options}
            />
        </div>
    );
}
