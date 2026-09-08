"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LuAccessibility as Accessibility } from "react-icons/lu";
import { AccessibilityPreferencesPanel } from "./AccessibilityPreferencesPanel";
import { VoiceReadingController } from "./VoiceReadingController";
import { useAccessibility } from "@/contexts/accessibility-context";

/**
 * AccessibilityWidget
 * Floating trigger button + panel + voice reading controller.
 *
 * Comportamento mobile: quando "Leitura por Voz" é ativada, o painel
 * fecha automaticamente em telas ≤ 768px para liberar a área de leitura.
 */
export function AccessibilityWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { voiceReading } = useAccessibility();

  const open  = useCallback(() => setIsOpen(true),  []);
  const close = useCallback(() => setIsOpen(false), []);

  /** Fecha o painel no mobile quando a leitura por voz é ativada */
  useEffect(() => {
    if (voiceReading && isOpen && window.innerWidth <= 768) {
      const t = setTimeout(() => close(), 0);
      return () => clearTimeout(t);
    }
  }, [voiceReading, isOpen, close]);

  return (
    <>
      {/* Floating trigger */}
      <button
        ref={triggerRef}
        type="button"
        className="a11y-trigger"
        aria-label="Abrir preferências de acessibilidade"
        aria-expanded={isOpen}
        aria-controls="a11y-panel-dialog"
        onClick={open}
      >
        <Accessibility size={20} aria-hidden="true" />
      </button>

      {/* Panel dialog */}
      <AccessibilityPreferencesPanel
        isOpen={isOpen}
        onClose={close}
        triggerRef={triggerRef}
      />

      {/* Voice Reading controller */}
      <VoiceReadingController />
    </>
  );
}
