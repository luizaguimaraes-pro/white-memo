import type { LucideIcon } from "lucide-react";
import {
  FileText,
  Image as ImageIcon,
  Video,
  BookOpen,
  Volume2,
} from "lucide-react";
import { MediaType } from "@/generated/prisma";

/**
 * Mapeamento exaustivo de ícones por tipo de mídia do acervo institucional.
 * Utiliza o Enum `MediaType` gerado pelo Prisma para garantir segurança em tempo de compilação.
 */
export const MEDIA_ICON_MAP = {
  [MediaType.DOCUMENTO]: FileText,
  [MediaType.IMAGEM]: ImageIcon,
  [MediaType.LIVRO]: BookOpen,
  [MediaType.VIDEO]: Video,
  [MediaType.AUDIO]: Volume2,
} as const satisfies Record<MediaType, LucideIcon>;

/**
 * Retorna o componente de ícone correspondente ao `MediaType`.
 * Caso o tipo seja nulo ou indefinido, retorna o ícone padrão de documento (`FileText`).
 */
export function getMediaIcon(type?: MediaType | null): LucideIcon {
  if (!type) {
    return FileText;
  }
  return MEDIA_ICON_MAP[type] ?? FileText;
}
