"use client";

import { useRouteChangeFocus } from "@/hooks/useRouteChangeFocus";

/**
 * RouteChangeFocusManager
 * Thin client component that activates the route-change focus hook.
 * Renders nothing — purely a behaviour mount point.
 * Place it once inside layout.tsx inside <Providers>.
 */
export function RouteChangeFocusManager() {
  useRouteChangeFocus();
  return null;
}
