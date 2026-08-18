import type { HomeSection } from "@/lib/brand/contract";
import type { HomeRepository } from "@/lib/home/repository";
import { SECTIONS } from "@/components/home/registry";
import type { SectionContext } from "@/components/home/types";

/**
 * Despachante da home: percorre a lista declarada na configuração e entrega
 * cada entrada ao renderizador registrado para o seu tipo.
 *
 * Não conhece nenhuma seção em particular — é o que permite acrescentar,
 * remover ou substituir tipos sem tocar aqui.
 */
export function HomeSections({
    sections,
    repo,
}: {
    sections: HomeSection[];
    repo: HomeRepository;
}) {
    return (
        <div className="flex flex-col">
            {sections.map((section, index) => (
                <SectionSlot
                    key={`${section.type}-${index}`}
                    section={section}
                    ctx={{ first: index === 0, repo }}
                />
            ))}
        </div>
    );
}

function SectionSlot({ section, ctx }: { section: HomeSection; ctx: SectionContext }) {
    /*
     * O TypeScript não correlaciona a chave lida do registro com o membro da
     * união já estreitado em `section` — os dois vêm do mesmo `section.type`,
     * mas ele trata a busca no registro como independente. A asserção fica
     * confinada a esta linha; todo componente registrado continua verificado
     * no seu próprio arquivo, contra o tipo exato da sua seção.
     */
    const Renderer = SECTIONS[section.type] as
        | ((props: { section: HomeSection; ctx: SectionContext }) => React.ReactNode)
        | undefined;

    // Tipo declarado no contrato mas ainda sem renderizador: ignorar em silêncio
    // é melhor do que derrubar a home inteira por causa de uma seção.
    if (!Renderer) return null;

    return <Renderer section={section} ctx={ctx} />;
}
