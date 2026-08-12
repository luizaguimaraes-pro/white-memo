'use client';

/**
 * Aviso de rascunho não enviado.
 *
 * Restaurar é sempre escolha do curador, nunca automático: o rascunho pode
 * ser de uma tentativa abandonada de propósito, e sobrescrever o registro
 * salvo com ela — sem perguntar, ao abrir a tela — seria perder trabalho em
 * vez de recuperar.
 */
export function DraftBanner({
  savedAt,
  onRestore,
  onDiscard,
}: {
  savedAt: number | null;
  onRestore: () => void;
  onDiscard: () => void;
}) {
  if (savedAt === null) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card border border-line bg-brand-soft px-4 py-3"
    >
      <p className="min-w-0 flex-1 text-sm text-ink-2">
        <span className="font-semibold text-ink">Há alterações não enviadas</span> desta tela,
        guardadas neste navegador {relative(savedAt)}.
      </p>

      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onRestore}
          className="rounded-pill bg-action px-4 py-1.5 text-sm font-semibold text-on-action hover:bg-action-hover"
        >
          Restaurar
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="rounded-pill border border-line px-4 py-1.5 text-sm font-semibold text-ink-2 hover:bg-surface-2-hover"
        >
          Descartar
        </button>
      </div>
    </div>
  );
}

/**
 * "há 5 minutos". Hora absoluta obrigaria o curador a comparar com o relógio
 * para saber se o rascunho é de agora ou de terça-feira.
 */
function relative(savedAt: number): string {
  const seconds = Math.round((savedAt - Date.now()) / 1000);
  const format = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['second', 60],
    ['minute', 60],
    ['hour', 24],
    ['day', 7],
  ];

  let value = seconds;
  for (const [unit, size] of units) {
    if (Math.abs(value) < size) return format.format(value, unit);
    value = Math.round(value / size);
  }
  return format.format(value, 'week');
}
