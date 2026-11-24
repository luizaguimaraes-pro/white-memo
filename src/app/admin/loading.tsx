import { LoadingStatusCard } from '@/components/navigation-loading-overlay';

export default function AdminLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      data-testid="admin-route-loading"
      className="flex min-h-[70vh] w-full flex-col items-center justify-center p-8"
    >
      <LoadingStatusCard
        title="Carregando painel..."
        subtitle="Preparando os dados da seção selecionada"
        badge="Curadoria"
      />
    </div>
  );
}
