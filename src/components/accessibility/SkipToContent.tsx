"use client";

/**
 * SkipToContent
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders an invisible anchor that becomes visible on keyboard focus.
 * Clicking / pressing Enter moves focus directly to <main id="main-content">,
 * allowing keyboard-only and screen reader users to bypass repeated nav.
 *
 * Usage: place as the very first child of <body> in layout.tsx.
 * The <main> landmark must carry  id="main-content"  and  tabIndex={-1}.
 */
export function SkipToContent() {
  return (
    <a href="#main-content" className="a11y-skip-link">
      Pular para o conteúdo principal
    </a>
  );
}
