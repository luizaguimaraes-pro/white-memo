import { RouteLoadingFallback } from '@/components/navigation-loading-overlay';

export default function CustomPageLoading() {
  return (
    <RouteLoadingFallback
      testId="custom-page-route-loading"
      title="Carregando página..."
      subtitle="Preparando as informações selecionadas"
      badge="Centro de Memória"
    />
  );
}
