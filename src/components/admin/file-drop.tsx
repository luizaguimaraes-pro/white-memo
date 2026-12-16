'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { formatBytes } from '@/components/admin/ui';
import { MediaType } from '@/generated/prisma';
import { isImageMedia, resolveMediaType, getMediaBadgeLabel, MEDIA_LABEL } from '@/lib/acervo';
import { UploadEngine, type UploadProgress } from '@/lib/uploads/upload-engine';
import {
  MAX_VIDEO_BYTES,
  MULTIPART_THRESHOLD,
  validateMediaFile,
  ALLOWED_MEDIA_EXTENSIONS,
  ALLOWED_MEDIA_MIME_TYPES,
} from '@/lib/schemas/media';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useBodyScrollLock } from '@/hooks/use-body-scroll-lock';
import {
  HiCheckCircle as CheckCircle2,
  HiOutlineExclamationTriangle as AlertCircle,
  HiArrowPath as Loader2,
  HiStar as Star,
  HiArrowPath as RotateCcw,
  HiClock as Clock,
  HiXMark as X,
  HiFilm as Film,
  HiDocumentText as FileText,
  HiOutlineArrowUpTray,
  HiOutlinePhoto,
  HiOutlineSpeakerWave,
  HiOutlineDocumentText,
  HiOutlineFilm,
  HiOutlineShieldCheck,
  HiOutlineCheckCircle,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import {
  LuGripVertical as GripVertical,
  LuCrosshair as Crosshair,
  LuImagePlus as ImagePlus,
} from 'react-icons/lu';
import { encodeFramingValue } from '@/lib/media/framing';
import { generatePdfThumbnailFile } from '@/lib/media/pdf-thumbnail';
import { MediaFramingModal } from '@/components/admin/media-framing-modal';
import { MediaPlaceholder } from '@/components/admin/media-placeholder';
import { VideoPlayer } from '@/components/ui/video-player';
import { getPendingStagedUploads, deleteStagedUpload } from '@/app/actions/media/get-pending-staged-uploads';
import { prepareImage, ImagePrepError, isHeicFile, PREPARABLE_ACCEPT } from '@/lib/admin/image-prep';
import { toast } from 'sonner';

export const UPLOAD_STATUS = {
  PENDING: 'pending',
  QUEUED: 'queued',
  UPLOADING: 'uploading',
  SUCCESS: 'success',
  ERROR: 'error',
} as const;
export type UploadStatus = (typeof UPLOAD_STATUS)[keyof typeof UPLOAD_STATUS];

export const FIT_MODES = {
  COVER: 'cover',
  CONTAIN: 'contain',
} as const;
export type FitMode = (typeof FIT_MODES)[keyof typeof FIT_MODES];

export const UPLOAD_CATEGORY_SPEC = {
  DOCUMENTOS: 'DOCUMENTOS',
  FOTOGRAFIAS: 'FOTOGRAFIAS',
  GRAVACOES: 'GRAVACOES',
  VIDEOS: 'VIDEOS',
} as const;
export type UploadCategorySpec = (typeof UPLOAD_CATEGORY_SPEC)[keyof typeof UPLOAD_CATEGORY_SPEC];

export interface UploadSpecification {
  readonly id: UploadCategorySpec;
  readonly title: string;
  readonly formats: string;
  readonly maxLimit: string;
  readonly icon: React.ComponentType<{ className?: string }>;
  readonly isHeavyMedia?: boolean;
}

export interface Chosen {
  readonly id: string;
  readonly file: File;
  readonly fileSize?: number;
  readonly coverFile?: File | null;
  readonly coverPreviewUrl?: string | null;
  readonly caption: string;
  readonly progress: number;
  readonly status: UploadStatus;
  /** Chave no S3 para uploads diretos via pre-signed URL. */
  readonly fileKey?: string;
  /** Se true, o arquivo foi enviado diretamente ao storage. */
  readonly isDirectUpload?: boolean;
  /** Velocidade de upload em bytes/segundo. */
  readonly uploadSpeed?: number;
  /** Tempo estimado restante em segundos. */
  readonly etaSeconds?: number;
  /** Posição na fila de upload (0 = ativo). */
  readonly queuePosition?: number;
  /** Total de chunks para multipart upload. */
  readonly chunksTotal?: number;
  /** Chunks completados. */
  readonly chunksCompleted?: number;
  /** Retentativas acumuladas. */
  readonly retryCount?: number;
  /** Mensagem de erro. */
  readonly errorMessage?: string;
  readonly focalPoint: { readonly x: number; readonly y: number };
  readonly fitMode: FitMode;
}

export interface PendingUploadEntry {
  readonly id: string;
  readonly tempId: string;
  readonly file: File;
  readonly previewUrl: string | null;
  readonly caption: string;
  readonly focalPoint: { readonly x: number; readonly y: number };
  readonly fitMode: FitMode;
}

export interface FileDropExternalActions {
  readonly addFiles: (files: FileList | File[]) => void;
  readonly removeFileByTempId: (tempId: string) => void;
  readonly updateCaptionByTempId: (tempId: string, caption: string) => void;
  readonly updateFramingByTempId: (tempId: string, focalPoint: { x: number; y: number }, fitMode: FitMode) => void;
  readonly openPicker: () => void;
}

export interface FileDropProps {
  readonly name: string;
  readonly accept?: string;
  readonly maxBytes: number;
  readonly captionName?: string;
  readonly hasExistingFiles?: boolean;
  readonly coverName?: string;
  /** Quando true, oculta a fila separada abaixo do dropzone para unificar diretamente no MediaList. */
  readonly hideQueueList?: boolean;
  /** Modo enxuto sem os 4 blocos grandes de especificações técnicas (ideal para formulários simplificados). */
  readonly compact?: boolean;
  /** Quando true, não seleciona automaticamente o 1º arquivo de imagem como capaArquivo. */
  readonly disableAutoCover?: boolean;
  /** Quando true, oculta a caixa visual de dropzone (mantendo inputs no DOM para envio do formulário). */
  readonly hideDropzone?: boolean;
  readonly onPendingEntriesChange?: (entries: PendingUploadEntry[]) => void;
  readonly onRegisterActions?: (actions: FileDropExternalActions) => void;
  /** Arquivos com legendas restaurados do rascunho. */
  readonly initialFiles?: Array<{
    readonly file: File;
    readonly caption?: string;
    readonly coverFile?: File | null;
    readonly focalPoint?: { readonly x: number; readonly y: number };
    readonly fitMode?: FitMode;
  }>;
}

function SyncedNewDocCoverInput({ name, file }: { name: string; file: File }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    if (!input || typeof DataTransfer === 'undefined') return;
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
    } catch {
      // Ambiente sem suporte completo a DataTransfer (ex.: jsdom)
    }
  }, [file]);

  return <input ref={inputRef} type="file" name={name} className="sr-only" tabIndex={-1} aria-hidden="true" readOnly />;
}

