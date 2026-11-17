import type { HomeIndexedVideo } from '@/lib/seo/home-videos';
import { toAbsoluteUrl } from '@/lib/seo/url';

/**
 * Emite Schema.org `ItemList` + `VideoObject` na página inicial para que todos os
 * vídeos incorporados via `video-category` / `video-carousel` sejam descobertos e
 * indexados pelo Google Vídeos com miniatura, descrição, embedUrl e URL canônica.
 */
export function HomeVideosStructuredData({
  videos,
  baseUrl,
  institutionName,
}: {
  readonly videos: ReadonlyArray<HomeIndexedVideo>;
  readonly baseUrl: string;
  readonly institutionName: string;
}) {
  if (videos.length === 0) return null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        '@id': `${baseUrl}/#home-videos`,
        name: `Vídeos em destaque — ${institutionName}`,
        numberOfItems: videos.length,
        itemListElement: videos.map((video, idx) => {
          const watchUrl = toAbsoluteUrl(video.href, baseUrl);
          return {
            '@type': 'ListItem',
            position: idx + 1,
            url: watchUrl,
            item: {
              '@type': 'VideoObject',
              '@id': `${watchUrl}#video`,
              url: watchUrl,
              name: video.title,
              description: video.description || video.title,
              thumbnailUrl: video.thumbnailUrl,
              ...(video.embedUrl ? { embedUrl: video.embedUrl } : {}),
              ...(video.contentUrl ? { contentUrl: video.contentUrl } : {}),
              uploadDate: video.uploadDate,
              publisher: {
                '@type': 'Organization',
                name: institutionName,
                url: baseUrl,
              },
            },
          };
        }),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      id="home-videos-structured-data-jsonld"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
