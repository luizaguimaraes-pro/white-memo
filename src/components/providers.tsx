"use client";

import { Toaster } from "sonner";
import { AccessibilityProvider } from "@/contexts/accessibility-context";

/**
 * Providers
 * Wrapper de contextos client-side para o App Router.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AccessibilityProvider>
      {children}
      <Toaster position="top-right" richColors closeButton />
    </AccessibilityProvider>
  );
}
