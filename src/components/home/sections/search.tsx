import { Suspense } from 'react';
import { SearchBar } from '@/components/search-bar';
import { Band } from '@/components/home/band';
import type { SectionComponent } from '@/components/home/types';

/**
 * Busca em destaque.
 *
 * Alinhada à esquerda como o resto da página, salvo pedido explícito de
 * centralização: centralizar só a busca quebra o eixo de leitura e faz o bloco
 * parecer solto. O foco automático só entra quando a busca abre a página —
 * roubar o foco no meio da home atrapalha quem usa teclado.
 */
export const Search: SectionComponent<'search'> = ({ section, ctx }) => (
  <Band section={section} className={`${ctx.first ? 'pt-12' : 'pt-2'} pb-10`}>
    <div className={section.align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl'}>
      <Suspense fallback={null}>
        <SearchBar size="lg" placeholder={section.placeholder} autoFocus={ctx.first} />
      </Suspense>
    </div>
  </Band>
);
