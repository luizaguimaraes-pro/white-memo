import type { IconType } from "react-icons";
import {
  HiOutlineDocumentText,
  HiOutlinePhoto,
  HiOutlineVideoCamera,
  HiOutlineBookOpen,
  HiOutlineSpeakerWave,
  HiSquare3Stack3D,
} from "react-icons/hi2";
import { MediaType } from "@/generated/prisma";

/**
 * Mapeamento exaustivo de ícones por tipo de mídia do acervo institucional.
 * Utiliza o Enum `MediaType` gerado pelo Prisma para garantir segurança em tempo de compilação.
 */
export const MEDIA_ICON_MAP = {
  [MediaType.DOCUMENTO]: HiOutlineDocumentText,
  [MediaType.IMAGEM]: HiOutlinePhoto,
  [MediaType.LIVRO]: HiOutlineBookOpen,
  [MediaType.VIDEO]: HiOutlineVideoCamera,
  [MediaType.AUDIO]: HiOutlineSpeakerWave,
  [MediaType.MULTIMIDIA]: HiSquare3Stack3D,
} as const satisfies Record<MediaType, IconType>;

/**
 * Retorna o componente de ícone correspondente ao `MediaType`.
 * Caso o tipo seja nulo ou indefinido, retorna o ícone padrão de documento (`HiOutlineDocumentText`).
 */
export function getMediaIcon(type?: MediaType | null): IconType {
  if (!type) {
    return HiOutlineDocumentText;
  }
  return MEDIA_ICON_MAP[type] ?? HiOutlineDocumentText;
}
