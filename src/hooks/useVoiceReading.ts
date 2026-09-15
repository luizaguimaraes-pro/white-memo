/**
 * useVoiceReading
 * ───────────────
 * Motor de Text-to-Speech utilizando a API TTS do Google Translate.
 * Gerencia fila de áudio, chunking de texto e extração do elemento clicado.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { logger } from "@/lib/logger";

// ─── Constants ────────────────────────────────────────────────────────────────

/**
 * Limite seguro de caracteres por requisição.
 * 150 chars (abaixo dos 200 do Google) evita truncamentos por rate limiting.
 * O Google TTS corta o áudio quando recebe chunks longos em sequência rápida.
 */
const GT_CHUNK_MAX = 150;

/** Delay entre chunks consecutivos (ms) — previne rate limiting do Google TTS */
const INTER_CHUNK_DELAY_MS = 150;

/** Idioma padrão para síntese */
const TTS_LANG = "pt-BR";

/**
 * URL do proxy server-side. O browser faz requisição para nosso próprio
 * domínio (/api/tts), evitando o bloqueio de CORS/Referer do Google Translate.
 */
const TTS_PROXY_BASE = `/api/tts?lang=${TTS_LANG}&text=`;

// ─── Tags que contêm texto legível ───────────────────────────────────────────

const READABLE_TAGS = new Set([
  "p", "h1", "h2", "h3", "h4", "h5", "h6",
  "li", "td", "th", "blockquote", "figcaption",
  "span", "a", "strong", "em", "b", "i", "label",
  "article", "section",
]);

/** Tags de elementos interativos — nunca ler diretamente */
const SKIP_TAGS = new Set([
  "script", "style", "svg", "path", "circle", "rect", "polygon",
  "input", "select", "textarea", "nav", "header",
  "noscript", "meta", "link",
]);

// ─── Text helpers ─────────────────────────────────────────────────────────────

function findReadableContainer(node: HTMLElement | null): string | null {
  if (!node || node === document.body) return null;
  const tag = node.tagName?.toLowerCase();
  if (!tag || SKIP_TAGS.has(tag)) return "";

  const raw = (node.innerText || "").trim().replace(/\s+/g, " ");
  if (raw && raw.length >= 3) {
    if (READABLE_TAGS.has(tag) && raw.length <= 3000) return raw;
    if ((tag === "div" || tag === "section") && raw.length <= 600) return raw;
  }

  return findReadableContainer(node.parentElement);
}

/**
 * Extrai o texto mais relevante a partir do elemento clicado.
 * Estratégia: prioriza seleção ativa → elemento semântico → caminha o DOM acima.
 */
export function extractReadableText(el: HTMLElement): string {
  // 1. Seleção de texto ativa tem prioridade absoluta
  const sel = window.getSelection?.()?.toString().trim();
  if (sel && sel.length > 2) return sel;

  // 2. Não lemos elementos interativos (button, input, etc.)
  if (el.closest("button, [role='button'], input, select, textarea")) return "";

  // 3. Caminha pelo DOM para cima até encontrar container de texto adequado
  const containerText = findReadableContainer(el);
  if (containerText !== null) return containerText;

  // Fallback: até 400 caracteres do elemento original
  return (el.innerText || "").trim().substring(0, 400);
}

/**
 * Divide texto longo em chunks ≤ maxLen, quebrando preferencialmente
 * em pontos, exclamações, interrogações, vírgulas ou espaços.
 */
