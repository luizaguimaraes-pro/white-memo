"use client";

/**
 * useRouteChangeFocus
 * ─────────────────────────────────────────────────────────────────────────────
 * SPA Routing Accessibility
 *
 * Problem: Next.js App Router performs client-side navigations without
 * refreshing the page. Screen readers don't announce the new "page" and focus
 * stays wherever it was — typically the clicked link, which may no longer be
 * meaningful after the route change.
 *
 * Solution:
 *   1. Detect route changes via usePathname().
 *   2. After the transition, focus the <h1> (tabIndex="-1") or <main> of the
 *      new page so screen readers announce it.
 *   3. A small delay guards against race conditions while Server Component
 *      payloads are still streaming in.
 *
 * Usage: call this hook once inside a Client Component that wraps the layout
 * (e.g. RouteChangeFocusManager placed in layout.tsx).
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const FOCUS_DELAY_MS = 120; // lets streaming RSC payloads settle

export function useRouteChangeFocus() {
  const pathname = usePathname();
  // Skip the initial mount — only fire on actual navigations
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      // Priority: h1[tabindex="-1"] → main[id="main-content"] → main
      const target =
        document.querySelector<HTMLElement>('h1[tabindex="-1"]') ??
        (document.getElementById("main-content") as HTMLElement | null) ??
        document.querySelector<HTMLElement>("main");

      if (target) {
        // Ensure the element is programmatically focusable
        const hadTabIndex = target.hasAttribute("tabindex");
        if (!hadTabIndex) target.setAttribute("tabindex", "-1");

        target.focus({ preventScroll: true });

        // Clean up transient tabindex so normal tab order is unaffected
        if (!hadTabIndex) {
          target.addEventListener(
            "blur",
            () => target.removeAttribute("tabindex"),
            { once: true },
          );
        }
      }
    }, FOCUS_DELAY_MS);

    return () => clearTimeout(timer);
  }, [pathname]);
}
