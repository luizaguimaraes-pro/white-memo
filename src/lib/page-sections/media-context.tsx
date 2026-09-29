'use client';

import { createContext, useContext } from 'react';

export interface MediaContextValue {
  mediaScope: string;
  uploadImage?: (file: File, subCategory?: string) => Promise<{ success: boolean; url?: string; fileName?: string }>;
  importImageByUrl?: (url: string, subCategory?: string) => Promise<{ success: boolean; url?: string; fileName?: string }>;
  deleteImage?: (url: string) => Promise<{ success: boolean }>;
}

export const MediaScopeContext = createContext<MediaContextValue>({
  mediaScope: 'home',
});

export function useMediaScope(): MediaContextValue {
  return useContext(MediaScopeContext);
}
