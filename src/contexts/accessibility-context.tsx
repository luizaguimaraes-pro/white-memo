"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AccessibilityPreferences {
  fontScale: number;
  highContrast: boolean;
  reduceMotion: boolean;
  enhancedFocus: boolean;
  dyslexiaFont: boolean;
  textSpacing: boolean;
  underlineLinks: boolean;
  voiceReading: boolean;
}

export interface AccessibilityContextValue extends AccessibilityPreferences {
  setFontScale: (scale: number) => void;
  setHighContrast: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
  setEnhancedFocus: (value: boolean) => void;
  setDyslexiaFont: (value: boolean) => void;
  setTextSpacing: (value: boolean) => void;
  setUnderlineLinks: (value: boolean) => void;
  setVoiceReading: (value: boolean) => void;
  reset: () => void;
  announcement: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const FONT_SCALE_STEPS = [0.875, 1.0, 1.125, 1.25, 1.375, 1.5] as const;
export const FONT_SCALE_MIN = FONT_SCALE_STEPS[0];
export const FONT_SCALE_MAX = FONT_SCALE_STEPS[FONT_SCALE_STEPS.length - 1];

const COOKIE_NAME = "a11y_prefs";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

const DEFAULT_PREFS: AccessibilityPreferences = {
  fontScale: 1.0,
  highContrast: false,
  reduceMotion: false,
  enhancedFocus: false,
  dyslexiaFont: false,
  textSpacing: false,
  underlineLinks: false,
  voiceReading: false,
};

// ─── Cookie helpers ───────────────────────────────────────────────────────────

function serializePrefs(prefs: AccessibilityPreferences): string {
  return encodeURIComponent(JSON.stringify(prefs));
}

function deserializePrefs(raw: string): AccessibilityPreferences | null {
  try {
    const p = JSON.parse(decodeURIComponent(raw));
    if (typeof p.fontScale === "number" && typeof p.highContrast === "boolean") {
      return { ...DEFAULT_PREFS, ...p } as AccessibilityPreferences;
    }
    return null;
  } catch { return null; }
}

function readCookie(): AccessibilityPreferences | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.split("; ").find((r) => r.startsWith(`${COOKIE_NAME}=`));
  if (!match) return null;
  return deserializePrefs(match.slice(COOKIE_NAME.length + 1));
}

