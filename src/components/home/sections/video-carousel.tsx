import type { SectionComponent } from '@/components/home/types';
import { resolveHomeVideoIndexing } from '@/lib/seo/home-videos';
import { VideoCarouselClient } from './video-player-modal';

/**
 * Wrapper de Server Component para a seção `video-carousel`.
 *
 * Resolve os links canônicos `/item/<slug>` no servidor para permitir que os
 * vídeos do carrossel sejam rastreados e indexados por buscadores.
 */
export const VideoCarousel: SectionComponent<'video-carousel'> = async ({ section, ctx }) => {
  const hrefMap = ctx.videoHrefs ?? (await resolveHomeVideoIndexing([section])).hrefMap;
  return <VideoCarouselClient section={section} videoHrefs={hrefMap} />;
};