export function FileDrop({
  name,
  accept,
  maxBytes,
  captionName,
  hasExistingFiles = false,
  coverName = 'capaArquivo',
  hideQueueList = false,
  compact = false,
  disableAutoCover = false,
  hideDropzone = false,
  onPendingEntriesChange,
  onRegisterActions,
  initialFiles,
}: FileDropProps): React.JSX.Element {
  const inputRef = useRef<HTMLInputElement>(null);
  const computedAccept = useMemo(() => {
    const base = accept ?? `${ALLOWED_MEDIA_MIME_TYPES.join(',')},${ALLOWED_MEDIA_EXTENSIONS.join(',')}`;
    return base.toLowerCase().includes('.heic') ? base : `${base},${PREPARABLE_ACCEPT}`;
  }, [accept]);

  const uploadSpecifications: readonly UploadSpecification[] = useMemo(
    () => [
      {
        id: UPLOAD_CATEGORY_SPEC.DOCUMENTOS,
        title: 'Documentos',
        formats: 'PDF, DOCX, TXT',
        maxLimit: `Até ${Math.round(maxBytes / 1024 / 1024)} MB`,
        icon: HiOutlineDocumentText,
      },
      {
        id: UPLOAD_CATEGORY_SPEC.FOTOGRAFIAS,
        title: 'Fotografias',
        formats: 'JPG, PNG, WEBP, HEIC',
        maxLimit: `Até ${Math.round(maxBytes / 1024 / 1024)} MB`,
        icon: HiOutlinePhoto,
      },
      {
        id: UPLOAD_CATEGORY_SPEC.GRAVACOES,
        title: 'Gravações',
        formats: 'MP3, WAV, OGG',
        maxLimit: `Até ${Math.round(maxBytes / 1024 / 1024)} MB`,
        icon: HiOutlineSpeakerWave,
      },
      {
        id: UPLOAD_CATEGORY_SPEC.VIDEOS,
        title: 'Vídeos',
        formats: 'MP4, MOV, MKV',
        maxLimit: `Até ${Math.round(MAX_VIDEO_BYTES / 1024 / 1024 / 1024)} GB`,
        icon: HiOutlineFilm,
        isHeavyMedia: true,
      },
    ],
    [maxBytes]
  );
  const [files, setFiles] = useState<Chosen[]>(() => {
    if (!initialFiles?.length) return [];
    return initialFiles.map((item, idx) => ({
      id: `arquivo-${idx}`,
      file: item.file,
      caption: item.caption ?? '',
      coverFile: item.coverFile ?? null,
      coverPreviewUrl: item.coverFile ? URL.createObjectURL(item.coverFile) : null,
      progress: 100,
      status: 'success',
      focalPoint: item.focalPoint ?? { x: 50, y: 50 },
      fitMode: item.fitMode ?? 'cover',
    }));
  });
  const [dragging, setDragging] = useState(false);
  const dragCounterRef = useRef(0);
  const [selectedCoverIndex, setSelectedCoverIndex] = useState<number | null>(() => {
    if (!initialFiles?.length || hasExistingFiles) return null;
    const firstImgIdx = initialFiles.findIndex(
      (f) => isImageMedia(f.file.type, f.file.name) || !!f.coverFile,
    );
    return firstImgIdx !== -1 ? firstImgIdx : null;
  });
  const [activeFramingId, setActiveFramingId] = useState<string | null>(null);
  const [restoredCount, setRestoredCount] = useState(0);

  // Sincroniza e recupera automaticamente uploads que já estão no storage
  useEffect(() => {
    let active = true;

    async function syncStaged() {
      try {
        const pending = await getPendingStagedUploads();
        if (!active || !pending || pending.length === 0) return;

        let addedCount = 0;

        setFiles((current) => {
          const existingKeys = new Set(current.map((f) => f.fileKey).filter(Boolean));
          const existingNames = new Set(current.map((f) => f.file.name));
          const toAdd: Chosen[] = [];

          for (const item of pending) {
            if (!existingKeys.has(item.fileKey) && !existingNames.has(item.fileName)) {
              toAdd.push({
                id: `staged-${item.fileKey.replace(/[^a-zA-Z0-9]/g, '_')}`,
                file: new File([], item.fileName, { type: item.fileType }),
                fileSize: item.fileSize,
                caption: '',
                progress: 100,
                status: 'success',
                isDirectUpload: true,
                fileKey: item.fileKey,
                focalPoint: { x: 50, y: 50 },
                fitMode: 'cover',
              });
            }
          }

          if (toAdd.length === 0) return current;
          addedCount = toAdd.length;
          return [...current, ...toAdd];
        });

        if (active) {
          setTimeout(() => {
            if (!active || addedCount === 0) return;
            setRestoredCount(addedCount);
            toast.success(
              `${addedCount} vídeo(s) recuperado(s) do storage e pronto(s) para salvar!`,
              {
                id: 'staged-restore-toast',
                duration: 5000,
              }
            );
          }, 50);
        }
      } catch {
        // Ignora silenciosamente se houver falha de rede
      }
    }

    void syncStaged();

    return () => {
      active = false;
    };
  }, []);

  const nextId = useRef(initialFiles?.length ?? 0);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function updateFile(id: string, partial: Partial<Chosen>) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...partial } : f)));
  }

  // Instância singleton do UploadEngine (persiste entre re-renders)
  const [engine] = useState(() => new UploadEngine());

  // Subscrever ao progresso do engine
  useEffect(() => {
    const unsubscribe = engine.onProgress((progress: UploadProgress) => {
      setFiles((prev) =>
        prev.map((f) => {
          if (f.id !== progress.id) return f;
          return {
            ...f,
            status: progress.status === UPLOAD_STATUS.QUEUED ? UPLOAD_STATUS.QUEUED : progress.status,
            progress: progress.progress,
            uploadSpeed: progress.speed,
            etaSeconds: progress.etaSeconds,
            queuePosition: progress.queuePosition,
            chunksTotal: progress.chunksTotal,
            chunksCompleted: progress.chunksCompleted,
            retryCount: progress.retryCount,
            fileKey: progress.fileKey ?? f.fileKey,
            isDirectUpload: progress.chunksTotal > 0,
            errorMessage: progress.errorMessage,
          };
        })
      );
    });
    return unsubscribe;
  }, [engine]);

  /**
   * Inicia o upload de um arquivo.
   * - Arquivos < 25 MB: marcados como 'success' (multipart form no submit).
   * - Arquivos ≥ 25 MB: enviados ao UploadEngine (fila + multipart S3).
   */
  const uploadFile = useCallback((chosenId: string, file: File) => {
    if (file.size < MULTIPART_THRESHOLD) {
      updateFile(chosenId, { status: 'success', progress: 100, isDirectUpload: false });
      return;
    }
    engine.enqueue(chosenId, file);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  const appendValidatedFiles = useCallback(
    (readyFiles: File[], customSuccessMessage?: string) => {
      if (readyFiles.length === 0) return;

      const newFiles: Chosen[] = readyFiles.map((file) => ({
        id: `arquivo-${nextId.current++}`,
        file,
        caption: '',
        progress: 0,
        status: 'pending',
        focalPoint: { x: 50, y: 50 },
        fitMode: 'cover',
      }));

      setFiles((prev) => {
        const updated = [...prev, ...newFiles];
        if (!disableAutoCover && selectedCoverIndex === null && !hasExistingFiles) {
          const firstFile = updated[0];
          if (firstFile && (isImageMedia(firstFile.file.type, firstFile.file.name) || !!firstFile.coverPreviewUrl)) {
            setSelectedCoverIndex(0);
          }
        }
        return updated;
      });

      toast.success(
        customSuccessMessage ??
          `${newFiles.length} ${newFiles.length === 1 ? 'arquivo anexado com sucesso' : 'arquivos anexados com sucesso'}.`,
      );

      newFiles.forEach((f) => {
        uploadFile(f.id, f.file);

        const isPdfFile =
          f.file.type === 'application/pdf' || f.file.name.toLowerCase().endsWith('.pdf');
        if (isPdfFile && f.file.size > 0) {
          void generatePdfThumbnailFile(f.file, f.file.name).then((thumb) => {
            if (!thumb) return;
            setFiles((prev) => {
              const idx = prev.findIndex((item) => item.id === f.id);
              if (idx === -1 || prev[idx].coverFile) return prev;
              const next = [...prev];
              next[idx] = {
                ...next[idx],
                coverFile: thumb.file,
                coverPreviewUrl: thumb.previewUrl,
              };
              if (!hasExistingFiles) {
                setSelectedCoverIndex((curr) => (curr === null ? idx : curr));
              }
              return next;
            });
          });
        }
      });
    },
    [disableAutoCover, hasExistingFiles, selectedCoverIndex, uploadFile],
  );

  function add(incoming: FileList | File[] | null) {
    if (!incoming) return;
    const incomingArray = Array.isArray(incoming) ? incoming : Array.from(incoming);
    if (incomingArray.length === 0) return;

    const existing = new Set(files.map((c) => `${c.file.name}:${c.file.size}`));
    const readyFiles: File[] = [];
    const heicQueue: File[] = [];
    let duplicateCount = 0;

    for (const file of incomingArray) {
      if (existing.has(`${file.name}:${file.size}`)) {
        duplicateCount++;
        continue;
      }

      if (isHeicFile(file)) {
        const validation = validateMediaFile(
          file,
          Math.max(maxBytes, 100 * 1024 * 1024),
          MAX_VIDEO_BYTES,
        );
        if (!validation.valid) {
          toast.error(validation.message, { duration: 6000 });
          continue;
        }
        heicQueue.push(file);
        continue;
      }

      const validation = validateMediaFile(file, maxBytes, MAX_VIDEO_BYTES);
      if (!validation.valid) {
        toast.error(validation.message, { duration: 6000 });
        continue;
      }

      readyFiles.push(file);
    }

    if (duplicateCount > 0) {
      toast.info(
        `${duplicateCount} ${duplicateCount === 1 ? 'arquivo já adicionado à lista' : 'arquivos já adicionados à lista'}.`,
      );
    }

    if (readyFiles.length > 0) {
      appendValidatedFiles(readyFiles);
    }

    if (heicQueue.length > 0) {
      const loadingId = toast.loading(
        heicQueue.length === 1
          ? `Convertendo "${heicQueue[0].name}" (HEIC → JPEG)...`
          : `Convertendo ${heicQueue.length} fotos HEIC para JPEG...`,
      );
      void (async () => {
        const convertedFiles: File[] = [];
        for (const heicFile of heicQueue) {
          try {
            const prepared = await prepareImage(heicFile, { maxBytes });
            convertedFiles.push(prepared.file);
          } catch (err) {
            const msg =
              err instanceof ImagePrepError
                ? err.message
                : `Não foi possível converter "${heicFile.name}" (HEIC). Exporte como JPEG e tente novamente.`;
            toast.error(msg, { duration: 6000 });
          }
        }
        toast.dismiss(loadingId);
        if (convertedFiles.length > 0) {
          appendValidatedFiles(
            convertedFiles,
            convertedFiles.length === 1
              ? 'Foto HEIC convertida para JPEG e anexada com sucesso.'
              : `${convertedFiles.length} fotos HEIC convertidas para JPEG e anexadas com sucesso.`,
          );
        }
      })();
    }
  }

  const handlePaste = useCallback(
    (event: React.ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
          const file = items[i].getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        event.preventDefault();
        add(pastedFiles);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [files, hasExistingFiles, maxBytes]
  );

  const handleDragEnter = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current += 1;
    if (event.dataTransfer.items && event.dataTransfer.items.length > 0) {
      setDragging(true);
    }
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setDragging(false);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    dragCounterRef.current = 0;
    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      add(event.dataTransfer.files);
    }
  };

  function handleDragEnd(event: DragEndEvent) {
    document.documentElement.removeAttribute('data-dragging');
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = files.findIndex((f) => f.id === active.id);
      const newIndex = files.findIndex((f) => f.id === over.id);
      setFiles((prev) => arrayMove(prev, oldIndex, newIndex));
      if (selectedCoverIndex === oldIndex) {
        setSelectedCoverIndex(newIndex);
      }
    }
  }

  function setCaption(id: string, caption: string) {
    updateFile(id, { caption });
  }

  function handleSetDocumentCover(id: string, coverFile: File) {
    const applyCover = (readyCover: File) => {
      const coverPreviewUrl = URL.createObjectURL(readyCover);
      updateFile(id, { coverFile: readyCover, coverPreviewUrl });
      const idx = files.findIndex((f) => f.id === id);
      if (idx !== -1) {
        setSelectedCoverIndex(idx);
      }
    };

    if (isHeicFile(coverFile)) {
      const toastId = toast.loading('Convertendo capa HEIC para JPEG...');
      void prepareImage(coverFile, { maxBytes })
        .then((prepared) => {
          toast.dismiss(toastId);
          applyCover(prepared.file);
        })
        .catch((err) => {
          toast.error(
            err instanceof ImagePrepError ? err.message : 'Não foi possível converter a capa HEIC.',
            { id: toastId },
          );
        });
      return;
    }

    applyCover(coverFile);
  }

  function handleRemoveDocumentCover(id: string) {
    updateFile(id, { coverFile: null, coverPreviewUrl: null });
  }

  function handleSaveFraming(id: string, focalPoint: { x: number; y: number }, fitMode: FitMode) {
    updateFile(id, { focalPoint, fitMode });
  }

  const isInitialMount = useRef(true);
  const isSyncingInputRef = useRef(false);
  const prevMultipartSignatureRef = useRef<string | null>(null);

  // Sincroniza os arquivos selecionados com o input file HTML apenas quando a lista/ordem muda
  useEffect(() => {
    if (!inputRef.current || typeof DataTransfer === 'undefined') return;
    const multipartFiles = files.filter((f) => !f.isDirectUpload && f.file.size > 0);
    const signature = multipartFiles.map((f) => f.id).join('|');
    if (prevMultipartSignatureRef.current === signature) return;
    prevMultipartSignatureRef.current = signature;

    const dt = new DataTransfer();
    multipartFiles.forEach((f) => dt.items.add(f.file));
    inputRef.current.files = dt.files;
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    isSyncingInputRef.current = true;
    try {
      inputRef.current.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      isSyncingInputRef.current = false;
    }
  }, [files]);

  const previewUrlMapRef = useRef<Map<string, string>>(new Map());
  const tempIdToInternalIdRef = useRef<Map<string, string>>(new Map());

  const pendingEntries: PendingUploadEntry[] = useMemo(() => {
    let multipartIndex = 0;
    const nextTempMap = new Map<string, string>();
    const entries = files.map((chosen) => {
      const tempId = !chosen.isDirectUpload && chosen.file.size > 0
        ? `novo:${multipartIndex++}`
        : `staged:${chosen.id}`;
      nextTempMap.set(tempId, chosen.id);

      let previewUrl: string | null = chosen.coverPreviewUrl ?? null;
      if (!previewUrl && isImageMedia(chosen.file.type, chosen.file.name)) {
        const cached = previewUrlMapRef.current.get(chosen.id);
        if (cached) {
          previewUrl = cached;
        } else if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          previewUrl = URL.createObjectURL(chosen.file);
          previewUrlMapRef.current.set(chosen.id, previewUrl);
        }
      }

      return {
        id: chosen.id,
        tempId,
        file: chosen.file,
        previewUrl,
        caption: chosen.caption,
        focalPoint: chosen.focalPoint,
        fitMode: chosen.fitMode,
      };
    });
    tempIdToInternalIdRef.current = nextTempMap;
    return entries;
  }, [files]);

  useEffect(() => {
    onPendingEntriesChange?.(pendingEntries);
  }, [pendingEntries, onPendingEntriesChange]);

  useEffect(() => {
    if (!onRegisterActions) return;
    onRegisterActions({
      addFiles: (incoming) => add(incoming),
      removeFileByTempId: (tempId) => {
        const internalId = tempIdToInternalIdRef.current.get(tempId);
        if (internalId) remove(internalId);
      },
      updateCaptionByTempId: (tempId, caption) => {
        const internalId = tempIdToInternalIdRef.current.get(tempId);
        if (internalId) setCaption(internalId, caption);
      },
      updateFramingByTempId: (tempId, focalPoint, fitMode) => {
        const internalId = tempIdToInternalIdRef.current.get(tempId);
        if (internalId) handleSaveFraming(internalId, focalPoint, fitMode);
      },
      openPicker: () => {
        inputRef.current?.click();
      },
    });
  });

  function remove(id: string) {
    // Cancelar upload no engine se em andamento
    engine.cancel(id);

    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.fileKey?.startsWith('uploads/tmp/')) {
        void deleteStagedUpload(target.fileKey);
      }
      const idx = prev.findIndex((f) => f.id === id);
      const next = prev.filter((f) => f.id !== id);
      if (selectedCoverIndex === idx) {
        const firstImgIdx = next.findIndex(
          (f) => isImageMedia(f.file.type, f.file.name) || !!f.coverPreviewUrl,
        );
        setSelectedCoverIndex(firstImgIdx !== -1 && !hasExistingFiles ? firstImgIdx : null);
      } else if (selectedCoverIndex !== null && selectedCoverIndex > idx) {
        setSelectedCoverIndex(selectedCoverIndex - 1);
      }
      return next;
    });
  }

  const activeFramingChosen = files.find((f) => f.id === activeFramingId);
  const [loadedFraming, setLoadedFraming] = useState<{ id: string; url: string } | null>(null);

  const activeFramingUrl = !activeFramingChosen
    ? null
    : activeFramingChosen.coverPreviewUrl
      ? activeFramingChosen.coverPreviewUrl
      : activeFramingChosen.file.type.startsWith('image/') &&
          loadedFraming?.id === activeFramingChosen.id
        ? loadedFraming.url
        : null;

  useEffect(() => {
    if (
      !activeFramingChosen ||
      activeFramingChosen.coverPreviewUrl ||
      !activeFramingChosen.file.type.startsWith('image/')
    ) {
      return;
    }

    let active = true;
    const reader = new FileReader();
    reader.onload = () => {
      if (active && typeof reader.result === 'string') {
        setLoadedFraming({ id: activeFramingChosen.id, url: reader.result });
      }
    };
    reader.readAsDataURL(activeFramingChosen.file);

    return () => {
      active = false;
    };
  }, [activeFramingChosen]);

  const fileDropContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={fileDropContainerRef} className="flex flex-col gap-4">
      {/* Campos escondidos de enquadramento enviados junto com o form */}
      {files.map((chosen) => (
        <input
          key={`framing-${chosen.id}`}
          type="hidden"
          name="framing"
          value={encodeFramingValue(chosen.focalPoint, chosen.fitMode)}
        />
      ))}

      {/* Legendas de todos os novos arquivos para envio no formulário */}
      {captionName &&
        files.map((chosen) => (
          <input
            key={`caption-root-${chosen.id}`}
            type="hidden"
            name={captionName}
            value={chosen.caption}
          />
        ))}

      {/* Metadados de uploads diretos (vídeos grandes enviados ao S3 em segundo plano) */}
      {files
        .map((chosen, index) => ({ chosen, index }))
        .filter(({ chosen }) => chosen.isDirectUpload && chosen.status === UPLOAD_STATUS.SUCCESS && chosen.fileKey)
        .map(({ chosen, index }) => (
          <input
            key={`staged-${chosen.id}`}
            type="hidden"
            name="stagedUpload"
            value={JSON.stringify({
              tempId: chosen.id,
              fileKey: chosen.fileKey,
              fileName: chosen.file.name,
              fileType: chosen.file.type,
              fileSize: chosen.fileSize ?? chosen.file.size,
              caption: chosen.caption || undefined,
              index,
            })}
          />
        ))}

      {/* Capas geradas/selecionadas para novos documentos (funciona inclusive com hideQueueList) */}
      {(() => {
        let multipartIdx = 0;
        return files.map((chosen, index) => {
          const fieldIndex = !chosen.isDirectUpload && chosen.file.size > 0 ? multipartIdx++ : index;
          if (!chosen.coverFile) return null;
          return (
            <SyncedNewDocCoverInput
              key={`new-doc-cover-root-${chosen.id}`}
              name={`capaNovoArquivo:${fieldIndex}`}
              file={chosen.coverFile}
            />
          );
        });
      })()}

      {/* Identificador da capa selecionada para novo arquivo (indexado) */}
      {!disableAutoCover && selectedCoverIndex !== null && (
        <input type="hidden" name={coverName} value={`novo:${selectedCoverIndex}`} />
      )}

      {/* Banner informativo de restauração do storage */}
      {restoredCount > 0 && (
        <div className="flex items-center justify-between rounded-card border border-action/40 bg-action/5 p-3.5 text-xs text-ink shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="size-4 text-action shrink-0" />
            <span>
              <strong>{restoredCount} vídeo(s)</strong> enviados anteriormente foram recuperados do storage e estão prontos para salvar!
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRestoredCount(0)}
            className="text-ink-muted hover:text-ink text-xs underline cursor-pointer"
          >
            Dispensar
          </button>
        </div>
      )}

      {/* Drag & Drop Area */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Área de envio de arquivos. Arraste arquivos aqui ou clique para selecionar do computador."
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onPaste={handlePaste}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onClick={(event) => {
          if (event.target === inputRef.current) return;
          inputRef.current?.click();
        }}
        className={cn(
          'group relative flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed p-5 sm:p-7 md:p-9 transition-all duration-200 cursor-pointer select-none',
          dragging
            ? 'border-action bg-action/[0.06] ring-4 ring-action/20 scale-[1.01] shadow-md'
            : 'border-line-subtle bg-surface-1/40 hover:border-action/50 hover:bg-surface-1/80 hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action',
          hideDropzone && 'hidden'
        )}
      >
        <div
          className={cn(
            'mb-4 flex size-12 sm:size-14 items-center justify-center rounded-2xl transition-all duration-300',
            dragging
              ? 'bg-action text-white scale-110 shadow-md animate-bounce'
              : 'bg-action/10 text-action border border-action/20 shadow-2xs group-hover:scale-105 group-hover:bg-action/15'
          )}
        >
          <HiOutlineArrowUpTray className="size-6 sm:size-7 stroke-[2.2]" />
        </div>

        <div className="space-y-1.5 max-w-lg pointer-events-none px-2">
          <p className="text-sm sm:text-base font-bold tracking-tight text-ink">
            {dragging ? (
              <span className="text-action font-extrabold animate-pulse">
                Solte os arquivos para anexar agora
              </span>
            ) : (
              <span>Arraste os arquivos ou escolha do computador</span>
            )}
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            {dragging
              ? 'Libere os arquivos para carregá-los automaticamente no acervo'
              : 'Clique em qualquer ponto deste bloco para navegar pelos arquivos ou arraste-os para cá (aceita colar com Ctrl+V)'}
          </p>
        </div>

        {!dragging && (
          <div className="mt-4 flex items-center justify-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-xl bg-action px-3.5 py-2 sm:px-4 text-xs font-semibold text-white shadow-2xs transition-transform group-hover:bg-action/90 group-hover:scale-[1.02] group-active:scale-[0.98]">
              <HiOutlineArrowUpTray className="size-3.5 stroke-[2.5]" />
              <span>Selecionar do computador</span>
            </span>
          </div>
        )}

        {/* ── Especificações de Formatos, Cotas e Segurança (Totalmente Responsivo) ── */}
        {compact ? (
          <p className="mt-4 text-[11px] text-ink-muted pointer-events-none">
            Formatos aceitos: Fotos (JPG, PNG, WebP, HEIC) · Documentos e Livros (PDF) · Áudios (MP3, WAV) · Vídeos locais (MP4, MOV)
          </p>
        ) : (
          <div className="@container mt-6 w-full max-w-2xl pt-5 border-t border-line-subtle/80 pointer-events-none">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 @[320px]:grid-cols-2 @[580px]:grid-cols-4 gap-2 sm:gap-2.5 text-left">
              {uploadSpecifications.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.id}
                    className="rounded-xl border border-line-subtle bg-surface-2/60 p-2.5 sm:p-3 flex flex-col justify-between transition-colors group-hover:border-line group-hover:bg-surface-2/80 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-ink min-w-0">
                        <div className="p-1 rounded-md bg-action/10 text-action shrink-0">
                          <Icon className="size-3.5" />
                        </div>
                        <span className="truncate">{spec.title}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted font-mono leading-tight truncate">
                        {spec.formats}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center">
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-0.5 text-[10px] whitespace-nowrap border',
                          spec.isHeavyMedia
                            ? 'bg-action/10 font-semibold text-action border-action/20'
                            : 'bg-surface-1 font-medium text-ink-muted border-line-subtle'
                        )}
                      >
                        {spec.maxLimit}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Barra de Segurança e Validação */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] text-ink-muted text-center">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <HiOutlineShieldCheck className="size-3.5 text-action shrink-0" />
                <span>Proteção ativa contra arquivos executáveis e scripts</span>
              </span>
              <span className="hidden @[480px]:inline text-line-subtle">•</span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <HiOutlineCheckCircle className="size-3.5 text-action shrink-0" />
                <span>Uploads resilientes em partes (Multipart S3)</span>
              </span>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          name={name}
          multiple
          accept={computedAccept}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => {
            if (isSyncingInputRef.current) return;
            add(event.target.files);
          }}
          className="sr-only"
        />
      </div>

      {!hideQueueList && files.length > 0 && (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          autoScroll={{ threshold: { x: 0.2, y: 0.3 }, acceleration: 28, interval: 5 }}
          onDragStart={() => document.documentElement.setAttribute('data-dragging', 'true')}
          onDragCancel={() => document.documentElement.removeAttribute('data-dragging')}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={files.map((f) => f.id)} strategy={verticalListSortingStrategy}>
            <ul
              data-testid="file-drop-scroll"
              className={
                files.length > 16
                  ? 'flex flex-col gap-2 max-h-[540px] overflow-y-auto overscroll-contain pr-1.5 pb-1 scrollbar-thin'
                  : 'flex flex-col gap-2'
              }
            >
              {files.map((chosen, index) => (
                <SortableFile
                  key={chosen.id}
                  id={chosen.id}
                  index={index}
                  chosen={chosen}
                  isCover={selectedCoverIndex === index}
                  onSetCover={() => setSelectedCoverIndex(index)}
                  onSetDocumentCover={(f) => handleSetDocumentCover(chosen.id, f)}
                  onRemoveDocumentCover={() => handleRemoveDocumentCover(chosen.id)}
                  onOpenFraming={() => setActiveFramingId(chosen.id)}
                  captionName={captionName}
                  onCaptionChange={(c) => setCaption(chosen.id, c)}
                  onRemove={() => remove(chosen.id)}
                  onRetry={() => engine.retry(chosen.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {/* Modal de Ajuste de Área de Foco para novos arquivos */}
      {activeFramingChosen && activeFramingUrl && (
        <MediaFramingModal
          isOpen={true}
          onClose={() => setActiveFramingId(null)}
          imageUrl={activeFramingUrl}
          fileName={activeFramingChosen.file.name}
          initialFocalPoint={activeFramingChosen.focalPoint}
          initialFitMode={activeFramingChosen.fitMode}
          onSave={(focalPoint, fitMode) => handleSaveFraming(activeFramingChosen.id, focalPoint, fitMode)}
        />
      )}
    </div>
  );
}

function SortableFile({
  id,
  index,
  chosen,
  isCover,
  onSetCover,
  onSetDocumentCover,
  onRemoveDocumentCover,
  onOpenFraming,
  captionName,
  onCaptionChange,
  onRemove,
  onRetry,
}: {
  id: string;
  index: number;
  chosen: Chosen;
  isCover: boolean;
  onSetCover: () => void;
  onSetDocumentCover: (file: File) => void;
  onRemoveDocumentCover: () => void;
  onOpenFraming: () => void;
  captionName?: string;
  onCaptionChange: (c: string) => void;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    transition: {
      duration: 150,
      easing: 'cubic-bezier(0.25, 1, 0.5, 1)',
    },
  });
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!coverInputRef.current || typeof DataTransfer === 'undefined') return;
    const dt = new DataTransfer();
    if (chosen.coverFile && chosen.coverFile.size > 0) {
      dt.items.add(chosen.coverFile);
    }
    coverInputRef.current.files = dt.files;
  }, [chosen.coverFile]);

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
  };

  const isDirectImage = isImageMedia(chosen.file.type, chosen.file.name);
  const hasVisualCover = isDirectImage || !!chosen.coverPreviewUrl;

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex flex-col gap-2.5 rounded-lg border p-3.5 ${
        isDragging
          ? 'z-30 will-change-transform border-action bg-raised shadow-xl ring-2 ring-action transition-none'
          : isCover
          ? 'transition-colors border-action/40 bg-action/[0.02] shadow-2xs'
          : 'transition-colors border-line-subtle bg-raised hover:border-line'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="cursor-grab touch-none text-ink-muted hover:text-ink active:cursor-grabbing p-1 rounded-sm hover:bg-surface-2-hover"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>
        <Preview
          file={chosen.file}
          fileKey={chosen.fileKey}
          fileSize={chosen.fileSize}
          customCoverUrl={chosen.coverPreviewUrl}
          framing={{ focalPoint: chosen.focalPoint, fitMode: chosen.fitMode }}
        />

        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <span className="truncate text-sm font-semibold text-ink">{chosen.file.name}</span>

          {/* Feedback Visual de Estado */}
          <div className="flex items-center gap-2 mt-0.5">
            {chosen.status === UPLOAD_STATUS.QUEUED && (
              <>
                <Clock size={12} className="text-ink-muted" />
                <span className="text-xs text-ink-muted font-medium">
                  Na fila{chosen.queuePosition ? ` (º${chosen.queuePosition})` : ''}
                </span>
              </>
            )}
            {chosen.status === UPLOAD_STATUS.UPLOADING && (
              <>
                <Loader2 size={12} className="animate-spin text-ink-muted" />
                <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-main transition-all duration-300"
                    style={{ width: `${chosen.progress}%` }}
                  />
                </div>
                <span className="text-[10px] text-ink-muted w-8 tabular-nums">{chosen.progress}%</span>
                {chosen.chunksTotal && chosen.chunksTotal > 1 && (
                  <span className="text-[10px] text-ink-muted tabular-nums">
                    {chosen.chunksCompleted ?? 0}/{chosen.chunksTotal}
                  </span>
                )}
                {chosen.uploadSpeed !== undefined && chosen.uploadSpeed > 0 && (
                  <span className="text-[10px] text-ink-muted">
                    {chosen.uploadSpeed > 1024 * 1024
                      ? `${(chosen.uploadSpeed / 1024 / 1024).toFixed(1)} MB/s`
                      : `${Math.round(chosen.uploadSpeed / 1024)} KB/s`}
                  </span>
                )}
                {chosen.etaSeconds !== undefined && chosen.etaSeconds > 0 && (
                  <span className="text-[10px] text-ink-muted">
                    ~{chosen.etaSeconds >= 60
                      ? `${Math.round(chosen.etaSeconds / 60)} min`
                      : `${chosen.etaSeconds}s`}
                  </span>
                )}
                {chosen.retryCount !== undefined && chosen.retryCount > 0 && (
                  <span className="text-[10px] text-warning-ink" title="Chunks re-tentados">
                    ⚠ {chosen.retryCount}×
                  </span>
                )}
              </>
            )}
            {chosen.status === UPLOAD_STATUS.SUCCESS && (
              <>
                <CheckCircle2 size={12} className="text-success-ink" />
                <span className="text-xs text-success-ink font-medium">
                  {chosen.isDirectUpload ? 'Enviado ao storage' : 'Pronto para envio'}
                </span>
              </>
            )}
            {chosen.status === UPLOAD_STATUS.ERROR && (
              <>
                <AlertCircle size={12} className="text-danger-ink" />
                <span className="text-xs text-danger-ink">
                  {chosen.errorMessage ?? 'Falha no upload'}
                </span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex items-center gap-1 rounded-pill border border-line bg-page px-2 py-0.5 text-[10px] font-semibold text-ink-muted hover:border-action hover:text-action transition-all cursor-pointer"
                >
                  <RotateCcw size={10} />
                  Tentar novamente
                </button>
              </>
            )}
          </div>
        </div>

        <span className="shrink-0 text-xs text-ink-muted tabular-nums">
          {formatBytes(chosen.fileSize ?? chosen.file.size)}
        </span>

        {/* Ações de Imagem: Foco e Capa */}
        <div className="flex items-center gap-2 shrink-0">
          {hasVisualCover && (
            <button
              type="button"
              onClick={onOpenFraming}
              title="Ajustar área de visualização e ponto focal"
              className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-2 hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs"
            >
              <Crosshair size={13} className="text-action" />
              <span>Área de foco</span>
            </button>
          )}

          {hasVisualCover ? (
            isCover ? (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-action px-2.5 py-1 text-xs font-bold text-on-action shadow-xs animate-in fade-in-50 duration-150">
                <Star size={12} className="fill-current" />
                <span>Capa</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onSetCover}
                className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-page px-2.5 py-1 text-xs font-semibold text-ink-muted hover:border-action hover:text-action hover:bg-surface-2-hover transition-all cursor-pointer shadow-2xs"
              >
                <Star size={12} />
                <span>Definir como capa</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-pill border border-action/30 bg-action/5 hover:bg-action/10 px-2.5 py-1 text-xs font-semibold text-action transition-all cursor-pointer shadow-2xs"
              title={`Adicionar imagem de capa para ${chosen.file.name}`}
            >
              <ImagePlus size={12} />
              <span>Definir capa</span>
            </button>
          )}

          {!isDirectImage && chosen.coverPreviewUrl && (
            <button
              type="button"
              onClick={onRemoveDocumentCover}
              className="text-xs text-ink-muted hover:text-danger-ink underline cursor-pointer"
            >
              Remover capa
            </button>
          )}

          <button
            type="button"
            onClick={onRemove}
            className="shrink-0 rounded-sm px-2 py-1 text-xs font-semibold text-danger-ink hover:bg-danger cursor-pointer transition-colors"
          >
            Remover
          </button>
        </div>
      </div>

      {captionName && (
        <div className="pl-8 w-full min-w-0">
          <input
            type="text"
            value={chosen.caption}
            onChange={(e) => onCaptionChange(e.target.value)}
            placeholder="Informe a legenda explicativa do anexo"
            aria-label={`Legenda de ${chosen.file.name}`}
            className="w-full rounded-md border border-line bg-page px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action focus:outline-none transition-colors"
            style={{ borderWidth: 'var(--t-border-width)' }}
          />
          <p className="mt-1 text-[11px] text-ink-muted">
            Informe a legenda ou contexto deste arquivo para identificação e exibição no acervo.
          </p>
        </div>
      )}

      {/* Input de capa para o novo documento */}
      {!isDirectImage && (
        <input
          ref={coverInputRef}
          type="file"
          name={`capaNovoArquivo:${index}`}
          accept={`image/jpeg,image/png,image/webp,image/avif,${PREPARABLE_ACCEPT}`}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onSetDocumentCover(f);
            e.currentTarget.value = '';
          }}
          className="sr-only"
        />
      )}
    </li>
  );
}