function writeCookie(prefs: AccessibilityPreferences): void {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE_NAME}=${serializePrefs(prefs)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Strict`;
}

// ─── DOM reflection ───────────────────────────────────────────────────────────

function applyToDOM(prefs: AccessibilityPreferences): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.setAttribute("data-high-contrast",   String(prefs.highContrast));
  root.setAttribute("data-reduce-motion",   String(prefs.reduceMotion));
  root.setAttribute("data-enhanced-focus",  String(prefs.enhancedFocus));
  root.setAttribute("data-dyslexia-font",   String(prefs.dyslexiaFont));
  root.setAttribute("data-text-spacing",    String(prefs.textSpacing));
  root.setAttribute("data-underline-links", String(prefs.underlineLinks));
  root.style.setProperty("--a11y-font-scale", String(prefs.fontScale));
  // voiceReading é gerenciado pelo VoiceReadingController via body attribute
}

function detectOSPrefs(): Partial<AccessibilityPreferences> {
  if (typeof window === "undefined") return {};
  return {
    reduceMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    highContrast: window.matchMedia("(prefers-contrast: more)").matches,
  };
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPreferences>(() => {
    // 1. Saved cookie takes priority
    const cookie = readCookie();
    if (cookie) return cookie;
    // 2. DOM attributes (e.g. SSR-injected)
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      return {
        fontScale:      parseFloat(root.style.getPropertyValue("--a11y-font-scale") || "1") || 1,
        highContrast:   root.getAttribute("data-high-contrast")   === "true",
        reduceMotion:   root.getAttribute("data-reduce-motion")   === "true",
        enhancedFocus:  root.getAttribute("data-enhanced-focus")  === "true",
        dyslexiaFont:   root.getAttribute("data-dyslexia-font")   === "true",
        textSpacing:    root.getAttribute("data-text-spacing")    === "true",
        underlineLinks: root.getAttribute("data-underline-links") === "true",
        voiceReading:   false,
      };
    }
    return DEFAULT_PREFS;
  });

  const [announcement, setAnnouncement] = useState("");
  const announceTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const announce = useCallback((msg: string) => {
    setAnnouncement("");
    clearTimeout(announceTimer.current);
    announceTimer.current = setTimeout(() => setAnnouncement(msg), 50);
  }, []);

  useEffect(() => {
    // Apply prefs to DOM on mount
    const cookie = readCookie();
    if (cookie) {
      applyToDOM(cookie);
    } else {
      const merged = { ...DEFAULT_PREFS, ...detectOSPrefs() };
      applyToDOM(merged);
      writeCookie(merged);
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = (e: MediaQueryListEvent) => {
      setPrefs((prev) => {
        if (readCookie()) return prev;
        const next = { ...prev, reduceMotion: e.matches };
        applyToDOM(next); return next;
      });
    };
    mq.addEventListener("change", handler);
    return () => {
      mq.removeEventListener("change", handler);
      clearTimeout(announceTimer.current);
    };
  }, []);

  const updatePrefs = useCallback((next: AccessibilityPreferences) => {
    setPrefs(next); applyToDOM(next); writeCookie(next);
  }, []);

  const setFontScale     = useCallback((v: number)  => { const c = Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, v)); updatePrefs({ ...prefs, fontScale: c }); announce(`Tamanho da fonte: ${Math.round(c * 100)}%`); }, [prefs, updatePrefs, announce]);
  const setHighContrast  = useCallback((v: boolean) => { updatePrefs({ ...prefs, highContrast: v });  announce(v ? "Alto contraste ativado"         : "Alto contraste desativado"); }, [prefs, updatePrefs, announce]);
  const setReduceMotion  = useCallback((v: boolean) => { updatePrefs({ ...prefs, reduceMotion: v });  announce(v ? "Movimento reduzido ativado"      : "Movimento reduzido desativado"); }, [prefs, updatePrefs, announce]);
  const setEnhancedFocus = useCallback((v: boolean) => { updatePrefs({ ...prefs, enhancedFocus: v }); announce(v ? "Destaque ao clicar ativado"       : "Destaque ao clicar desativado"); }, [prefs, updatePrefs, announce]);
  const setDyslexiaFont  = useCallback((v: boolean) => { updatePrefs({ ...prefs, dyslexiaFont: v });  announce(v ? "Fonte para dislexia ativada"      : "Fonte para dislexia desativada"); }, [prefs, updatePrefs, announce]);
  const setTextSpacing   = useCallback((v: boolean) => { updatePrefs({ ...prefs, textSpacing: v });   announce(v ? "Espaçamento de texto ativado"    : "Espaçamento de texto desativado"); }, [prefs, updatePrefs, announce]);
  const setUnderlineLinks= useCallback((v: boolean) => { updatePrefs({ ...prefs, underlineLinks: v }); announce(v ? "Links sublinhados ativados"      : "Links sublinhados desativados"); }, [prefs, updatePrefs, announce]);
  const setVoiceReading  = useCallback((v: boolean) => { updatePrefs({ ...prefs, voiceReading: v });  announce(v ? "Leitura por voz ativada — clique em qualquer texto" : "Leitura por voz desativada"); }, [prefs, updatePrefs, announce]);

  const reset = useCallback(() => {
    const next = { ...DEFAULT_PREFS, ...detectOSPrefs() };
    updatePrefs(next); announce("Preferências restauradas para o padrão");
  }, [updatePrefs, announce]);

  return (
    <AccessibilityContext.Provider value={{
      ...prefs,
      setFontScale, setHighContrast, setReduceMotion, setEnhancedFocus,
      setDyslexiaFont, setTextSpacing, setUnderlineLinks, setVoiceReading,
      reset, announcement,
    }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error("useAccessibility must be used inside <AccessibilityProvider>");
  return ctx;
}