export function chunkText(text: string, maxLen = GT_CHUNK_MAX): string[] {
  if (!text || text.length === 0) return [];
  if (text.length <= maxLen) return [text];

  const sentences = text.split(/(?<=[.!?])\s+/u);

  const { chunks, current } = sentences.reduce(
    (acc, sentence) => {
      const candidate = acc.current ? `${acc.current} ${sentence}` : sentence;
      if (candidate.length <= maxLen) {
        return { chunks: acc.chunks, current: candidate };
      }

      const flushed = acc.current ? [...acc.chunks, acc.current.trim()] : acc.chunks;

      if (sentence.length <= maxLen) {
        return { chunks: flushed, current: sentence };
      }

      const subParts = sentence.split(/(?<=[,;])\s*/u);
      return subParts.reduce(
        (subAcc, part) => {
          const subCandidate = subAcc.current ? `${subAcc.current} ${part}` : part;
          if (subCandidate.length <= maxLen) {
            return { chunks: subAcc.chunks, current: subCandidate };
          }

          const subFlushed = subAcc.current ? [...subAcc.chunks, subAcc.current.trim()] : subAcc.chunks;
          if (part.length <= maxLen) {
            return { chunks: subFlushed, current: part };
          }

          // Divide palavras longas
          const words = part.split(' ');
          return words.reduce(
            (wordAcc, word) => {
              const wordCandidate = wordAcc.current ? `${wordAcc.current} ${word}` : word;
              if (wordCandidate.length <= maxLen) {
                return { chunks: wordAcc.chunks, current: wordCandidate };
              }
              const wordFlushed = wordAcc.current ? [...wordAcc.chunks, wordAcc.current.trim()] : wordAcc.chunks;
              return { chunks: wordFlushed, current: word.substring(0, maxLen) };
            },
            { chunks: subFlushed, current: '' }
          );
        },
        { chunks: flushed, current: '' }
      );
    },
    { chunks: [] as string[], current: '' }
  );

  const finalChunks = current.trim() ? [...chunks, current.trim()] : chunks;
  return finalChunks.filter(Boolean);
}

// ─── Constante de velocidade padrão ──────────────────────────────────────────

/**
 * Velocidade padrão: 1.5x.
 * O Google Translate TTS tem ritmo um pouco lento (1.0 = fala formal).
 * 1.5x fica natural e dinâmico sem perder clareza.
 */
export const DEFAULT_PLAYBACK_RATE = 1.5;

// ─── Audio Queue ──────────────────────────────────────────────────────────────

class AudioQueue {
  private queue: string[] = [];
  private current: HTMLAudioElement | null = null;
  private active = false;
  private paused = false;

  /**
   * Generation counter — invalida callbacks de áudios anteriores.
   * Garante que onended/onerror de um áudio interrompido não vaze para a nova fila.
   */
  private generation = 0;

  /** Taxa de reprodução. Aplicada a cada elemento Audio criado. */
  playbackRate: number = DEFAULT_PLAYBACK_RATE;

  onProgress?: (chunk: string, remaining: number) => void;
  onEnd?: () => void;
  onPauseChange?: (paused: boolean) => void;

  play(chunks: string[]) {
    this.stop();
    this.generation++;
    const gen = this.generation;
    this.paused = false;
    this.queue = [...chunks];
    this.active = true;
    this.next(gen);
  }

  pause() {
    if (!this.active || this.paused) return;
    this.paused = true;
    this.current?.pause();
    this.onPauseChange?.(true);
  }

  resume() {
    if (!this.active || !this.paused) return;
    this.paused = false;
    this.onPauseChange?.(false);

    if (this.current) {
      // Áudio atual pausado — retoma de onde parou
      this.current.play().catch(() => {/* autoplay policy: ignora */});
    } else {
      // Não há áudio atual (terminou enquanto pausado) — avança na fila
      this.next(this.generation);
    }
  }

  private next(gen: number) {
    if (gen !== this.generation) return;   // callback stale
    if (this.paused) return;               // pausado — aguarda resume()

    if (!this.active || this.queue.length === 0) {
      this.active = false;
      this.paused = false;
      this.onEnd?.();
      return;
    }

    const chunk = this.queue.shift()!;
    this.onProgress?.(chunk, this.queue.length);

    const url = TTS_PROXY_BASE + encodeURIComponent(chunk);
    const audio = new Audio(url);
    audio.playbackRate = this.playbackRate;
    this.current = audio;

    audio.onended = () => {
      if (gen !== this.generation) return;
      this.current = null;
      // Delay entre chunks — previne rate limiting do Google TTS
      setTimeout(() => this.next(gen), INTER_CHUNK_DELAY_MS);
    };

    audio.onerror = () => {
      if (gen !== this.generation) return;
      logger.warn({ chunk: chunk.substring(0, 30) }, "[VoiceReading] Erro no chunk, avançando");
      this.current = null;
      setTimeout(() => this.next(gen), INTER_CHUNK_DELAY_MS + 100);
    };

    audio.play().catch(() => {
      if (gen !== this.generation) return;
      this.current = null;
      setTimeout(() => this.next(gen), INTER_CHUNK_DELAY_MS + 100);
    });
  }

