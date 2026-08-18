import { useState, useCallback } from 'react';
import { slugify } from '@/lib/utils/strings';

export interface UseAutoSlugReturn {
  name: string;
  slug: string;
  isCustomSlug: boolean;
  setName: (name: string) => void;
  setSlug: (slug: string) => void;
  handleNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleSlugChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/**
 * Gancho para sincronização automática do campo de slug em relação ao nome/título.
 *
 * Enquanto o usuário não personalizar o slug manualmente (ou se limpá-lo),
 * o valor do slug acompanha a digitação do nome em tempo real.
 */
export function useAutoSlug(initialName = '', initialSlug = ''): UseAutoSlugReturn {
  const [name, setNameState] = useState(initialName);
  const [slug, setSlugState] = useState(initialSlug);
  const [isCustomSlug, setIsCustomSlug] = useState(
    Boolean(initialSlug && initialSlug !== slugify(initialName))
  );

  const setName = useCallback(
    (newName: string) => {
      setNameState(newName);
      if (!isCustomSlug) {
        setSlugState(slugify(newName));
      }
    },
    [isCustomSlug]
  );

  const setSlug = useCallback(
    (newSlug: string) => {
      setSlugState(newSlug);
      // Se o usuário limpar o slug ou digitar exatamente o slugify do nome atual, volta a sincronizar
      setIsCustomSlug(Boolean(newSlug && newSlug !== slugify(name)));
    },
    [name]
  );

  const handleNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setName(e.target.value);
    },
    [setName]
  );

  const handleSlugChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSlug(e.target.value);
    },
    [setSlug]
  );

  return {
    name,
    slug,
    isCustomSlug,
    setName,
    setSlug,
    handleNameChange,
    handleSlugChange,
  };
}
