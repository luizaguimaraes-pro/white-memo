import { RouteLoadingFallback } from '@/components/navigation-loading-overlay';

export default function PublicLoading() {
  return (
    <RouteLoadingFallback
      testId="public-route-loading"
      title="Carregando conteúdo..."
      subtitle="Preparando as informações do acervo"
      badge="Centro de Memória"
    />
  );
}
