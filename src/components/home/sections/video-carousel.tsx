import type { SectionComponent } from '@/components/home/types';
import { VideoCarouselClient } from './video-player-modal';

/**
 * Wrapper de Server Component para a seção `video-carousel`.
 *
 * `SectionSlot` em `home-sections.tsx` passa `ctx` (que contém `repo` com métodos
 * assíncronos do servidor). Manter este componente como Server Component e repassar
 * apenas `section` (JSON serializável) ao `VideoCarouselClient` evita o erro do React
 * "Functions cannot be passed directly to Client Components".
 */
export const VideoCarousel: SectionComponent<'video-carousel'> = ({ section }) => {
  return <VideoCarouselClient section={section} />;
};
