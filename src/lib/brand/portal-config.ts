import { getSystemSetting } from '@/lib/system-settings';
import type { NavItem } from '@/lib/brand/contract';

export interface PresidentEntryConfig {
  slug: string;
  name: string;
  role: string;
  period: string;
}

export interface GalleryGroupConfig {
  slug: string;
  aliases?: string[];
  title: string;
  headingLines: [string, string];
  description: string;
  breadcrumbLabel: string;
  badgeColor: string;
  roleColor: string;
  roleSuffix: string;
  roleIncludeKeywords?: string[];
  roleExcludeKeywords?: string[];
  members: PresidentEntryConfig[];
}

export interface GalleryCardConfig {
  href: string;
  badge: string;
  headingLines: [string, string];
  description: string;
  ctaLabel: string;
  watermarkUrl: string;
  theme: 'primary' | 'secondary';
}

export interface FooterColumnConfig {
  title: string;
  links: Array<{ label: string; href: string; external?: boolean }>;
}

export interface SocialLinkConfig {
  platform: 'facebook' | 'instagram' | 'x' | 'youtube' | 'soundcloud' | 'flickr';
  href: string;
  label: string;
}

export interface GroupVideoCtaConfig {
  matchSlugOrName: string;
  href: string;
  label: string;
}

export interface PortalCustomConfig {
  header?: {
    brandName?: string;
    logoUrl?: string;
    centerLogoUrl?: string;
    centerLogoAlt?: string;
    navigation?: NavItem[];
  };
  footer?: {
    columns?: FooterColumnConfig[];
    organizationName?: string;
    organizationUrl?: string;
    organizationLogoUrl?: string;
    copyrightText?: string;
    socialLinks?: SocialLinkConfig[];
  };
  gallery?: {
    pageTitle?: string;
    pageDescription?: string;
    heroTitle?: string;
    heroWatermarkUrl?: string;
    heroParagraphs?: string[];
    cards?: GalleryCardConfig[];
    groups?: Record<string, GalleryGroupConfig>;
  };
  states?: {
    groupSlug?: string;
    routeBase?: string;
    pageTitle?: string;
    pageDescription?: string;
    heading?: string;
    defaultIntro?: string;
    governorSuffix?: string;
    emblemUrl?: string;
    emblemAlt?: string;
  };
  featuredPeopleOrder?: string[];
  groupVideoCtas?: GroupVideoCtaConfig[];
  legacyGroupRedirects?: Record<string, string>;
  legacyCollectionRedirects?: Record<string, string>;
  legacyItemRedirects?: Record<string, string>;
}

export async function getPortalCustomConfig(): Promise<PortalCustomConfig> {
  try {
    const cfg = await getSystemSetting<PortalCustomConfig>('portal_custom_config');
    return cfg ?? {};
  } catch {
    return {};
  }
}

