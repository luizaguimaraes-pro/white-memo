import { CAN_EDIT, requireRole } from "@/lib/auth";
import { getTenantConfig } from "@/lib/brand/tenant";
import { getTenantVocabulary } from "@/lib/brand/tenant";
import { AparenciaForm } from "./aparencia-form";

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

      <AparenciaForm initialConfig={config} vocabulary={vocabulary} />
    </div>
  );
}
