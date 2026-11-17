import { permanentRedirect } from 'next/navigation';
import { getPortalCustomConfig } from '@/lib/brand/portal-config';

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function GallerySlugRedirect({ params }: Props) {
  const { slug } = await params;
  const portalConfig = await getPortalCustomConfig();
  const galleryGroups = portalConfig.gallery?.groups || {};

  for (const [targetSlug, cfg] of Object.entries(galleryGroups)) {
    if (slug === targetSlug || cfg.aliases?.includes(slug)) {
      permanentRedirect(`/g/${targetSlug}`);
    }
  }

  permanentRedirect('/gallery');
}
