'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearDraft,
  markDraftPending,
  readDraft,
  revertDraftPending,
  writeDraft,
  type Draft,
  type DraftMediaItem,
} from '@/lib/admin/draft-store';

/** Tempo parado antes de gravar. Curto o bastante para não perder digitação. */
const DEBOUNCE_MS = 800;

export interface RestoredDraft {
  values: Record<string, string[]>;
  files: Record<string, File>;
  mediaLists?: Record<string, DraftMediaItem[]>;
}

export interface FormDraft {
  /** Rascunho encontrado na abertura, à espera de restaurar ou descartar. */
  offered: { savedAt: number } | null;
  /** Valores restaurados, para o formulário usar como estado inicial. */
  restored: RestoredDraft | null;
  /** Muda a cada restauração — sirva de `key` para remontar os campos. */
  version: number;
  restore: () => void;
  discard: () => void;
}

/**
 * Liga um formulário ao rascunho automático.
 *
 * Não controla campo nenhum: lê o formulário pelo DOM (`FormData`) e devolve
 * valores para o componente montar como `defaultValue`. Campo controlado por
 * estado seria a alternativa, e obrigaria a reescrever todos os formulários
 * da curadoria para caber neste recurso.
 *
 * Restaurar não escreve nos campos por fora do React — devolve `restored` e
 * incrementa `version`, e o formulário remonta os campos com os valores do
 * rascunho. É o que faz `CoverField`, `FileDrop` e `PersonPicker`, que guardam estado
 * próprio, voltarem certos: eles remontam junto.
 */
