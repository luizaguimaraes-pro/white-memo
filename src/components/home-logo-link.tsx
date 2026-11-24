'use client';

import type { ReactNode, MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export interface HomeLogoLinkProps {
  readonly className?: string;
  readonly ariaLabel?: string;
  readonly children: ReactNode;
}

/**
 * Link de logotipo que sempre encaminha para o início da página inicial ('/').
 * Quando o visitante já está em '/', rola a página de volta ao topo (y = 0)
 * e limpa qualquer âncora (#hash) ou query de modal da URL.
 */
export function HomeLogoLink({ className, ariaLabel, children }: HomeLogoLinkProps) {
  const pathname = usePathname();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.currentTarget) {
      e.currentTarget.blur();
    }

    if (pathname === '/' && typeof window !== 'undefined') {
      const hasHash = Boolean(window.location.hash);
      const isScrolled = window.scrollY > 0;

      if (hasHash || isScrolled) {
        e.preventDefault();
        if (hasHash) {
          window.history.replaceState(null, '', '/');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <Link href="/" aria-label={ariaLabel} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
}
