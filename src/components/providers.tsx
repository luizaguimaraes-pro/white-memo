"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "sonner";
import { AccessibilityProvider } from "@/contexts/accessibility-context";

/**
 * Providers
 * Wrapper de contextos client-side para o App Router.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AccessibilityProvider>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </AccessibilityProvider>
    </SessionProvider>
  );
}
