"use client";

import { useEffect, useRef, useCallback } from "react";
import {
  LuSquare as Square,
  LuPlay as Play,
  LuPause as Pause,
  LuVolume2 as Volume2,
  LuX as X,
} from "react-icons/lu";
import { useAccessibility } from "@/contexts/accessibility-context";
import {
  useVoiceReading,
  extractReadableText,
} from "@/hooks/useVoiceReading";

// ─── Cursor SVG para modo leitura ─────────────────────────────────────────────

const CURSOR_SVG = `
  <svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>
    <circle cx='16' cy='16' r='14' fill='%23E5171E' opacity='0.9'/>
    <path d='M10 16h12M16 10v12' stroke='white' stroke-width='2.5' stroke-linecap='round'/>
    <circle cx='16' cy='16' r='4' fill='white'/>
  </svg>
`
  .trim()
  .replace(/\n\s*/g, " ");

const CURSOR_URL = `url("data:image/svg+xml,${CURSOR_SVG}") 16 16, crosshair`;

// ─── Passos de velocidade disponíveis ────────────────────────────────────────

const SPEED_STEPS = [0.75, 1.0, 1.25, 1.5, 1.75, 2.0] as const;
const SPEED_LABELS: Record<number, string> = {
  0.75: "0.75×",
  1.0: "1×",
  1.25: "1.25×",
  1.5: "1.5×",
  1.75: "1.75×",
  2.0: "2×",
};

// ─── Barra de status ──────────────────────────────────────────────────────────

interface StatusBarProps {
  voiceReading: boolean;
  isReading: boolean;
  isPaused: boolean;
  currentChunk: string;
  remaining: number;
  playbackRate: number;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onSpeedChange: (rate: number) => void;
  onDisable: () => void;
}

