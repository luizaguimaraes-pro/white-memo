import { LoadingStatusCard } from '@/components/navigation-loading-overlay';

export default function CustomPageLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="custom-page-route-loading"
      className="container-memo flex min-h-[60vh] flex-col items-center justify-center py-16"
    >
      <LoadingStatusCard
        title="Carregando página..."
        subtitle="Preparando as informações selecionadas"
        badge="Centro de Memória"
      />
    </div>
  );
}
