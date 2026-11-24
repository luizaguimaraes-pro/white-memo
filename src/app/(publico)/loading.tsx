import { LoadingStatusCard } from '@/components/navigation-loading-overlay';

export default function PublicLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="public-route-loading"
      className="container-memo flex min-h-[60vh] flex-col items-center justify-center py-16"
    >
      <LoadingStatusCard
        title="Carregando conteúdo..."
        subtitle="Preparando as informações do acervo"
        badge="Centro de Memória"
      />
    </div>
  );
}
