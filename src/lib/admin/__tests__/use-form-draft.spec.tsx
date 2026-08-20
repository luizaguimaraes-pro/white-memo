// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, waitFor } from '@testing-library/react';
import { useRef } from 'react';

const store = vi.hoisted(() => ({
  readDraft: vi.fn(),
  writeDraft: vi.fn(),
  clearDraft: vi.fn(),
  markDraftPending: vi.fn(),
  revertDraftPending: vi.fn(),
}));
vi.mock('@/lib/admin/draft-store', () => store);

import {
  useFormDraft,
  draftValue,
  draftValues,
  draftChecked,
  draftMediaList,
  type RestoredDraft,
} from '@/lib/admin/use-form-draft';

/* ── Arreio ───────────────────────────────────────────────────────────── */

interface OpcoesArreio {
  key?: string;
  fileFields?: string[];
  actionState?: { error?: string };
  enabled?: boolean;
  campos?: Array<{ name: string; value?: string; type?: string }>;
}

/**
 * O formulário precisa existir no mesmo componente do gancho: a `ref` é
 * preenchida na fase de commit, antes dos efeitos. Montado à parte, o efeito de
 * abertura veria `formRef.current` nulo e nenhum ouvinte seria instalado — que
 * é exatamente a montagem que a curadoria usa.
 */
function fabricarArreio(opcoes: OpcoesArreio) {
  const {
    key = 'colecao:nova',
    fileFields = [],
    enabled = true,
    campos = [{ name: 'title', value: 'Campanhas' }],
  } = opcoes;

  const visto: { draft: ReturnType<typeof useFormDraft> | null; form: HTMLFormElement | null } = {
    draft: null,
    form: null,
  };

  function Arreio({ actionState }: { actionState: { error?: string } }) {
    const ref = useRef<HTMLFormElement | null>(null);
    visto.draft = useFormDraft({ key, formRef: ref, fileFields, actionState, enabled });

    return (
      <form
        ref={(nodo) => {
          ref.current = nodo;
          visto.form = nodo;
        }}
      >
        {campos.map((campo) => (
          <input key={campo.name} name={campo.name} defaultValue={campo.value} type={campo.type ?? 'text'} />
        ))}
      </form>
    );
  }

  return { Arreio, visto };
}

function montar(opcoes: OpcoesArreio = {}) {
  const { Arreio, visto } = fabricarArreio(opcoes);
  const { rerender, unmount } = render(<Arreio actionState={opcoes.actionState ?? {}} />);

  return {
    get draft() {
      return visto.draft!;
    },
    formulario: () => visto.form!,
    campo: () => visto.form!.querySelector('input')!,
    rerender: (props: { actionState: { error?: string } }) => rerender(<Arreio {...props} />),
    unmount,
  };
}

const rascunho = (patch: Record<string, unknown> = {}) => ({
  key: 'colecao:nova',
  savedAt: Date.now() - 60_000,
  values: { title: ['rascunho salvo'] },
  files: {},
  pending: false,
  ...patch,
});

beforeEach(() => {
  vi.clearAllMocks();
  store.readDraft.mockResolvedValue(null);
  store.writeDraft.mockResolvedValue(undefined);
  store.clearDraft.mockResolvedValue(undefined);
  store.markDraftPending.mockResolvedValue(undefined);
  store.revertDraftPending.mockResolvedValue(undefined);
});

afterEach(() => vi.useRealTimers());

/* ══ Abertura ═════════════════════════════════════════════════════════ */

describe('useFormDraft — abertura', () => {
  it('procura rascunho da chave ao montar', async () => {
    const arreio = montar({ key: 'item:i1' });
    await waitFor(() => expect(store.readDraft).toHaveBeenCalledWith('item:i1'));
    arreio.unmount();
  });

  it('sem rascunho, não oferece restauração', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());
    expect(arreio.draft.offered).toBeNull();
    expect(arreio.draft.restored).toBeNull();
    arreio.unmount();
  });

  it('com rascunho, oferece restaurar informando quando foi salvo', async () => {
    const salvo = rascunho();
    store.readDraft.mockResolvedValue(salvo);

    const arreio = montar();
    await waitFor(() => expect(arreio.draft.offered).toEqual({ savedAt: salvo.savedAt }));
    // Oferecer não é restaurar: o curador decide.
    expect(arreio.draft.restored).toBeNull();
    arreio.unmount();
  });

  it('desligado, não procura rascunho nenhum', async () => {
    const arreio = montar({ enabled: false });
    await act(async () => {});
    expect(store.readDraft).not.toHaveBeenCalled();
    arreio.unmount();
  });
});

/* ══ Restaurar e descartar ════════════════════════════════════════════ */

