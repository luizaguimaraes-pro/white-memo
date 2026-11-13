import type { SectionComponent } from '@/components/home/types';
import { VideoCategoryClient } from './video-player-modal';

/**
 * Wrapper de Server Component para a seção `video-category`.
 *
 * `SectionSlot` em `home-sections.tsx` passa `ctx` (que contém `repo` com métodos
 * assíncronos do servidor). Manter este componente como Server Component e repassar
 * apenas `section` (JSON serializável) ao `VideoCategoryClient` evita o erro do React
 * "Functions cannot be passed directly to Client Components".
 */
export const VideoCategory: SectionComponent<'video-category'> = ({ section }) => {
  return <VideoCategoryClient section={section} />;
};
