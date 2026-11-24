'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  LuPlay as Play,
  LuX as X,
  LuChevronLeft as ChevronLeft,
  LuChevronRight as ChevronRight,
  LuShare2 as Share2,
  LuLink as LinkIcon,
  LuCheck as Check,
  LuSearch as Search,
} from 'react-icons/lu';
import { Carousel, Slide } from '@/components/home/carousel';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import type { SectionOf } from '@/components/home/types';
import type { VideoCategoryGroupItem, VideoEmbedItem } from '@/lib/brand/contract';

export function slugifyVideoSection(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function getEmbedIframeSrc(item: VideoEmbedItem): { url: string; isNativeVideo: boolean } {
  if (item.videoSource === 'NATIVE_UPLOAD' && item.videoUrl) {
    return { url: item.videoUrl, isNativeVideo: true };
  }

  let raw = item.embedId || item.videoUrl || '';
  if (raw.includes('<iframe') && raw.includes('src=')) {
    const match = raw.match(/src=["'](.*?)["']/);
    if (match?.[1]) raw = match[1];
  }
  raw = raw.trim();

  if (!raw) return { url: '', isNativeVideo: false };

  if (/\.(mp4|webm|ogg|m3u8)(\?.*)?$/i.test(raw)) {
    return { url: raw, isNativeVideo: true };
  }

  // YouTube
  if (item.embedPlatform === 'YOUTUBE' || raw.includes('youtube.com') || raw.includes('youtu.be')) {
    let ytId = raw;
    const ytMatch = raw.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch?.[1]) ytId = ytMatch[1];
    return { url: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`, isNativeVideo: false };
  }

  // Vimeo
  if (item.embedPlatform === 'VIMEO' || raw.includes('vimeo.com')) {
    let vimeoId = raw;
    const vimeoMatch = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch?.[1]) vimeoId = vimeoMatch[1];
    return { url: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`, isNativeVideo: false };
  }

  // IPTVMax / URL direta / ID IPTVMax
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')) {
    return { url: raw, isNativeVideo: false };
  }

  return { url: `https://app.iptvmax.com/s/embed?v=${raw}`, isNativeVideo: false };
}

export function HomeVideoCard({
  item,
  onClick,
  showCta = true,
  showFullTitle = false,
  videoHref,
}: {
  item: VideoEmbedItem;
  onClick: () => void;
  showCta?: boolean;
  showFullTitle?: boolean;
  videoHref?: string;
}) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      e.stopPropagation();
      onClick();
    }
  };

  return (
    <article
      onClick={onClick}
      data-video-modal-card="true"
      className="group isolate flex h-full group-hover:h-auto min-h-full w-full min-w-0 transform cursor-pointer flex-col overflow-hidden rounded-xl sm:rounded-2xl border border-gray-200/80 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-red-200 relative hover:z-30"
    >
      {/* Thumbnail Image Container */}
      <div
        style={{ aspectRatio: '16 / 9' }}
        className="relative isolate aspect-video w-full overflow-hidden bg-gray-900"
      >
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            loading="lazy"
            draggable={false}
            className="absolute inset-0 h-full w-full transform object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
            <Play className="h-10 w-10 text-gray-600" />
          </div>
        )}

        {/* Subtle clear overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-50" />

        {/* Glassmorphism Play Icon */}
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex h-11 w-11 transform items-center justify-center rounded-full border border-white/30 bg-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-red-400 group-hover:bg-[#E20F19]/90">
            <Play className="ml-0.5 h-4.5 w-4.5 fill-current text-white drop-shadow-md" />
          </div>
        </div>
      </div>

      {/* Card Body Container */}
      <div className="relative flex flex-1 min-w-0 flex-col bg-white p-4 sm:p-5 transition-colors duration-300 group-hover:bg-red-50/20">
        <h3
          title={item.title}
          className={`mb-1.5 ${showFullTitle ? '' : 'line-clamp-2 group-hover:line-clamp-none'} text-base font-bold leading-snug text-gray-900 transition-colors group-hover:text-[#E20F19] break-words [overflow-wrap:anywhere]`}
        >
          {videoHref ? (
            <Link href={videoHref} onClick={handleLinkClick} className="relative z-20">
              {item.title}
            </Link>
          ) : (
            item.title
          )}
        </h3>
        {item.description && (
          <p className="mb-3 line-clamp-2 flex-1 text-xs sm:text-sm leading-relaxed text-gray-500 break-words [overflow-wrap:anywhere]">
            {item.description}
          </p>
        )}

        {showCta && (
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#E20F19] transition-transform group-hover:translate-x-1">
              Assistir Vídeo <Play className="ml-0.5 h-3 w-3 fill-current" />
            </span>
            {videoHref && (
              <Link
                href={videoHref}
                data-video-ficha-link="true"
                onClick={(e) => e.stopPropagation()}
                className="relative z-20 text-[11px] font-medium text-gray-400 hover:text-[#E20F19] hover:underline"
              >
                Ver ficha
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

const subscribeNoop = () => () => {};

function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

export function VideoPlayerModal({
  video,
  onClose,
}: {
  video: VideoEmbedItem | null;
  onClose: () => void;
}) {
  const mounted = useIsMounted();
  const [copied, setCopied] = useState(false);

  useBodyScrollLock(Boolean(video));

  useEffect(() => {
    if (!video) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [video, onClose]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }, []);

  const handleShare = useCallback(
    async (platform: 'whatsapp' | 'facebook' | 'twitter' | 'native') => {
      if (!video) return;
      const url = window.location.href;
      const text = `Confira este vídeo: ${video.title}`;

      if (platform === 'native' && typeof navigator !== 'undefined' && 'share' in navigator) {
        try {
          await navigator.share({ title: video.title || 'Vídeo', text, url });
        } catch {
          // ignore
        }
        return;
      }

      let shareUrl = '';
      switch (platform) {
        case 'whatsapp':
          shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text + ' ' + url)}`;
          break;
        case 'facebook':
          shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
          break;
        case 'twitter':
          shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
          break;
      }
      if (shareUrl) {
        window.open(shareUrl, '_blank', 'noopener,noreferrer');
      }
    },
    [video],
  );

  if (!mounted || !video) return null;

  const { url, isNativeVideo } = getEmbedIframeSrc(video);
  const playerMaxWidth = 'min(100%, max(280px, calc((100svh - 260px) * 16 / 9)))';

  return createPortal(
    <div className="fixed inset-0 z-[999999] flex flex-col items-center justify-center overflow-hidden bg-black/95 backdrop-blur-2xl">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#E20F19]/10 via-transparent to-blue-900/10" />

      {/* Botão Fechar */}
      <button
        onClick={onClose}
        type="button"
        className="group absolute top-3 right-3 sm:top-6 sm:right-6 z-[1000000] flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-neutral-900/80 px-3 py-2 sm:px-4 sm:py-2.5 text-white shadow-2xl backdrop-blur-md transition-all duration-200 hover:scale-105 hover:border-red-500 hover:bg-red-600 active:scale-95 md:top-8 md:right-8"
        aria-label="Fechar Vídeo"
        title="Fechar Vídeo (Esc)"
      >
        <X size={18} className="transition-transform duration-200 group-hover:rotate-90" />
        <span className="text-xs font-bold tracking-wider uppercase">Fechar</span>
      </button>

      <div className="relative z-[999999] flex h-full w-full flex-col overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-14 pb-5 sm:px-6 sm:pt-12 sm:pb-6 md:px-10 md:py-8">
        <div className="mx-auto my-auto flex w-full max-w-6xl shrink-0 flex-col items-center justify-center">
          {/* Player 16:9 — dimensionado para caber com título e compartilhamento sem gerar segundo scroll */}
          <div
            className="relative isolate mb-3 sm:mb-4 aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-black shadow-[0_0_120px_rgba(0,0,0,0.8)] ring-1 ring-white/10 md:mb-5"
            style={{ maxWidth: playerMaxWidth }}
          >
            {!url ? (
              <div className="flex h-full w-full items-center justify-center text-gray-400">
                Mídia indisponível
              </div>
            ) : isNativeVideo ? (
              <video
                src={url}
                poster={video.thumbnailUrl || undefined}
                controls
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <iframe
                src={url}
                title={video.title}
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; playsinline; fullscreen"
              />
            )}
          </div>

          {/* Metadados e Compartilhamento */}
          <div
            className="w-full shrink-0 text-left"
            style={{ maxWidth: playerMaxWidth }}
          >
            <h3 className="text-lg sm:text-xl leading-tight font-extrabold tracking-tight text-white md:text-2xl lg:text-3xl break-words">
              {video.title}
            </h3>
            {video.description && (
              <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm leading-relaxed font-normal text-slate-300 md:text-base line-clamp-3 break-words">
                {video.description}
              </p>
            )}

            <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-3 md:mt-5">
              <button
                type="button"
                onClick={() =>
                  typeof navigator !== 'undefined' && 'share' in navigator
                    ? handleShare('native')
                    : handleCopyLink()
                }
                className="flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/20 backdrop-blur-md transition-all duration-300 hover:bg-white/20 hover:ring-white/40 md:text-base"
              >
                {copied ? <Check className="h-4 w-4 text-green-400" /> : <Share2 className="h-4 w-4" />}
                <span>{copied ? 'Link Copiado!' : 'Compartilhar'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleShare('whatsapp')}
                className="group flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#25D366]/20 text-[#25D366] ring-1 ring-[#25D366]/50 transition-all duration-300 hover:bg-[#25D366] hover:text-white md:h-11 md:w-11"
                aria-label="Compartilhar no WhatsApp"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => handleShare('twitter')}
                className="group flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/50 transition-all duration-300 hover:bg-black md:h-11 md:w-11"
                aria-label="Compartilhar no X (Twitter)"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="group flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/30 transition-all duration-300 hover:bg-white/20 md:h-11 md:w-11"
                aria-label="Copiar Link"
              >
                {copied ? <Check className="h-5 w-5 text-green-400" /> : <LinkIcon className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function AllVideosModal({
  isOpen,
  title,
  items,
  currentPage,
  onPageChange,
  onClose,
  onSelectVideo,
  videoHrefs,
}: {
  isOpen: boolean;
  title: string;
  items: VideoEmbedItem[];
  currentPage: number;
  onPageChange: (page: number) => void;
  onClose: () => void;
  onSelectVideo: (video: VideoEmbedItem) => void;
  videoHrefs?: Record<string, string>;
}) {
  const mounted = useIsMounted();
  const [searchQuery, setSearchQuery] = useState('');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(isOpen);

  const handleClose = useCallback(() => {
    setSearchQuery('');
    onClose();
  }, [onClose]);

  if (!mounted || !isOpen) return null;

  const itemsPerPage = 12;
  const query = searchQuery.toLowerCase().trim();
  const filteredItems = query
    ? items.filter(
        (item) =>
          item.title?.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query),
      )
    : items;

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / itemsPerPage));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage,
  );

  const changePage = (newPage: number) => {
    onPageChange(newPage);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[999998] flex items-center justify-center bg-black/60 p-2 sm:p-4 backdrop-blur-sm md:p-8">
      <div className="absolute inset-0" onClick={handleClose} />

      <div className="relative flex h-full max-h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-gray-50 shadow-2xl ring-1 ring-black/5">
        {/* Header & Search */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 py-3.5 sm:px-6 sm:py-5 shadow-sm md:px-8">
          <h3 className="hidden text-xl font-extrabold tracking-tight text-gray-900 md:block md:text-2xl">
            {title || 'Mais vídeos'}
          </h3>

          <div className="flex w-full min-w-0 items-center justify-between gap-3 sm:gap-4 md:w-auto md:justify-end">
            <div className="relative min-w-0 flex-1 md:flex-initial">
              <input
                type="text"
                placeholder="Pesquisar vídeos..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  changePage(1);
                }}
                className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pr-4 pl-10 text-sm outline-none transition-all focus:border-[#E20F19] focus:bg-white focus:ring-1 focus:ring-[#E20F19] sm:w-64 md:w-80"
              />
              <Search className=" absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="group flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-all hover:bg-red-50 hover:text-red-600"
              aria-label="Fechar"
            >
              <X className="h-5 w-5 transition-transform group-hover:rotate-90" />
            </button>
          </div>
        </div>

        {/* Grid */}
        <div
          ref={scrollContainerRef}
          className="relative z-10 h-full w-full overflow-y-auto bg-gray-50/50 px-4 py-8 md:px-8"
        >
          <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {paginatedItems.map((item) => (
                <div key={item.id} className="h-full min-w-0">
                  <HomeVideoCard
                    item={item}
                    videoHref={videoHrefs?.[item.id]}
                    onClick={() => {
                      onClose();
                      onSelectVideo(item);
                    }}
                    showFullTitle
                  />
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 sm:mt-12 flex flex-wrap items-center justify-center gap-2 sm:gap-3 pb-8">
                <button
                  type="button"
                  onClick={() => changePage(Math.max(1, safePage - 1))}
                  disabled={safePage === 1}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-all hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => changePage(i + 1)}
                      className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-sm font-bold shadow-sm transition-all ${
                        safePage === i + 1
                          ? 'bg-[#E20F19] text-white ring-1 ring-[#E20F19]'
                          : 'border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => changePage(Math.min(totalPages, safePage + 1))}
                  disabled={safePage === totalPages}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-all hover:bg-gray-50 hover:text-gray-900 disabled:opacity-40"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ============================================================================
// Client Components das seções VideoCategory e VideoCarousel
// (Recebem apenas `section`, nunca `ctx`, evitando serializar funções de `repo`)
// ============================================================================

export function VideoCategoryClient({
  section,
  videoHrefs,
}: {
  section: SectionOf<'video-category'>;
  videoHrefs?: Record<string, string>;
}) {
  const categories = section.categories || [];
  const [activeVideo, setActiveVideo] = useState<VideoEmbedItem | null>(null);

  const sectionSlug = section.slug || slugifyVideoSection(section.title || 'videos');

  const hasScrolledRef = useRef(false);
  useEffect(() => {
    if (hasScrolledRef.current) return;
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    const timer = setTimeout(() => {
      const target = document.getElementById(hash);
      if (target) {
        const header = document.querySelector('header');
        const headerHeight = header ? header.getBoundingClientRect().height : 100;
        const offsetPosition =
          target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
        window.scrollTo({ top: Math.max(0, offsetPosition), behavior: 'smooth' });
        hasScrolledRef.current = true;
      }
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const router = useRouter();
  const pathname = usePathname();

  const handleOpenVideo = useCallback(
    (video: VideoEmbedItem) => {
      setActiveVideo(video);
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const params = new URLSearchParams(search);
      params.set('video', video.id);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

  const handleCloseVideo = useCallback(() => {
    setActiveVideo(null);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(search);
    params.delete('video');
    const safePathname = pathname || '';
    const newUrl = params.toString() ? `${safePathname}?${params.toString()}` : safePathname;
    router.push(newUrl, { scroll: false });
  }, [pathname, router]);

  if (categories.length === 0) return null;

  return (
    <section id={sectionSlug} className="relative scroll-mt-24 bg-white py-5 md:py-7">
      <Suspense fallback={null}>
        <VideoCategoryPlayerUrlSync
          categories={categories}
          activeVideo={activeVideo}
          setActiveVideo={setActiveVideo}
        />
      </Suspense>

      <div className="container-memo relative z-10 min-w-0">
        {section.title && (
          <div className="mb-4 md:mb-6 min-w-0">
            <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight text-gray-900 uppercase md:text-4xl break-words [overflow-wrap:anywhere]">
              {section.title}
            </h3>
            <div className="mt-2.5 sm:mt-3 h-1 w-16 sm:w-20 rounded-full bg-[#E20F19]" />
          </div>
        )}

        <div className="space-y-8 md:space-y-10 min-w-0">
          {categories.map((category, index) => (
            <div key={category.id || index} className="w-full min-w-0">
              {category.categoryTitle?.trim() &&
              category.categoryTitle.trim().toLowerCase() !==
                (section.title || '').trim().toLowerCase() ? (
                <div className="mb-4 md:mb-5 min-w-0">
                  <h4 className="border-l-4 border-[#E20F19] pl-3 sm:pl-4 text-lg sm:text-2xl font-bold tracking-tight text-gray-800 uppercase md:text-3xl break-words [overflow-wrap:anywhere]">
                    {category.categoryTitle}
                  </h4>
                </div>
              ) : null}

              <CategoryCarouselRow
                category={category}
                onOpenVideo={handleOpenVideo}
                maxVisibleVideos={section.maxVisibleVideos}
                widgetTitle={section.title}
                sectionSlug={sectionSlug}
                index={index}
                videoHrefs={videoHrefs}
              />
            </div>
          ))}
        </div>

        <VideoPlayerModal video={activeVideo} onClose={handleCloseVideo} />
      </div>
    </section>
  );
}

function VideoCategoryPlayerUrlSync({
  categories,
  activeVideo,
  setActiveVideo,
}: {
  categories: VideoCategoryGroupItem[];
  activeVideo: VideoEmbedItem | null;
  setActiveVideo: (v: VideoEmbedItem | null) => void;
}) {
  const searchParams = useSearchParams();
  const videoParam = searchParams?.get('video');

  useEffect(() => {
    if (videoParam && !activeVideo) {
      for (const cat of categories) {
        const found = cat.items?.find((v) => v.id === videoParam);
        if (found) {
          setActiveVideo(found);
          break;
        }
      }
    } else if (!videoParam && activeVideo) {
      setActiveVideo(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoParam, categories]);

  return null;
}

function CategoryCarouselRow({
  category,
  onOpenVideo,
  maxVisibleVideos = 8,
  widgetTitle = '',
  sectionSlug = '',
  index = 0,
  videoHrefs,
}: {
  category: VideoCategoryGroupItem;
  onOpenVideo: (item: VideoEmbedItem) => void;
  maxVisibleVideos?: number;
  widgetTitle?: string;
  sectionSlug?: string;
  index?: number;
  videoHrefs?: Record<string, string>;
}) {
  const items = category.items || [];
  const hasMore = items.length > maxVisibleVideos;

  const router = useRouter();
  const pathname = usePathname();

  const rawCatSlug = category.slug?.trim();
  const hasMeaningfulCatSlug = Boolean(rawCatSlug && rawCatSlug !== 'nova-categoria');
  const catTitle = category.categoryTitle?.trim();
  let categorySlug = hasMeaningfulCatSlug
    ? rawCatSlug!
    : catTitle
      ? slugifyVideoSection(catTitle)
      : sectionSlug || slugifyVideoSection(widgetTitle || `category-${category.id || index + 1}`);
  if (!catTitle && index > 0) {
    categorySlug += `-${index + 1}`;
  }

  const [isAllVideosModalOpen, setIsAllVideosModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const handleOpenModal = useCallback(() => {
    setIsAllVideosModalOpen(true);
    setCurrentPage(1);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(search);
    params.set('view_category', categorySlug);
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, categorySlug]);

  const handleCloseModal = useCallback(() => {
    setIsAllVideosModalOpen(false);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(search);
    params.delete('view_category');
    params.delete('page');
    const safePathname = pathname || '';
    const newUrl = params.toString() ? `${safePathname}?${params.toString()}` : safePathname;
    router.push(newUrl, { scroll: false });
  }, [pathname, router]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setCurrentPage(newPage);
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const params = new URLSearchParams(search);
      params.set('page', String(newPage));
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 py-10 text-center text-gray-400">
        Nenhum vídeo nesta categoria.
      </div>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <CategoryModalUrlSync
          categorySlug={categorySlug}
          setIsAllVideosModalOpen={setIsAllVideosModalOpen}
          setCurrentPage={setCurrentPage}
        />
      </Suspense>

      <Carousel label={category.categoryTitle || widgetTitle || 'Vídeos'} perView={4}>
        {items.map((item) => (
          <Slide key={item.id} perView={4}>
            <HomeVideoCard
              item={item}
              videoHref={videoHrefs?.[item.id]}
              onClick={() => onOpenVideo(item)}
            />
          </Slide>
        ))}
      </Carousel>

      {hasMore && (
        <div className="mt-4 flex justify-center md:mt-5">
          <button
            type="button"
            onClick={handleOpenModal}
            className="group relative inline-flex cursor-pointer items-center justify-center overflow-hidden rounded-full bg-white px-6 py-2.5 sm:px-8 sm:py-3.5 text-xs sm:text-sm font-bold text-[#E20F19] shadow-[0_4px_14px_rgba(0,0,0,0.05)] ring-1 ring-gray-200 transition-all duration-300 hover:bg-[#E20F19] hover:text-white hover:shadow-[0_8px_25px_rgba(226,15,25,0.25)] hover:ring-[#E20F19]"
          >
            <span className="relative z-10 flex items-center gap-2">
              Ver mais vídeos
              <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </button>
        </div>
      )}

      <AllVideosModal
        isOpen={isAllVideosModalOpen}
        title={category.categoryTitle?.trim() || widgetTitle || 'Mais vídeos'}
        items={items}
        currentPage={currentPage}
        onPageChange={handlePageChange}
        onClose={handleCloseModal}
        onSelectVideo={onOpenVideo}
        videoHrefs={videoHrefs}
      />
    </>
  );
}

function CategoryModalUrlSync({
  categorySlug,
  setIsAllVideosModalOpen,
  setCurrentPage,
}: {
  categorySlug: string;
  setIsAllVideosModalOpen: (v: boolean) => void;
  setCurrentPage: (p: number) => void;
}) {
  const searchParams = useSearchParams();
  const viewCategory = searchParams?.get('view_category');
  const pageParam = searchParams?.get('page');

  useEffect(() => {
    setIsAllVideosModalOpen(viewCategory === categorySlug);
    setCurrentPage(parseInt(pageParam || '1', 10) || 1);
  }, [viewCategory, pageParam, categorySlug, setIsAllVideosModalOpen, setCurrentPage]);

  return null;
}

export function VideoCarouselClient({
  section,
  videoHrefs,
}: {
  section: SectionOf<'video-carousel'>;
  videoHrefs?: Record<string, string>;
}) {
  const items = section.items || [];
  const maxVisibleVideos = section.maxVisibleVideos || 8;
  const hasMore = items.length > maxVisibleVideos;
  const perView = (section.itemCount && section.itemCount >= 2 && section.itemCount <= 6
    ? section.itemCount
    : 4) as 2 | 3 | 4 | 5 | 6;

  const sectionSlug = section.slug || slugifyVideoSection(section.title || 'videos');

  const hasScrolledRef = useRef(false);
  useEffect(() => {
    if (hasScrolledRef.current) return;
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    const timer = setTimeout(() => {
      const target = document.getElementById(hash);
      if (target) {
        const header = document.querySelector('header');
        const headerHeight = header ? header.getBoundingClientRect().height : 100;
        const offsetPosition =
          target.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
        window.scrollTo({ top: Math.max(0, offsetPosition), behavior: 'smooth' });
        hasScrolledRef.current = true;
      }
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  const router = useRouter();
  const pathname = usePathname();

  const [isAllVideosModalOpen, setIsAllVideosModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeVideo, setActiveVideo] = useState<VideoEmbedItem | null>(null);

  const handleOpenVideo = useCallback(
    (video: VideoEmbedItem) => {
      setActiveVideo(video);
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const params = new URLSearchParams(search);
      params.set('video', video.id);
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

  const handleCloseVideo = useCallback(() => {
    setActiveVideo(null);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(search);
    params.delete('video');
    const safePathname = pathname || '';
    const newUrl = params.toString() ? `${safePathname}?${params.toString()}` : safePathname;
    router.push(newUrl, { scroll: false });
  }, [pathname, router]);

  const handleOpenModal = useCallback(() => {
    setIsAllVideosModalOpen(true);
    setCurrentPage(1);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(search);
    params.set('view_all', sectionSlug);
    params.set('page', '1');
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, sectionSlug]);

  const handleCloseModal = useCallback(() => {
    setIsAllVideosModalOpen(false);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const params = new URLSearchParams(search);
    params.delete('view_all');
    params.delete('page');
    const safePathname = pathname || '';
    const newUrl = params.toString() ? `${safePathname}?${params.toString()}` : safePathname;
    router.push(newUrl, { scroll: false });
  }, [pathname, router]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      setCurrentPage(newPage);
      const search = typeof window !== 'undefined' ? window.location.search : '';
      const params = new URLSearchParams(search);
      params.set('page', String(newPage));
      router.push(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

  if (items.length === 0) return null;

  return (
    <section id={sectionSlug} className="relative scroll-mt-24 bg-white py-5 md:py-7">
      <Suspense fallback={null}>
        <VideoCarouselUrlSync
          items={items}
          sectionSlug={sectionSlug}
          activeVideo={activeVideo}
          setActiveVideo={setActiveVideo}
          setIsAllVideosModalOpen={setIsAllVideosModalOpen}
          setCurrentPage={setCurrentPage}
        />
      </Suspense>

      <div className="container-memo relative z-10 min-w-0">
        <div className="mb-4 md:mb-6 min-w-0">
          <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight text-gray-900 uppercase md:text-4xl break-words [overflow-wrap:anywhere]">
            {section.title || 'Carrossel de Vídeos'}
          </h3>
          <div className="mt-2.5 sm:mt-3 h-1 w-16 sm:w-20 rounded-full bg-[#E20F19]" />
        </div>

        <Carousel label={section.title || 'Carrossel de Vídeos'} perView={perView}>
          {items.map((item) => (
            <Slide key={item.id} perView={perView}>
              <HomeVideoCard
                item={item}
                videoHref={videoHrefs?.[item.id]}
                onClick={() => handleOpenVideo(item)}
              />
            </Slide>
          ))}
        </Carousel>

        {hasMore && (
          <div className="mt-4 flex justify-center md:mt-5">
            <button
              type="button"
              onClick={handleOpenModal}
              className="group relative inline-flex cursor-pointer items-center justify-center overflow-hidden rounded-full bg-white px-6 py-2.5 sm:px-8 sm:py-3.5 text-xs sm:text-sm font-bold text-[#E20F19] shadow-[0_4px_14px_rgba(0,0,0,0.05)] ring-1 ring-gray-200 transition-all duration-300 hover:bg-[#E20F19] hover:text-white hover:shadow-[0_8px_25px_rgba(226,15,25,0.25)] hover:ring-[#E20F19]"
            >
              <span className="relative z-10 flex items-center gap-2">
                Ver mais vídeos
                <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </span>
            </button>
          </div>
        )}

        <AllVideosModal
          isOpen={isAllVideosModalOpen}
          title={section.title || 'Todos os Vídeos'}
          items={items}
          currentPage={currentPage}
          onPageChange={handlePageChange}
          onClose={handleCloseModal}
          onSelectVideo={handleOpenVideo}
          videoHrefs={videoHrefs}
        />

        <VideoPlayerModal video={activeVideo} onClose={handleCloseVideo} />
      </div>
    </section>
  );
}

function VideoCarouselUrlSync({
  items,
  sectionSlug,
  activeVideo,
  setActiveVideo,
  setIsAllVideosModalOpen,
  setCurrentPage,
}: {
  items: VideoEmbedItem[];
  sectionSlug: string;
  activeVideo: VideoEmbedItem | null;
  setActiveVideo: (v: VideoEmbedItem | null) => void;
  setIsAllVideosModalOpen: (v: boolean) => void;
  setCurrentPage: (p: number) => void;
}) {
  const searchParams = useSearchParams();
  const viewAllParam = searchParams?.get('view_all');
  const pageParam = searchParams?.get('page');
  const videoParam = searchParams?.get('video');

  useEffect(() => {
    setIsAllVideosModalOpen(viewAllParam === sectionSlug);
    setCurrentPage(parseInt(pageParam || '1', 10) || 1);
  }, [viewAllParam, pageParam, sectionSlug, setIsAllVideosModalOpen, setCurrentPage]);

  useEffect(() => {
    if (videoParam && !activeVideo) {
      const found = items.find((v) => v.id === videoParam);
      if (found) setActiveVideo(found);
    } else if (!videoParam && activeVideo) {
      setActiveVideo(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoParam, items]);

  return null;
}