export function useFormDraft({
  key,
  formRef,
  fileFields = [],
  actionState,
  enabled = true,
}: {
  key: string;
  formRef: React.RefObject<HTMLFormElement | null>;
  /** Campos de arquivo a guardar. Fora daqui, arquivo não vai para o banco. */
  fileFields?: string[];
  /** Estado da server action. Um erro devolve o rascunho à validade. */
  actionState: { error?: string };
  enabled?: boolean;
}): FormDraft {
  const [offered, setOffered] = useState<{ savedAt: number } | null>(null);
  const [restored, setRestored] = useState<RestoredDraft | null>(null);
  const [version, setVersion] = useState(0);

  const found = useRef<Draft | null>(null);
  const baseline = useRef<string | null>(null);

  // Os efeitos precisam de `fileFields` como dependência, e um array literal
  // vindo do componente é novo a cada render — o que remontaria os ouvintes
  // sem parar. A string derivada é estável enquanto o conteúdo for o mesmo.
  const fileFieldKey = fileFields.join(',');

  /* Abertura: guarda o estado inicial do formulário e procura rascunho. */
  useEffect(() => {
    if (!enabled) return;
    const form = formRef.current;
    if (form) baseline.current = JSON.stringify(snapshot(form, splitFields(fileFieldKey)).values);

    let live = true;
    void readDraft(key).then((draft) => {
      if (!live || !draft) return;
      found.current = draft;
      setOffered({ savedAt: draft.savedAt });
    });
    return () => {
      live = false;
    };
  }, [key, enabled, formRef, fileFieldKey]);

  /* Digitação e arquivos: grava imediatamente para arquivos e após debounce para texto. */
  useEffect(() => {
    if (!enabled) return;
    const form = formRef.current;
    if (!form) return;

    let timer: ReturnType<typeof setTimeout>;

    function saveNow() {
      if (!form) return;
      const current = snapshot(form, splitFields(fileFieldKey));
      const serialized = JSON.stringify(current.values);

      // Igual ao que já está salvo no banco e sem arquivo escolhido: não é
      // rascunho, é o registro. Guardar faria a próxima abertura oferecer
      // restaurar algo idêntico ao que já está na tela.
      const hasMedia = Object.keys(current.mediaLists || {}).length > 0;
      if (serialized === baseline.current && Object.keys(current.files).length === 0 && !hasMedia) {
        void clearDraft(key);
        return;
      }

      void writeDraft({ key, ...current });
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(saveNow, DEBOUNCE_MS);
    }

    function onChange(e: Event) {
      const target = e.target as HTMLElement | null;
      if (target instanceof HTMLInputElement && target.type === 'file') {
        clearTimeout(timer);
        saveNow();
      } else {
        schedule();
      }
    }

    function onSubmit() {
      clearTimeout(timer);
      void markDraftPending(key);
    }

    function onBeforeUnload() {
      clearTimeout(timer);
      saveNow();
    }

    form.addEventListener('input', schedule);
    form.addEventListener('change', onChange);
    form.addEventListener('submit', onSubmit);
    window.addEventListener('beforeunload', onBeforeUnload);

    return () => {
      clearTimeout(timer);
      form.removeEventListener('input', schedule);
      form.removeEventListener('change', onChange);
      form.removeEventListener('submit', onSubmit);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [key, enabled, formRef, fileFieldKey]);

  /* A action recusou e o curador continua na tela: o rascunho vale de novo. */
  useEffect(() => {
    if (actionState.error) void revertDraftPending(key);
  }, [actionState, key]);

  const restore = useCallback(() => {
    const draft = found.current;
    if (!draft) return;
    setRestored({ values: draft.values, files: draft.files, mediaLists: draft.mediaLists });
    setVersion((current) => current + 1);
    setOffered(null);
    // O estado do formulário passa a ser o do rascunho: comparar com o valor
    // que veio do banco deixaria de fazer sentido.
    baseline.current = null;
  }, []);

  const discard = useCallback(() => {
    found.current = null;
    setOffered(null);
    void clearDraft(key);
  }, [key]);

  return { offered, restored, version, restore, discard };
}

function splitFields(key: string): string[] {
  return key ? key.split(',') : [];
}

function snapshot(form: HTMLFormElement, fileFields: string[]) {
  const values: Record<string, string[]> = {};
  const files: Record<string, File> = {};
  const mediaLists: Record<string, import('@/lib/admin/draft-store').DraftMediaItem[]> = {};

  const formData = new FormData(form);

  for (const [name, value] of formData.entries()) {
    if (value instanceof File) {
      // Arquivos individuais (ex: capa)
      if (value.size > 0 && fileFields.includes(name)) files[name] = value;
      continue;
    }
    (values[name] ??= []).push(value);
  }

  // Múltiplos arquivos com suas respectivas legendas (ex: FileDrop)
  for (const fieldName of fileFields) {
    const input = form.querySelector(`input[type="file"][name="${fieldName}"]`) as HTMLInputElement | null;
    if (input && input.files && input.files.length > 0) {
      const captionName = fieldName === 'albumFiles' ? 'albumLegendasNovas' : 'captions';
      const captionValues = values[captionName] ?? [];
      const items = Array.from(input.files).map((file, idx) => ({
        file,
        caption: captionValues[idx] ?? '',
      }));
      mediaLists[fieldName] = items;
    }
  }

  return { values, files, mediaLists };
}

/** Lê um campo do rascunho restaurado, com o valor do banco como reserva. */
export function draftValue(
  restored: RestoredDraft | null,
  name: string,
  fallback: string | null | undefined,
): string {
  const value = restored?.values[name]?.[0];
  return value ?? fallback ?? '';
}

/** Idem, para campo que aceita vários valores (caixas de seleção). */
export function draftValues(
  restored: RestoredDraft | null,
  name: string,
  fallback: string[],
): string[] {
  return restored?.values[name] ?? fallback;
}

/** Idem, para caixa de marcação: ausente no rascunho significa desmarcada. */
export function draftChecked(
  restored: RestoredDraft | null,
  name: string,
  fallback: boolean | undefined,
): boolean {
  if (!restored) return fallback ?? false;
  return restored.values[name] !== undefined;
}

/** Obtém a lista de arquivos com legendas restauradas do rascunho. */
export function draftMediaList(
  restored: RestoredDraft | null,
  name: string,
): import('@/lib/admin/draft-store').DraftMediaItem[] | undefined {
  return restored?.mediaLists?.[name];
}
