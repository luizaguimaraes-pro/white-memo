import type { PageSection } from "@/lib/brand/contract";
import type { HomeRepository } from "@/lib/home/repository";
import { SECTIONS } from "@/components/home/registry";
import type { SectionContext } from "@/components/home/types";

import { sanitizeLocalMediaUrl } from "@/lib/media/framing";

/**
 * Sanitiza recursivamente URLs de imagens em seções da home para garantir caminhos relativos (/api/media/...)
 */
function sanitizeSectionUrls<T>(obj: T): T {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
        return obj.map(sanitizeSectionUrls) as unknown as T;
    }
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (
            typeof value === 'string' &&
            (key === 'src' || key === 'coverUrl' || key === 'image' || key === 'url' || key === 'thumbnailUrl')
        ) {
            result[key] = sanitizeLocalMediaUrl(value);
        } else if (typeof value === 'object' && value !== null) {
            result[key] = sanitizeSectionUrls(value);
        } else {
            result[key] = value;
        }
    }
    return result as T;
}

/**
 * Despachante de seções de página/home: percorre a lista declarada na configuração
 * e entrega cada entrada ao renderizador registrado para o seu tipo.
 *
 * Não conhece nenhuma seção em particular — é o que permite acrescentar,
 * remover ou substituir tipos sem tocar aqui.
 */
export function HomeSections({
    sections,
    repo,
    isDraft = false,
    videoHrefs,
}: {
    sections: PageSection[];
    repo: HomeRepository;
    isDraft?: boolean;
    videoHrefs?: Record<string, string>;
}) {
    const cleanSections = sanitizeSectionUrls(sections).filter(s => s.type !== 'footer');

    return (
        <div className="flex flex-col">
            {cleanSections.map((section, index) => (
                <SectionSlot
                    key={`${section.type}-${index}`}
                    section={section}
                    ctx={{ first: index === 0, repo, isDraft, videoHrefs }}
                />
            ))}
        </div>
    );
}

export const PageSections = HomeSections;

function SectionSlot({ section, ctx }: { section: PageSection; ctx: SectionContext }) {
    /*
     * O TypeScript não correlaciona a chave lida do registro com o membro da
     * união já estreitado em `section` — os dois vêm do mesmo `section.type`,
     * mas ele trata a busca no registro como independente. A asserção fica
     * confinada a esta linha; todo componente registrado continua verificado
     * no seu próprio arquivo, contra o tipo exato da sua seção.
     */
    const Renderer = SECTIONS[section.type] as
        | ((props: { section: PageSection; ctx: SectionContext }) => React.ReactNode)
        | undefined;

    // Tipo declarado no contrato mas ainda sem renderizador: ignorar em silêncio
    // é melhor do que derrubar a home inteira por causa de uma seção.
    if (!Renderer) return null;

    return <Renderer section={section} ctx={ctx} />;
}