describe('useFormDraft — restaurar', () => {
  it('devolve os valores do rascunho e incrementa a versão', async () => {
    store.readDraft.mockResolvedValue(rascunho());
    const arreio = montar();
    await waitFor(() => expect(arreio.draft.offered).not.toBeNull());

    const versaoAntes = arreio.draft.version;
    act(() => arreio.draft.restore());

    expect(arreio.draft.restored).toEqual({ values: { title: ['rascunho salvo'] }, files: {} });
    // A versão serve de `key` para os campos remontarem com os valores novos.
    expect(arreio.draft.version).toBe(versaoAntes + 1);
    expect(arreio.draft.offered).toBeNull();
    arreio.unmount();
  });

  it('restaurar não escreve nos campos por fora do React', async () => {
    store.readDraft.mockResolvedValue(rascunho());
    const arreio = montar();
    await waitFor(() => expect(arreio.draft.offered).not.toBeNull());

    act(() => arreio.draft.restore());

    // O formulário continua com o valor do banco; quem remonta é o componente.
    expect(arreio.campo().value).toBe('Campanhas');
    arreio.unmount();
  });

  it('restaurar sem oferta não faz nada', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    act(() => arreio.draft.restore());
    expect(arreio.draft.restored).toBeNull();
    expect(arreio.draft.version).toBe(0);
    arreio.unmount();
  });

  it('descartar apaga o rascunho e retira a oferta', async () => {
    store.readDraft.mockResolvedValue(rascunho());
    const arreio = montar();
    await waitFor(() => expect(arreio.draft.offered).not.toBeNull());

    act(() => arreio.draft.discard());

    expect(store.clearDraft).toHaveBeenCalledWith('colecao:nova');
    expect(arreio.draft.offered).toBeNull();
    arreio.unmount();
  });

  it('descartar não deixa a oferta voltar', async () => {
    store.readDraft.mockResolvedValue(rascunho());
    const arreio = montar();
    await waitFor(() => expect(arreio.draft.offered).not.toBeNull());

    act(() => arreio.draft.discard());
    act(() => arreio.draft.restore());

    expect(arreio.draft.restored).toBeNull();
    arreio.unmount();
  });
});

/* ══ Gravação automática ══════════════════════════════════════════════ */

describe('useFormDraft — gravação automática', () => {
  it('grava depois da pausa de digitação, não a cada tecla', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    vi.useFakeTimers();
    const campo = arreio.campo();
    campo.value = 'Campanhas de 1979';
    act(() => {
      campo.dispatchEvent(new Event('input', { bubbles: true }));
    });

    expect(store.writeDraft).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(800);
    });
    expect(store.writeDraft).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
    arreio.unmount();
  });

  it('grava os valores do formulário sob a chave informada', async () => {
    const arreio = montar({ key: 'item:i1' });
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    vi.useFakeTimers();
    const campo = arreio.campo();
    campo.value = 'novo texto';
    act(() => campo.dispatchEvent(new Event('input', { bubbles: true })));
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(store.writeDraft).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'item:i1', values: { title: ['novo texto'] } }),
    );
    vi.useRealTimers();
    arreio.unmount();
  });

  it('digitação seguida reinicia a espera — grava uma vez só', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    vi.useFakeTimers();
    const campo = arreio.campo();
    for (const texto of ['a', 'ab', 'abc']) {
      campo.value = texto;
      act(() => campo.dispatchEvent(new Event('input', { bubbles: true })));
      await act(async () => {
        vi.advanceTimersByTime(400);
      });
    }
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(store.writeDraft).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
    arreio.unmount();
  });

  it('voltar ao valor do banco apaga o rascunho — não é rascunho, é o registro', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    vi.useFakeTimers();
    const campo = arreio.campo();
    campo.value = 'Campanhas';
    act(() => campo.dispatchEvent(new Event('input', { bubbles: true })));
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(store.writeDraft).not.toHaveBeenCalled();
    expect(store.clearDraft).toHaveBeenCalledWith('colecao:nova');
    vi.useRealTimers();
    arreio.unmount();
  });

  it('reage a mudança de seleção, não só a digitação', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    vi.useFakeTimers();
    const campo = arreio.campo();
    campo.value = 'outro';
    act(() => campo.dispatchEvent(new Event('change', { bubbles: true })));
    await act(async () => {
      vi.advanceTimersByTime(800);
    });

    expect(store.writeDraft).toHaveBeenCalled();
    vi.useRealTimers();
    arreio.unmount();
  });

  it('desligado, não grava nada', async () => {
    const arreio = montar({ enabled: false });
    await act(async () => {});

    vi.useFakeTimers();
    const campo = arreio.campo();
    campo.value = 'qualquer coisa';
    act(() => campo.dispatchEvent(new Event('input', { bubbles: true })));
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(store.writeDraft).not.toHaveBeenCalled();
    vi.useRealTimers();
    arreio.unmount();
  });
});

/* ══ Envio ════════════════════════════════════════════════════════════ */

