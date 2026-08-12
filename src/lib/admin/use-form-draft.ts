'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearDraft,
  markDraftPending,
  readDraft,
  revertDraftPending,
  writeDraft,
  type Draft,
} from '@/lib/admin/draft-store';

/** Tempo parado antes de gravar. Curto o bastante para não perder digitação. */
const DEBOUNCE_MS = 800;

export interface RestoredDraft {
  values: Record<string, string[]>;
  files: Record<string, File>;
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
 * rascunho. É o que faz `CoverField` e `PersonPicker`, que guardam estado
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

  /* Digitação: grava depois da pausa, e só quando há mudança de verdade. */
  useEffect(() => {
    if (!enabled) return;
    const form = formRef.current;
    if (!form) return;

    let timer: ReturnType<typeof setTimeout>;

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const current = snapshot(form!, splitFields(fileFieldKey));
        const serialized = JSON.stringify(current.values);

        // Igual ao que já está salvo no banco e sem arquivo escolhido: não é
        // rascunho, é o registro. Guardar faria a próxima abertura oferecer
        // restaurar algo idêntico ao que já está na tela.
        if (serialized === baseline.current && Object.keys(current.files).length === 0) {
          void clearDraft(key);
          return;
        }

        void writeDraft({ key, ...current });
      }, DEBOUNCE_MS);
    }

    function onSubmit() {
      clearTimeout(timer);
      void markDraftPending(key);
    }

    form.addEventListener('input', schedule);
    form.addEventListener('change', schedule);
    form.addEventListener('submit', onSubmit);
    return () => {
      clearTimeout(timer);
      form.removeEventListener('input', schedule);
      form.removeEventListener('change', schedule);
      form.removeEventListener('submit', onSubmit);
    };
  }, [key, enabled, formRef, fileFieldKey]);

  /* A action recusou e o curador continua na tela: o rascunho vale de novo. */
  useEffect(() => {
    if (actionState.error) void revertDraftPending(key);
  }, [actionState, key]);

  const restore = useCallback(() => {
    const draft = found.current;
    if (!draft) return;
    setRestored({ values: draft.values, files: draft.files });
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

  for (const [name, value] of new FormData(form).entries()) {
    if (value instanceof File) {
      // Só os campos declarados. O `FileDrop` de um item pode carregar trinta
      // digitalizações de 25 MB — isso não cabe, nem deve caber, no rascunho.
      if (value.size > 0 && fileFields.includes(name)) files[name] = value;
      continue;
    }
    (values[name] ??= []).push(value);
  }

  return { values, files };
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
