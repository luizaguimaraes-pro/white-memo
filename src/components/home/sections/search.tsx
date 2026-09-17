import { Suspense } from "react";
import { SearchBar } from "@/components/search-bar";
import { Band } from "@/components/home/band";
import type { SectionComponent } from "@/components/home/types";

/**
 * Busca em destaque no acervo.
 */
export const Search: SectionComponent<"search"> = ({ section, ctx }) => {
    const isCenter = section.align !== "left";

    return (
        <Band section={section} className={`${ctx.first ? "pt-8" : "pt-2"} pb-12`}>
            <div className={isCenter ? "mx-auto max-w-2xl lg:max-w-3xl" : "max-w-3xl"}>
                <div className=" backdrop-blur-md transition-all hover:border-focus">
                    <Suspense fallback={null}>
                        <SearchBar
                            size="lg"
                            placeholder={
                                section.placeholder ?? "Pesquise por títulos, datas, locais…"
                            }
                            autoFocus={ctx.first}
                        />
                    </Suspense>
                </div>
            </div>
        </Band>
    );
};
