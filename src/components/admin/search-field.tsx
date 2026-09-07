import { HiMagnifyingGlass } from 'react-icons/hi2';

/**
 * Filtro por texto das listagens da curadoria.
 *
 * É formulário GET comum, sem estado nem JavaScript: o termo vive na URL, o
 * que faz o filtro sobreviver ao recarregar, poder ser copiado para outra
 * pessoa e voltar certo pelo botão de voltar do navegador. Uma caixa de busca
 * com `useState` perde as três coisas.
 *
 * `keep` preserva os outros parâmetros da URL. Sem isso, buscar dentro de uma
 * aba de status jogaria o curador de volta para "Todos" no instante em que ele
 * digita — o filtro que ele acabou de escolher some sozinho.
 */
export function AdminSearch({
  placeholder,
  defaultValue,
  keep,
}: {
  placeholder: string;
  defaultValue: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <form className="mt-8 flex flex-wrap items-center gap-3">
      {Object.entries(keep ?? {}).map(([name, value]) =>
        value ? <input key={name} type="hidden" name={name} value={value} /> : null,
      )}

      <div className="relative w-full max-w-sm">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
          <HiMagnifyingGlass size={18} />
        </div>
        <input
          name="q"
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="h-10 w-full rounded-pill border border-line bg-page py-2 pr-4 pl-10 text-sm transition-all focus:border-action focus:ring-2 focus:ring-action/20"
          style={{ borderWidth: 'var(--t-border-width)' }}
        />
      </div>

      <button
        type="submit"
        className="h-10 rounded-pill border border-line bg-raised px-5 text-sm font-semibold text-ink-2 transition-all hover:bg-surface-2-hover hover:text-ink"
      >
        Buscar
      </button>
    </form>
  );
}

/**
 * Legenda da contagem, avisando quando a lista foi cortada pelo limite.
 *
 * "12 coleções" e "as 100 mais recentes" são informações diferentes, e a
 * segunda é a que evita o curador concluir que um registro sumiu quando na
 * verdade ficou fora da página.
 */
export function ResultCount({
  shown,
  limit,
  term,
  singular,
  plural,
}: {
  shown: number;
  limit: number;
  term: string;
  singular: string;
  plural: string;
}) {
  if (shown === limit) {
    return (
      <p className="mt-1 text-sm font-medium text-ink-muted">
        Mostrando {limit} de muitos — use a busca para chegar ao que procura.
      </p>
    );
  }

  const noun = shown === 1 ? singular : plural;
  return (
    <p className="mt-1 text-sm font-medium text-ink-muted">
      {term ? `${shown} ${noun} para “${term}”` : `${shown} ${noun}`}
    </p>
  );
}
