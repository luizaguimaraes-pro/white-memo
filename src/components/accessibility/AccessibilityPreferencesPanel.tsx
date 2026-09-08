"use client";

import React, { useCallback, useEffect, useId, useRef } from "react";
import {
  LuAccessibility as Accessibility,
  LuX as X,
  LuSunMedium as SunMedium,
  LuMinus as Minus,
  LuPlus as Plus,
  LuZap as Zap,
  LuFocus as Focus,
  LuRotateCcw as RotateCcw,
  LuType as Type,
  LuBookOpen as BookOpen,
  LuLink as Link,
  LuGlasses as Glasses,
  LuAlignLeft as AlignLeft,
  LuVolume2 as Volume2,
} from "react-icons/lu";
import {
  useAccessibility, FONT_SCALE_STEPS, FONT_SCALE_MIN, FONT_SCALE_MAX,
} from "@/contexts/accessibility-context";

interface AccessibilityPreferencesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const FOCUSABLE = [
  "a[href]", "button:not([disabled])", "input:not([disabled])",
  "select:not([disabled])", "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

function getFocusable(el: HTMLElement) {
  return Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
}

// ── Toggle Row ────────────────────────────────────────────────────────────────
interface ToggleRowProps {
  id: string; label: string; description: string;
  icon: React.ReactNode; pressed: boolean;
  onToggle: (v: boolean) => void;
}
function ToggleRow({ id, label, description, icon, pressed, onToggle }: ToggleRowProps) {
  return (
    <div className="a11y-toggle-row">
      <div className="a11y-toggle-info">
        <span className="a11y-toggle-icon" aria-hidden="true">{icon}</span>
        <div className="a11y-toggle-text">
          <span id={id} className="a11y-toggle-label">{label}</span>
          <span className="a11y-toggle-desc">{description}</span>
        </div>
      </div>
      <button
        type="button" role="switch"
        aria-checked={pressed} aria-labelledby={id}
        className={`a11y-toggle-switch${pressed ? " active" : ""}`}
        onClick={() => onToggle(!pressed)}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            onToggle(!pressed);
          }
        }}
      >
        <span className="a11y-toggle-track" aria-hidden="true" />
        <span className="a11y-toggle-thumb" aria-hidden="true" />
      </button>
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────────────────────
export function AccessibilityPreferencesPanel({
  isOpen, onClose, triggerRef,
}: AccessibilityPreferencesPanelProps) {
  const {
    fontScale, highContrast, reduceMotion, enhancedFocus,
    dyslexiaFont, textSpacing, underlineLinks, voiceReading,
    setFontScale, setHighContrast, setReduceMotion, setEnhancedFocus,
    setDyslexiaFont, setTextSpacing, setUnderlineLinks, setVoiceReading,
    reset, announcement,
  } = useAccessibility();

  const panelRef = useRef<HTMLDivElement>(null);
  const titleId  = useId();
  const liveId   = useId();

  // Click outside — no backdrop
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        panelRef.current && !panelRef.current.contains(t) &&
        triggerRef.current && !triggerRef.current.contains(t)
      ) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen, onClose, triggerRef]);

  // Focus trap + Esc
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!panelRef.current) return;
    if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
    if (e.key === "Tab") {
      const els = getFocusable(panelRef.current);
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(() => getFocusable(panelRef.current!)[0]?.focus());
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  useEffect(() => {
    if (!isOpen) {
      const t = setTimeout(() => triggerRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [isOpen, triggerRef]);

  if (!isOpen) return null;

  const stepIdx = FONT_SCALE_STEPS.indexOf(
    FONT_SCALE_STEPS.reduce((p, c) =>
      Math.abs(c - fontScale) < Math.abs(p - fontScale) ? c : p,
    ),
  );
  const fontPercent = Math.round(fontScale * 100);

  return (
    <>
      <div
        ref={panelRef}
        role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="a11y-panel" tabIndex={-1}
      >
        {/* Accent bar */}
        <div className="a11y-panel-accent" aria-hidden="true" />

        {/* Header */}
        <div className="a11y-panel-header">
          <div className="a11y-panel-title">
            <Accessibility className="a11y-panel-title-icon" aria-hidden="true" />
            <h2 id={titleId}>Acessibilidade</h2>
          </div>
          <button
            type="button" className="a11y-panel-close"
            aria-label="Fechar painel de acessibilidade"
            onClick={onClose}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="a11y-panel-body">

          {/* ── Tipografia ─────────────────────────────────────────────── */}
          <section aria-labelledby="a11y-font-lbl">
            <div className="a11y-section-header">
              <Type size={13} className="a11y-section-icon" aria-hidden="true" />
              <p id="a11y-font-lbl" className="a11y-section-label">Tamanho do Texto</p>
            </div>
            <div className="a11y-font-card">
              <button
                type="button" className="a11y-font-btn"
                aria-label={`Diminuir texto. Atual: ${fontPercent}%`}
                disabled={fontScale <= FONT_SCALE_MIN}
                onClick={() => { const n = FONT_SCALE_STEPS[stepIdx - 1]; if (n) setFontScale(n); }}
              >
                <Minus size={15} aria-hidden="true" />
              </button>
              <div className="a11y-font-display" aria-live="polite" aria-atomic="true">
                <span className="a11y-font-percent">{fontPercent}%</span>
                <span className="a11y-font-label">tamanho atual</span>
                <div className="a11y-font-steps">
                  {FONT_SCALE_STEPS.map((s) => (
                    <button
                      key={s} type="button"
                      className={`a11y-font-dot${fontScale === s ? " active" : ""}`}
                      aria-label={`${Math.round(s * 100)}%`}
                      onClick={() => setFontScale(s)}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button" className="a11y-font-btn"
                aria-label={`Aumentar texto. Atual: ${fontPercent}%`}
                disabled={fontScale >= FONT_SCALE_MAX}
                onClick={() => { const n = FONT_SCALE_STEPS[stepIdx + 1]; if (n) setFontScale(n); }}
              >
                <Plus size={15} aria-hidden="true" />
              </button>
            </div>
          </section>

          <div className="a11y-divider" />

          {/* ── Visual ─────────────────────────────────────────────────── */}
          <section aria-labelledby="a11y-visual-lbl">
            <div className="a11y-section-header">
              <SunMedium size={13} className="a11y-section-icon" aria-hidden="true" />
              <p id="a11y-visual-lbl" className="a11y-section-label">Visual</p>
            </div>
            <div className="a11y-toggles-group">
              <ToggleRow
                id="a11y-hc" label="Alto Contraste"
                description="Deixa as cores mais fortes para facilitar a leitura"
                icon={<SunMedium size={16} />} pressed={highContrast} onToggle={setHighContrast}
              />
              <ToggleRow
                id="a11y-rm" label="Reduzir Movimento"
                description="Para animações e efeitos em movimento na tela"
                icon={<Zap size={16} />} pressed={reduceMotion} onToggle={setReduceMotion}
              />
              <ToggleRow
                id="a11y-ef" label="Destaque ao Clicar"
                description="Mostra uma borda visível no item selecionado"
                icon={<Focus size={16} />} pressed={enhancedFocus} onToggle={setEnhancedFocus}
              />
            </div>
          </section>

          <div className="a11y-divider" />

          {/* ── Leitura ─────────────────────────────────────────────────── */}
          <section aria-labelledby="a11y-reading-lbl">
            <div className="a11y-section-header">
              <BookOpen size={13} className="a11y-section-icon" aria-hidden="true" />
              <p id="a11y-reading-lbl" className="a11y-section-label">Leitura</p>
            </div>
            <div className="a11y-toggles-group">
              <ToggleRow
                id="a11y-df" label="Fonte para Dislexia"
                description="Troca para fontes do sistema de alta legibilidade (Arial, Verdana)"
                icon={<Glasses size={16} />} pressed={dyslexiaFont} onToggle={setDyslexiaFont}
              />
              <ToggleRow
                id="a11y-ts" label="Mais Espaço entre Textos"
                description="Aumenta o espaço entre linhas e letras"
                icon={<AlignLeft size={16} />} pressed={textSpacing} onToggle={setTextSpacing}
              />
              <ToggleRow
                id="a11y-ul" label="Sublinhar Links"
                description="Coloca um sublinhado em todos os links da página"
                icon={<Link size={16} />} pressed={underlineLinks} onToggle={setUnderlineLinks}
              />
              <ToggleRow
                id="a11y-vr" label="Leitura por Voz"
                description="Clique em qualquer texto para ouvir em voz alta (Google TTS)"
                icon={<Volume2 size={16} />} pressed={voiceReading} onToggle={setVoiceReading}
              />
            </div>
          </section>

          {/* Reset */}
          <button type="button" className="a11y-reset-btn" onClick={reset}>
            <RotateCcw
              size={12}
              style={{ display: "inline", marginRight: "0.375rem", verticalAlign: "middle" }}
              aria-hidden="true"
            />
            Restaurar padrões
          </button>
        </div>
      </div>

      {/* SR live region */}
      <div
        id={liveId}
        className="a11y-sr-live"
        aria-live="polite" aria-atomic="true" role="status"
      >
        {announcement}
      </div>
    </>
  );
}