  stop() {
    this.active = false;
    this.paused = false;
    this.generation++;
    if (this.current) {
      try {
        this.current.pause();
        this.current.src = "";
        this.current.load();
      } catch {/* cleanup silencioso */}
      this.current = null;
    }
    this.queue = [];
  }

  /** Atualiza a velocidade e aplica imediatamente ao áudio em curso */
  setPlaybackRate(rate: number) {
    this.playbackRate = rate;
    if (this.current) {
      try { this.current.playbackRate = rate; } catch {/* codec não suporta */}
    }
  }

  get isPlaying() { return this.active && !this.paused; }
  get isPausedState() { return this.paused; }
}

// ─── Hook público ─────────────────────────────────────────────────────────────

export interface VoiceReadingState {
  /** true enquanto o áudio está reproduzindo (exclui pausado) */
  isReading: boolean;
  /** true se a leitura está pausada */
  isPaused: boolean;
  /** Chunk de texto atual sendo narrado */
  currentChunk: string;
  /** Chunks restantes na fila */
  remaining: number;
  /** Taxa de reprodução atual (0.5–2.0) */
  playbackRate: number;
  /** Inicia a leitura do texto (com debounce de 250ms) */
  speak: (text: string) => void;
  /** Para a leitura completamente */
  stop: () => void;
  /** Pausa a leitura mantendo o ponto atual */
  pause: () => void;
  /** Retoma de onde parou */
  resume: () => void;
  /** Ajusta a velocidade de reprodução (0.5–2.0) */
  setPlaybackRate: (rate: number) => void;
}

export function useVoiceReading(): VoiceReadingState {
  const [isReading, setIsReading]       = useState(false);
  const [isPaused, setIsPaused]         = useState(false);
  const [currentChunk, setCurrentChunk] = useState("");
  const [remaining, setRemaining]       = useState(0);
  const [playbackRate, setRateState]    = useState(DEFAULT_PLAYBACK_RATE);
  const queueRef    = useRef<AudioQueue>(new AudioQueue());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Configura callbacks uma vez
  useEffect(() => {
    const q = queueRef.current;
    q.playbackRate = DEFAULT_PLAYBACK_RATE;

    q.onProgress = (chunk, rem) => {
      setCurrentChunk(chunk);
      setRemaining(rem);
      setIsReading(true);
      setIsPaused(false);
    };

    q.onEnd = () => {
      setIsReading(false);
      setIsPaused(false);
      setCurrentChunk("");
      setRemaining(0);
    };

    q.onPauseChange = (paused) => {
      setIsPaused(paused);
      if (!paused) setIsReading(true);
    };

    return () => {
      q.stop();
      clearTimeout(debounceRef.current);
    };
  }, []);

  const speak = useCallback((text: string) => {
    const cleaned = text.trim().replace(/\s+/g, " ");
    if (!cleaned) return;

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const chunks = chunkText(cleaned);
      if (chunks.length === 0) return;

      setIsReading(true);
      setCurrentChunk(chunks[0]);
      setRemaining(chunks.length - 1);

      queueRef.current.play(chunks);
    }, 250);
  }, []);

  const stop = useCallback(() => {
    clearTimeout(debounceRef.current);
    queueRef.current.stop();
    setIsReading(false);
    setIsPaused(false);
    setCurrentChunk("");
    setRemaining(0);
  }, []);

  const pause = useCallback(() => {
    queueRef.current.pause();
  }, []);

  const resume = useCallback(() => {
    queueRef.current.resume();
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    const clamped = Math.min(2.0, Math.max(0.5, rate));
    setRateState(clamped);
    queueRef.current.setPlaybackRate(clamped);
  }, []);

  return {
    isReading, isPaused, currentChunk, remaining, playbackRate,
    speak, stop, pause, resume, setPlaybackRate,
  };
}