describe('useFormDraft — envio', () => {
  it('marca o rascunho como enviado no submit', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    act(() => {
      arreio.formulario().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(store.markDraftPending).toHaveBeenCalledWith('colecao:nova');
    arreio.unmount();
  });

  it('o envio cancela a gravação pendente', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());

    vi.useFakeTimers();
    const campo = arreio.campo();
    campo.value = 'em digitação';
    act(() => campo.dispatchEvent(new Event('input', { bubbles: true })));
    act(() => {
      arreio.formulario().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(store.writeDraft).not.toHaveBeenCalled();
    vi.useRealTimers();
    arreio.unmount();
  });

  it('erro da action devolve o rascunho à validade', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());
    expect(store.revertDraftPending).not.toHaveBeenCalled();

    await act(async () => {
      arreio.rerender({ actionState: { error: 'Título curto demais.' } });
    });

    expect(store.revertDraftPending).toHaveBeenCalledWith('colecao:nova');
    arreio.unmount();
  });

  it('estado sem erro não desfaz a marca', async () => {
    const arreio = montar();
    await waitFor(() => expect(store.readDraft).toHaveBeenCalled());
    await act(async () => {
      arreio.rerender({ actionState: {} });
    });
    expect(store.revertDraftPending).not.toHaveBeenCalled();
    arreio.unmount();
  });
});

/* ══ Leitores ═════════════════════════════════════════════════════════ */

describe('draftValue', () => {
  const restaurado: RestoredDraft = { values: { title: ['do rascunho'], vazio: [] }, files: {} };

  it('prefere o rascunho ao valor do banco', () => {
    expect(draftValue(restaurado, 'title', 'do banco')).toBe('do rascunho');
  });

  it('cai no valor do banco quando o campo não está no rascunho', () => {
    expect(draftValue(restaurado, 'description', 'do banco')).toBe('do banco');
  });

  it('sem rascunho nenhum, usa o banco', () => {
    expect(draftValue(null, 'title', 'do banco')).toBe('do banco');
  });

  it('sem rascunho e sem banco, devolve string vazia — nunca "null" na tela', () => {
    expect(draftValue(null, 'title', null)).toBe('');
    expect(draftValue(null, 'title', undefined)).toBe('');
  });

  it('campo presente e vazio no rascunho cai no banco', () => {
    expect(draftValue(restaurado, 'vazio', 'do banco')).toBe('do banco');
  });
});

describe('draftValues', () => {
  it('devolve a lista do rascunho quando existe', () => {
    const restaurado: RestoredDraft = { values: { personIds: ['p1', 'p2'] }, files: {} };
    expect(draftValues(restaurado, 'personIds', ['antigo'])).toEqual(['p1', 'p2']);
  });

  it('cai na lista do banco quando o campo não está no rascunho', () => {
    expect(draftValues({ values: {}, files: {} }, 'personIds', ['p9'])).toEqual(['p9']);
    expect(draftValues(null, 'personIds', ['p9'])).toEqual(['p9']);
  });

  it('lista vazia no rascunho é resposta válida — a seleção foi desmarcada', () => {
    const restaurado: RestoredDraft = { values: { personIds: [] }, files: {} };
    expect(draftValues(restaurado, 'personIds', ['p9'])).toEqual([]);
  });
});

describe('draftChecked', () => {
  it('sem rascunho, usa o valor do banco', () => {
    expect(draftChecked(null, 'featured', true)).toBe(true);
    expect(draftChecked(null, 'featured', false)).toBe(false);
    expect(draftChecked(null, 'featured', undefined)).toBe(false);
  });

  it('com rascunho, presença significa marcada', () => {
    const restaurado: RestoredDraft = { values: { featured: ['on'] }, files: {} };
    expect(draftChecked(restaurado, 'featured', false)).toBe(true);
  });

  it('com rascunho, ausência significa desmarcada — e vence o banco', () => {
    // Caixa desmarcada não é enviada pelo formulário; herdar o banco a remarcaria.
    expect(draftChecked({ values: {}, files: {} }, 'featured', true)).toBe(false);
  });
});

describe('draftMediaList', () => {
  it('devolve a lista de arquivos com legendas quando presente no rascunho', () => {
    const mockFile = new File(['teste'], 'foto.jpg', { type: 'image/jpeg' });
    const restaurado: RestoredDraft = {
      values: {},
      files: {},
      mediaLists: {
        arquivos: [{ file: mockFile, caption: 'Legenda da foto' }],
      },
    };
    const lista = draftMediaList(restaurado, 'arquivos');
    expect(lista).toHaveLength(1);
    expect(lista?.[0].file.name).toBe('foto.jpg');
    expect(lista?.[0].caption).toBe('Legenda da foto');
  });

  it('devolve undefined quando não há rascunho ou campo não existe', () => {
    expect(draftMediaList(null, 'arquivos')).toBeUndefined();
    expect(draftMediaList({ values: {}, files: {} }, 'arquivos')).toBeUndefined();
  });
});
