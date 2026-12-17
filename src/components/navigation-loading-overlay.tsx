'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const SAFETY_TIMEOUT_MS = 12000;

export interface LoadingStatusCardProps {
  readonly title?: string;
  readonly subtitle?: string;
  readonly badge?: string;
}

/**
 * Cartão refinado de status de carregamento usado tanto no popup flutuante
 * quanto nas páginas `loading.tsx` (público e admin).
 */
export function LoadingStatusCard({
  title = 'Carregando...',
  subtitle = 'Abrindo conteúdo selecionado',
  badge = 'Aguarde um instante',
}: LoadingStatusCardProps): React.JSX.Element {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-gray-200/90 bg-white px-7 py-6 text-center shadow-[0_20px_50px_-12px_rgba(15,23,42,0.16),0_0_0_1px_rgba(15,23,42,0.04)] sm:px-9 sm:py-7">
      {/* Filete superior institucional em degradê */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#E5171E] via-[#ff4d54] to-[#E5171E]"
      />

      {/* Brilho difuso de fundo suave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 left-1/2 h-28 w-44 -translate-x-1/2 rounded-full bg-[#E5171E]/8 blur-2xl"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Ícone orbital animado com duplo anel e núcleo pulsante */}
        <div className="relative mb-4 flex size-14 items-center justify-center">
          {/* Halo pulsante externo */}
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-ping rounded-full bg-[#E5171E]/15 duration-1000"
          />
          {/* Trilha circular suave */}
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-full border-[2.5px] border-red-100"
          />
          {/* Arco giratório principal */}
          <span
            aria-hidden="true"
            className="absolute inset-1 animate-spin rounded-full border-[2.5px] border-transparent border-t-[#E5171E] border-r-[#E5171E]/60"
          />
          {/* Núcleo com ponto luminoso */}
          <span
            aria-hidden="true"
            className="relative flex size-7 items-center justify-center rounded-full bg-red-50 shadow-inner"
          >
            <span className="size-2.5 animate-pulse rounded-full bg-[#E5171E] shadow-[0_0_8px_rgba(229,23,30,0.6)]" />
          </span>
        </div>

        {/* Badge superior discreto */}
        {badge && (
          <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-red-100 bg-red-50 px-3 py-0.5 text-[10px] font-bold tracking-widest text-[#E5171E] uppercase">
            {badge}
          </span>
        )}

        {/* Título principal */}
        <p className="font-display text-base font-extrabold tracking-tight text-gray-900 sm:text-lg">
          {title}
        </p>

        {/* Subtítulo dinâmico / contextual */}
        {subtitle && (
          <p className="mt-1 max-w-[240px] truncate text-xs font-medium text-gray-500">
            {subtitle}
          </p>
        )}

        {/* Barra de progresso interna contínua */}
        <div
          aria-hidden="true"
          className="mt-4 h-1.5 w-32 overflow-hidden rounded-full bg-gray-100"
        >
          <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-[#E5171E]/70 via-[#E5171E] to-[#ff4d54]" />
        </div>
      </div>
    </div>
  );
}

export interface RouteLoadingFallbackProps extends LoadingStatusCardProps {
  readonly testId: string;
  readonly containerClassName?: string;
}

/**
 * Fallback de `loading.tsx` das rotas (público, páginas customizadas e admin).
 *
 * Mantém a área mínima no `<main>` e exibe o cartão em overlay `fixed inset-0`
 * centralizado na viewport (além de resetar o scroll para o topo ao montar),
 * evitando que o card apareça cortado atrás do header ou empurrado para o footer
 * quando o clique veio de uma página longa rolada para baixo.
 */
export function RouteLoadingFallback({
  testId,
  containerClassName = 'container-memo min-h-[75vh]',
  title,
  subtitle,
  badge,
}: RouteLoadingFallbackProps): React.JSX.Element {
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid={testId}
      className={containerClassName}
    >
      <div className="pointer-events-none fixed inset-0 z-[99990] flex items-center justify-center bg-white/45 p-4 backdrop-blur-[2px]">
        <div className="fixed top-0 right-0 left-0 z-[99991] h-1 overflow-hidden bg-[#E5171E]/20">
          <div className="h-full w-2/3 animate-pulse rounded-r-full bg-gradient-to-r from-[#E5171E] via-[#ff4d54] to-[#E5171E] shadow-[0_0_14px_#E5171E]" />
        </div>
        <LoadingStatusCard title={title} subtitle={subtitle} badge={badge} />
      </div>
    </div>
  );
}

/**
 * Avalia se um clique em um elemento `<a>` deve acionar o estado global de carregamento
 * para transição de página (evitando falsos positivos em links externos, downloads,
 * âncoras na mesma página, modais de vídeo ou abertura em nova aba).
 */
export function shouldTriggerNavigationLoading(
  event: MouseEvent,
  anchor: HTMLAnchorElement,
  currentHref: string,
): boolean {
  if (event.defaultPrevented) return false;
  if (event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;

  if (anchor.hasAttribute('download')) return false;
  if (anchor.getAttribute('data-no-loading') === 'true') return false;

  const targetAttr = anchor.getAttribute('target');
  if (targetAttr && targetAttr !== '_self') return false;

  const rawHref = anchor.getAttribute('href')?.trim();
  if (
    !rawHref ||
    rawHref === '#' ||
    rawHref.startsWith('javascript:') ||
    rawHref.startsWith('mailto:') ||
    rawHref.startsWith('tel:')
  ) {
    return false;
  }

  try {
    const currentUrl = new URL(currentHref);
    const nextUrl = new URL(rawHref, currentUrl.origin);

    // Ignora links para domínios externos
    if (nextUrl.origin !== currentUrl.origin) return false;

    // Ignora cliques para a mesma página + mesmos query params (mesmo que mude apenas o #hash)
    if (nextUrl.pathname === currentUrl.pathname && nextUrl.search === currentUrl.search) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

function extractTargetLabel(anchor: HTMLAnchorElement, cardOrAnchor: HTMLElement): string {
  const heading = cardOrAnchor.querySelector('h1, h2, h3, h4')?.textContent?.trim();
  if (heading && heading.length <= 65) return heading;

  const aria = anchor.getAttribute('aria-label')?.trim() || anchor.getAttribute('title')?.trim();
  if (aria && aria.length <= 65) return aria;

  const text = anchor.textContent?.trim();
  if (text && text.length > 1 && text.length <= 65) return text;

  return 'Abrindo conteúdo selecionado';
}

function NavigationLoadingTracker({
  onComplete,
}: {
  readonly onComplete: () => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams?.toString() ?? '';

  useEffect(() => {
    onComplete();
  }, [pathname, searchKey, onComplete]);

  return null;
}

/**
 * Indicador Visual Global de Carregamento (Público e Admin).
 *
 * Exibe imediatamente ao clicar em qualquer card ou link de página:
 * 1. Barra de progresso animada no topo da janela;
 * 2. Popup flutuante central refinado com o nome do card clicado;
 * 3. Destaque visual no elemento clicado.
 */
export function NavigationLoadingOverlay(): React.JSX.Element {
  const [isLoading, setIsLoading] = useState(false);
  const [targetLabel, setTargetLabel] = useState('Abrindo conteúdo selecionado');
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushStateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeElementRef = useRef<HTMLElement | null>(null);

  const stopLoading = useCallback(() => {
    if (pushStateTimerRef.current) {
      clearTimeout(pushStateTimerRef.current);
      pushStateTimerRef.current = null;
    }
    setIsLoading(false);
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (activeElementRef.current) {
      activeElementRef.current.removeAttribute('data-navigating');
      activeElementRef.current = null;
    }
  }, []);

  const startLoading = useCallback(
    (clickedEl?: HTMLElement | null, label?: string) => {
      if (activeElementRef.current && activeElementRef.current !== clickedEl) {
        activeElementRef.current.removeAttribute('data-navigating');
      }
      if (clickedEl) {
        clickedEl.setAttribute('data-navigating', 'true');
        activeElementRef.current = clickedEl;
      }
      setTargetLabel(label || 'Abrindo conteúdo selecionado');
      setIsLoading(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => {
        stopLoading();
      }, SAFETY_TIMEOUT_MS);
    },
    [stopLoading],
  );

  useEffect(() => {
    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || typeof target.closest !== 'function') return;

      const anchor = target.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;

      // Cliques na HomeVideoCard que abrem modal instantâneo na mesma página (exceto "Ver ficha") não devem abrir o popup de rota
      if (
        anchor.closest('[data-video-modal-card="true"]') &&
        !anchor.hasAttribute('data-video-ficha-link')
      ) {
        return;
      }

      if (shouldTriggerNavigationLoading(event, anchor, window.location.href)) {
        const cardOrAnchor =
          (anchor.closest('article, [role="listitem"], tr') as HTMLElement | null) ?? anchor;
        const label = extractTargetLabel(anchor, cardOrAnchor);
        startLoading(cardOrAnchor, label);
      }
    };

    const handlePopState = () => {
      stopLoading();
    };

    // Intercepta navegações programáticas via router.push / history.pushState.
    // O App Router do Next.js 16 invoca history.pushState dentro de useInsertionEffect,
    // portanto o disparo de estado precisa ocorrer de forma assíncrona fora dessa fase.
    const originalPushState = window.history.pushState.bind(window.history);
    window.history.pushState = function (data, unused, url) {
      if (url && typeof url === 'string') {
        try {
          const currentUrl = new URL(window.location.href);
          const nextUrl = new URL(url, currentUrl.origin);
          if (
            nextUrl.origin === currentUrl.origin &&
            (nextUrl.pathname !== currentUrl.pathname || nextUrl.search !== currentUrl.search)
          ) {
            if (pushStateTimerRef.current) {
              clearTimeout(pushStateTimerRef.current);
            }
            pushStateTimerRef.current = setTimeout(() => {
              pushStateTimerRef.current = null;
              startLoading();
            }, 0);
          }
        } catch {
          // ignore
        }
      }
      return originalPushState(data, unused, url);
    };

    // Usa fase de bubble para respeitar event.preventDefault() de modais (ex.: HomeVideoCard, HomeLogoLink)
    document.addEventListener('click', handleDocumentClick, false);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.history.pushState = originalPushState;
      document.removeEventListener('click', handleDocumentClick, false);
      window.removeEventListener('popstate', handlePopState);
      if (pushStateTimerRef.current) {
        clearTimeout(pushStateTimerRef.current);
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [startLoading, stopLoading]);

  return (
    <>
      <Suspense fallback={null}>
        <NavigationLoadingTracker onComplete={stopLoading} />
      </Suspense>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          data-testid="navigation-loading-overlay"
          className="pointer-events-none fixed inset-0 z-[99990] flex items-center justify-center bg-white/45 p-4 backdrop-blur-[2px] animate-in fade-in duration-150"
        >
          {/* Barra superior de progresso luminosa */}
          <div className="fixed top-0 right-0 left-0 z-[99991] h-1 overflow-hidden bg-[#E5171E]/20">
            <div className="h-full w-2/3 animate-pulse rounded-r-full bg-gradient-to-r from-[#E5171E] via-[#ff4d54] to-[#E5171E] shadow-[0_0_14px_#E5171E]" />
          </div>

          {/* Card central elegante */}
          <div className="animate-in zoom-in-95 fade-in duration-200">
            <LoadingStatusCard
              title="Carregando..."
              subtitle={targetLabel}
              badge="Centro de Memória"
            />
          </div>
        </div>
      )}
    </>
  );
}
