"use client";

import { Toaster } from "sonner";
import { AccessibilityProvider } from "@/contexts/accessibility-context";
import { NavigationLoadingOverlay } from "@/components/navigation-loading-overlay";

/**
 * Providers
 * Wrapper de contextos client-side para o App Router.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AccessibilityProvider>
      <NavigationLoadingOverlay />
      {children}
      <Toaster position="top-right" richColors closeButton />
    </AccessibilityProvider>
  );
}
