import type { SectionComponent } from '@/components/home/types';
import { resolveHomeVideoIndexing } from '@/lib/seo/home-videos';
import { VideoCategoryClient } from './video-player-modal';

/**
 * Wrapper de Server Component para a seção `video-category`.
 *
 * Resolve os links canônicos `/item/<slug>` no servidor para permitir que os
 * vídeos da página inicial sejam rastreados e indexados por buscadores,
 * preservando a abertura instantânea em modal no cliente.
 */
export const VideoCategory: SectionComponent<'video-category'> = async ({ section, ctx }) => {
  const hrefMap = ctx.videoHrefs ?? (await resolveHomeVideoIndexing([section])).hrefMap;
  return <VideoCategoryClient section={section} videoHrefs={hrefMap} />;
};