function VoiceStatusBar({
  voiceReading,
  isReading,
  isPaused,
  currentChunk,
  remaining,
  playbackRate,
  onPause,
  onResume,
  onStop,
  onSpeedChange,
  onDisable,
}: StatusBarProps) {
  if (!voiceReading && !isReading && !isPaused) return null;

  const isActive = isReading || isPaused;
  const totalEst = remaining + 1;
  const progress =
    isActive && totalEst > 1
      ? Math.round(((totalEst - remaining) / totalEst) * 100)
      : isActive
        ? 100
        : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="voice-status-bar"
      aria-label={
        isActive
          ? `Lendo em voz alta: ${currentChunk}`
          : "Leitura por voz ativa"
      }
    >
      {/* Barra de progresso */}
      <div className="voice-status-progress" aria-hidden="true">
        <div
          className="voice-status-progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="voice-status-content">
        {/* Ícone */}
        <div className="voice-status-icon" aria-hidden="true">
          {isPaused ? (
            <Pause size={16} />
          ) : isReading ? (
            <span className="voice-status-waves">
              <span />
              <span />
              <span />
              <span />
            </span>
          ) : (
            <Volume2 size={16} />
          )}
        </div>

        {/* Texto informativo */}
        <div className="voice-status-info">
          <span className="voice-status-label">
            {isPaused
              ? "Pausado"
              : isReading
                ? "Lendo em voz alta"
                : "Clique em qualquer texto para ler"}
          </span>
          {isActive && (
            <span className="voice-status-text" aria-hidden="true">
              {currentChunk || "Carregando áudio..."}
            </span>
          )}
        </div>

        {/* ── Controle de velocidade ────────────────────────────────────── */}
        <div className="voice-speed-control" aria-label="Velocidade de fala">
          <span className="voice-speed-label" aria-hidden="true">
            Velocidade
          </span>
          <div
            className="voice-speed-steps"
            role="group"
            aria-label="Selecione a velocidade"
          >
            {SPEED_STEPS.map((step) => (
              <button
                key={step}
                type="button"
                className={`voice-speed-btn${playbackRate === step ? " active" : ""}`}
                onClick={() => onSpeedChange(step)}
                aria-pressed={playbackRate === step}
                aria-label={`Velocidade ${SPEED_LABELS[step]}`}
              >
                {SPEED_LABELS[step]}
              </button>
            ))}
          </div>
        </div>

        {/* ── Pause / Resume ────────────────────────────────────────────── */}
        {isActive && (
          <button
            type="button"
            className="voice-status-pause"
            onClick={isPaused ? onResume : onPause}
            aria-label={isPaused ? "Retomar leitura" : "Pausar leitura"}
          >
            {isPaused ? (
              <>
                <Play size={12} aria-hidden="true" /> Retomar
              </>
            ) : (
              <>
                <Pause size={12} aria-hidden="true" /> Pausar
              </>
            )}
          </button>
        )}

        {/* ── Parar ─────────────────────────────────────────────────────── */}
        {isActive && (
          <button
            type="button"
            className="voice-status-stop"
            onClick={onStop}
            aria-label="Parar leitura"
          >
            <Square size={12} aria-hidden="true" />
            Parar
          </button>
        )}

        {/* ── Desativar leitura por voz ─────────────────────────────────── */}
        <button
          type="button"
          className="voice-status-disable"
          onClick={onDisable}
          aria-label="Desativar leitura por voz"
          title="Desativar leitura por voz"
        >
          <X size={13} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export function VoiceReadingController() {
  const { voiceReading, setVoiceReading } = useAccessibility();
  const {
    isReading,
    isPaused,
    currentChunk,
    remaining,
    playbackRate,
    speak,
    stop,
    pause,
    resume,
    setPlaybackRate,
  } = useVoiceReading();
  const styleRef = useRef<HTMLStyleElement | null>(null);

  // ── Estilos dinâmicos e atributo body ────────────────────────────────────
  useEffect(() => {
    if (voiceReading) {
      if (!styleRef.current) {
        const style = document.createElement("style");
        style.id = "voice-reading-dynamic-styles";
        style.textContent = `
          /* ── Cursor global de leitura ────────────────────────────────── */
          body[data-voice-reading="true"],
          body[data-voice-reading="true"] * {
            cursor: ${CURSOR_URL} !important;
          }

          /* ── Hover outline em elementos legíveis ─────────────────────── */
          body[data-voice-reading="true"] *:hover {
            outline: 2px dashed #E5171E !important;
            outline-offset: 2px !important;
            border-radius: 2px !important;
          }

          /* ── Flash de feedback ao clicar ─────────────────────────────── */
          @keyframes vr-click-flash {
            0%   { outline: 2px solid rgba(229,23,30,0.8); background-color: rgba(229,23,30,0.12); }
            100% { outline: 2px solid transparent;         background-color: transparent; }
          }
          .vr-click-flash {
            animation: vr-click-flash 0.4s ease-out forwards !important;
          }

          /* Barra de status: sem outline, sem cursor de leitura */
          body[data-voice-reading="true"] .voice-status-bar,
          body[data-voice-reading="true"] .voice-status-bar *,
          body[data-voice-reading="true"] .voice-status-bar *:hover,
          body[data-voice-reading="true"] .voice-status-bar *:active,
          body[data-voice-reading="true"] .voice-status-bar *:focus {
            cursor: default !important;
            outline: none !important;
          }
          body[data-voice-reading="true"] .voice-status-bar button,
          body[data-voice-reading="true"] .voice-status-bar button:hover,
          body[data-voice-reading="true"] .voice-status-bar button:active,
          body[data-voice-reading="true"] .voice-status-bar [role="button"] {
            cursor: pointer !important;
          }

          /* Botão trigger de acessibilidade */
          body[data-voice-reading="true"] .a11y-trigger,
          body[data-voice-reading="true"] .a11y-trigger:hover,
          body[data-voice-reading="true"] .a11y-trigger:active,
          body[data-voice-reading="true"] .a11y-trigger:focus {
            cursor: pointer !important;
            outline: none !important;
          }

          /* Painel de acessibilidade: cursor e outline completamente normais */
          body[data-voice-reading="true"] .a11y-panel,
          body[data-voice-reading="true"] .a11y-panel *,
          body[data-voice-reading="true"] .a11y-panel *:hover,
          body[data-voice-reading="true"] .a11y-panel *:active,
          body[data-voice-reading="true"] .a11y-panel *:focus {
            cursor: default !important;
            outline: none !important;
          }
          body[data-voice-reading="true"] .a11y-panel button,
          body[data-voice-reading="true"] .a11y-panel button:hover,
          body[data-voice-reading="true"] .a11y-panel button:active,
          body[data-voice-reading="true"] .a11y-panel [role="switch"],
          body[data-voice-reading="true"] .a11y-panel [role="button"],
          body[data-voice-reading="true"] .a11y-panel [tabindex="0"] {
            cursor: pointer !important;
          }

          /* Elementos que nunca devem ter outline */
          body[data-voice-reading="true"] body:hover,
          body[data-voice-reading="true"] html:hover,
          body[data-voice-reading="true"] button:hover,
          body[data-voice-reading="true"] input:hover,
          body[data-voice-reading="true"] select:hover,
          body[data-voice-reading="true"] textarea:hover,
          body[data-voice-reading="true"] img:hover,
          body[data-voice-reading="true"] svg:hover,
          body[data-voice-reading="true"] video:hover {
            outline: none !important;
          }
        `;
        document.head.appendChild(style);
        styleRef.current = style;
      }
      document.body.setAttribute("data-voice-reading", "true");
    } else {
      document.body.removeAttribute("data-voice-reading");
      if (styleRef.current) {
        styleRef.current.remove();
        styleRef.current = null;
      }
      stop();
    }
  }, [voiceReading, stop]);

  useEffect(() => {
    return () => {
      stop();
      document.body.removeAttribute("data-voice-reading");
      styleRef.current?.remove();
    };
  }, [stop]);

  // ── Click handler ─────────────────────────────────────────────────────────
  const handleClick = useCallback(
    (e: MouseEvent) => {
      if (!voiceReading) return;
      const target = e.target as HTMLElement;

      if (
        target.closest(".a11y-panel") ||
        target.closest(".a11y-trigger") ||
        target.closest(".voice-status-bar")
      )
        return;

      const text = extractReadableText(target);
      const isOwnUI =
        target.closest(".voice-status-bar") ||
        target.closest(".a11y-panel") ||
        target.closest(".a11y-trigger");
      if (text && text.length > 1 && !isOwnUI) {
        target.classList.add("vr-click-flash");
        setTimeout(() => target.classList.remove("vr-click-flash"), 450);
        speak(text);
      }
    },
    [voiceReading, speak],
  );

  useEffect(() => {
    if (!voiceReading) return;
    document.addEventListener("click", handleClick, { capture: true });
    return () =>
      document.removeEventListener("click", handleClick, { capture: true });
  }, [voiceReading, handleClick]);

  if (!voiceReading && !isReading && !isPaused) return null;

  return (
    <VoiceStatusBar
      voiceReading={voiceReading}
      isReading={isReading}
      isPaused={isPaused}
      currentChunk={currentChunk}
      remaining={remaining}
      playbackRate={playbackRate}
      onPause={pause}
      onResume={resume}
      onStop={stop}
      onSpeedChange={setPlaybackRate}
      onDisable={() => { stop(); setVoiceReading(false); }}
    />
  );
}
