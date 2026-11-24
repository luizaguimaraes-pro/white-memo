import { RouteLoadingFallback } from '@/components/navigation-loading-overlay';

export default function AdminLoading() {
  return (
    <RouteLoadingFallback
      testId="admin-route-loading"
      containerClassName="min-h-[75vh] w-full"
      title="Carregando painel..."
      subtitle="Preparando os dados da seção selecionada"
      badge="Curadoria"
    />
  );
}
