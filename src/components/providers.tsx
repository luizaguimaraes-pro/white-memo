"use client";

import { AccessibilityProvider } from "@/contexts/accessibility-context";

/**
 * Providers
 * Wrapper de contextos client-side para o App Router.
 * Adicionar novos providers (SessionProvider, ThemeProvider, etc.) aqui.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return <AccessibilityProvider>{children}</AccessibilityProvider>;
}