function Preview({
  file,
  fileKey,
  fileSize,
  customCoverUrl,
  framing,
}: {
  file: File;
  fileKey?: string;
  fileSize?: number;
  customCoverUrl?: string | null;
  framing?: { focalPoint: { x: number; y: number }; fitMode: 'cover' | 'contain' };
}) {
  const [isOpen, setIsOpen] = useState(false);
  useBodyScrollLock(isOpen);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const mediaType = resolveMediaType(file.type, file.name);
  const isDirectImage = mediaType === MediaType.IMAGEM;
  const isVideo = mediaType === MediaType.VIDEO;
  const isPdf = file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf');

  // Extrair thumbnail de imagens via FileReader
  useEffect(() => {
    if (!isDirectImage || file.size === 0) return;
    let active = true;
    const reader = new FileReader();
    reader.onload = () => {
      if (active && typeof reader.result === 'string') {
        setDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);

    return () => {
      active = false;
    };
  }, [file, isDirectImage]);

  // Extrair primeiro frame de vídeos via <video> + <canvas> (seja de arquivo local ou stream do S3)
  useEffect(() => {
    if (!isVideo) return;
    let active = true;
    let localBlobUrl: string | null = null;
    let sourceUrl = '';

    if (file.size > 0) {
      localBlobUrl = URL.createObjectURL(file);
      sourceUrl = localBlobUrl;
    } else if (fileKey) {
      sourceUrl = `/api/media/${fileKey}`;
    } else {
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    const cleanUp = () => {
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
        localBlobUrl = null;
      }
    };

    video.addEventListener('loadeddata', () => {
      // Pular para 0.5s para evitar frames pretos em alguns codecs
      video.currentTime = Math.min(0.5, video.duration || 0.5);
    });

    video.addEventListener('seeked', () => {
      if (!active) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 180;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const thumb = canvas.toDataURL('image/jpeg', 0.7);
          if (active) setDataUrl(thumb);
        }
      } catch {
        // Fallback silencioso caso o canvas não consiga capturar o frame
      } finally {
        cleanUp();
      }
    });

    video.addEventListener('error', () => {
      cleanUp();
    });

    video.src = sourceUrl;

    return () => {
      active = false;
      cleanUp();
    };
  }, [file, isVideo, fileKey]);

  // URL do vídeo sob demanda ao abrir o modal
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  const videoModalUrl =
    !isOpen || !isVideo
      ? null
      : file.size > 0
        ? videoBlobUrl
        : fileKey
          ? `/api/media/${fileKey}`
          : null;

  useEffect(() => {
    if (!isOpen || !isVideo || file.size <= 0) {
      return;
    }

    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => setVideoBlobUrl(url), 0);
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
    };
  }, [isOpen, isVideo, file]);

  // URL do documento PDF sob demanda ao abrir o modal
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const pdfModalUrl =
    !isOpen || !isPdf
      ? null
      : file.size > 0
        ? pdfBlobUrl
        : fileKey
          ? `/api/media/${fileKey}`
          : null;

  useEffect(() => {
    if (!isOpen || !isPdf || file.size <= 0) {
      return;
    }

    const url = URL.createObjectURL(file);
    const timer = setTimeout(() => setPdfBlobUrl(url), 0);
    return () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
    };
  }, [isOpen, isPdf, file]);

  // Fechar com tecla ESC
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const activeUrl = customCoverUrl ?? dataUrl;
  const canPreview = Boolean(activeUrl || isVideo || isPdf);
  const displayBytes = fileSize ?? file.size;

  return (
    <div className="relative">
      {canPreview ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="relative h-12 w-14 shrink-0 cursor-zoom-in overflow-hidden rounded-xl border border-line bg-surface hover:opacity-90 transition-opacity flex items-center justify-center"
          title={`Visualizar ${file.name}`}
        >
          {activeUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activeUrl}
              alt={file.name}
              style={{
                objectPosition: framing ? `${framing.focalPoint.x}% ${framing.focalPoint.y}%` : 'center',
                objectFit: framing?.fitMode || 'cover',
              }}
              className="size-full"
            />
          ) : (
            <MediaPlaceholder kind={mediaType} />
          )}

          {/* Badge de tipo sobre a thumbnail */}
          {!isDirectImage && (
            <span className="absolute bottom-1.5 right-1.5 rounded-md bg-neutral-900/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs border border-white/20 backdrop-blur-xs leading-tight pointer-events-none">
              {getMediaBadgeLabel(file.type, file.name)}
            </span>
          )}
        </button>
      ) : (
        <div className="relative h-12 w-14 shrink-0 rounded-xl overflow-hidden border border-line bg-sunken flex items-center justify-center">
          <MediaPlaceholder kind={mediaType} />
          {!isDirectImage && (
            <span className="absolute bottom-1.5 right-1.5 rounded-md bg-neutral-900/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs border border-white/20 backdrop-blur-xs leading-tight pointer-events-none">
              {getMediaBadgeLabel(file.type, file.name)}
            </span>
          )}
        </div>
      )}

      {/* Modal de visualização cinema */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-6 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative flex flex-col max-h-[92vh] max-w-[95vw] md:max-w-4xl w-full overflow-hidden rounded-2xl border border-white/15 bg-neutral-950/95 shadow-[0_25px_60px_rgba(0,0,0,0.85),0_0_35px_color-mix(in_srgb,var(--t-action-primary-bg)_20%,transparent)] backdrop-blur-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Linha de Destaque com Gradiente Dinâmico da Marca (Aparência) */}
            <div
              className="h-1 w-full shrink-0"
              style={{
                background: 'linear-gradient(90deg, transparent 0%, var(--t-action-primary-bg) 30%, var(--t-accent-500, var(--t-action-primary-bg)) 70%, transparent 100%)',
              }}
            />

            {/* Cabeçalho do Modal no estilo Estúdio Cinema */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-white/[0.03]">
              <div className="flex items-center gap-3 min-w-0 pr-4">
                <span
                  className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-2xs font-bold uppercase tracking-wider shadow-xs shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, color-mix(in srgb, var(--t-action-primary-bg) 25%, transparent), color-mix(in srgb, var(--t-accent-500, var(--t-action-primary-bg)) 20%, transparent))',
                    border: '1px solid color-mix(in srgb, var(--t-action-primary-bg) 45%, transparent)',
                    color: '#ffffff',
                  }}
                >
                  {isVideo ? <Film size={12} style={{ color: 'var(--t-action-primary-bg)' }} /> : isPdf ? <FileText size={12} style={{ color: 'var(--t-action-primary-bg)' }} /> : null}
                  {isPdf ? 'Documento PDF' : MEDIA_LABEL[mediaType]}
                </span>
                <span className="truncate text-sm font-semibold text-white/95" title={file.name}>
                  {file.name}
                </span>
                <span className="text-2xs text-white/50 font-mono shrink-0">
                  ({formatBytes(displayBytes)})
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fechar visualização (Esc)"
                title="Fechar (Esc)"
                className="group flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90 shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-red-600 hover:text-white hover:border-red-400 active:scale-95 cursor-pointer shrink-0"
              >
                <X size={15} className="transition-transform duration-300 group-hover:rotate-90" />
                <span className="hidden sm:inline">Fechar</span>
                <kbd className="hidden sm:inline-block rounded bg-white/20 px-1 py-0.5 text-[9px] font-mono text-white/90">ESC</kbd>
              </button>
            </div>

            {/* Corpo do Modal de Preview */}
            <div className="relative flex items-center justify-center bg-black overflow-hidden">
              {isVideo && videoModalUrl ? (
                <div className="w-full aspect-video max-h-[75vh] flex items-center justify-center">
                  <VideoPlayer
                    src={videoModalUrl}
                    title={file.name}
                    poster={dataUrl ?? undefined}
                    autoPlay={false}
                    className="w-full h-full rounded-none"
                  />
                </div>
              ) : isPdf && pdfModalUrl ? (
                <div className="w-full h-[78vh] min-h-[500px] flex flex-col bg-sunken">
                  <iframe
                    src={`${pdfModalUrl}#toolbar=1&navpanes=0&page=1&view=FitH`}
                    title={file.name}
                    className="h-full w-full border-0 bg-sunken"
                  />
                </div>
              ) : activeUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activeUrl}
                  alt={file.name}
                  className="max-h-[75vh] max-w-full object-contain shadow-2xl p-4"
                />
              ) : (
                <div className="p-12 text-center text-white/60">
                  <div className="size-48 mx-auto rounded-xl overflow-hidden border border-white/10 shadow-2xl">
                    <MediaPlaceholder kind={mediaType} />
                  </div>
                  <p className="mt-4 text-xs font-semibold text-white/90">{file.name}</p>
                </div>
              )}
            </div>

            {/* Rodapé com Dicas de Atalhos e Identidade Visual */}
            {isVideo && (
              <div className="hidden sm:flex items-center justify-between border-t border-white/5 bg-black/60 px-5 py-2 text-2xs text-white/40 font-mono">
                <span>Espaço: Play/Pausa · ← / →: ±10s · M: Mudo · F: Tela Cheia</span>
                <span className="flex items-center gap-1.5 text-white/60">
                  <span
                    className="size-1.5 rounded-full animate-pulse"
                    style={{ backgroundColor: 'var(--t-action-primary-bg)' }}
                  />
                  Estúdio White Memo
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
