'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { PublishStatus, type Prisma } from '@/generated/prisma';
import { audit, can, CAN_EDIT, getCurrentUser } from '@/lib/auth';
import { AuditAction, AuditEntity } from '@/lib/constants';
import { pageFormSchema, type PageFormValues } from '@/lib/schemas/page';
import { ingestExternalImages, extractMediaUrls } from '@/lib/page-sections/ingest';
import { syncSectionVideosToDatabase } from '@/lib/page-sections/sync-video-items';
import { sanitizeNullableRichHtml, sanitizeStructureHtml } from '@/lib/security/sanitize-html';
import { storeFiles, deleteStoredFile, downloadExternalImage } from '@/lib/uploads';
import type { PageSection } from '@/lib/brand/contract';
import { isReservedSlug } from '@/lib/pages/reserved-slugs';

/**
 * Verificação de permissão para mutações de páginas.
 */
async function authorize() {
  const user = await getCurrentUser();
  if (!can(user, CAN_EDIT)) {
    throw new Error('Você não tem permissão para gerenciar páginas.');
  }
  return user!;
}

export type ActionResponse<T = unknown> = {
  success: boolean;
  data?: T;
  error?: string;
};

/**
 * Cria uma nova página personalizada.
 */
export async function createPage(values: PageFormValues): Promise<ActionResponse<{ id: string; slug: string }>> {
  try {
    const user = await authorize();
    const parsed = pageFormSchema.safeParse(values);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' };
    }

    const { title, slug, description, status, coverUrl, showInNav, position, hideSiteChrome } = parsed.data;

    if (isReservedSlug(slug)) {
      return { success: false, error: 'Este endereço (slug) é reservado pelo sistema. Escolha outro.' };
    }

    const existing = await prisma.page.findUnique({ where: { slug } });
    if (existing) {
      return { success: false, error: 'Já existe uma página cadastrada com este endereço (slug).' };
    }

    const page = await prisma.page.create({
      data: {
        title,
        slug,
        description: sanitizeNullableRichHtml(description),
        status,
        publishedAt: status === PublishStatus.PUBLICADO ? new Date() : null,
        coverUrl: coverUrl || null,
        showInNav,
        position,
        hideSiteChrome,
        sections: [],
      },
    });

    await audit({
      userId: user.id,
      action: AuditAction.PAGINA_CRIADA,
      entity: AuditEntity.Page,
      entityId: page.id,
      after: { title: page.title, slug: page.slug, status: page.status },
    });

    revalidatePath('/admin/paginas');
    if (page.status === PublishStatus.PUBLICADO) {
      revalidatePath(`/${page.slug}`);
      revalidatePath(`/g/${page.slug}`);
      revalidatePath('/');
    }

    return { success: true, data: { id: page.id, slug: page.slug } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro ao criar página.' };
  }
}

/**
 * Atualiza metadados de uma página existente.
 */
export async function updatePageMeta(id: string, values: PageFormValues): Promise<ActionResponse> {
  try {
    const user = await authorize();
    const parsed = pageFormSchema.safeParse(values);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' };
    }

    const current = await prisma.page.findUnique({ where: { id } });
    if (!current) {
      return { success: false, error: 'Página não encontrada.' };
    }

    const { title, slug, description, status, coverUrl, showInNav, position, hideSiteChrome } = parsed.data;

    if (slug !== current.slug) {
      if (isReservedSlug(slug)) {
        return { success: false, error: 'Este endereço (slug) é reservado pelo sistema.' };
      }
      const existing = await prisma.page.findUnique({ where: { slug } });
      if (existing) {
        return { success: false, error: 'Já existe outra página cadastrada com este endereço (slug).' };
      }
    }

    const isPublishing = status === PublishStatus.PUBLICADO && current.status !== PublishStatus.PUBLICADO;
    const publishedAt = isPublishing ? new Date() : current.publishedAt;

    const updated = await prisma.page.update({
      where: { id },
      data: {
        title,
        slug,
        description: sanitizeNullableRichHtml(description),
        status,
        publishedAt,
        coverUrl: coverUrl || null,
        showInNav,
        position,
        hideSiteChrome,
      },
    });

    await audit({
      userId: user.id,
      action: isPublishing ? AuditAction.PAGINA_PUBLICADA : AuditAction.PAGINA_ATUALIZADA,
      entity: AuditEntity.Page,
      entityId: updated.id,
      before: { title: current.title, slug: current.slug, status: current.status },
      after: { title: updated.title, slug: updated.slug, status: updated.status },
    });

    revalidatePath('/admin/paginas');
    revalidatePath(`/admin/paginas/${id}`);
    revalidatePath(`/${current.slug}`);
    revalidatePath(`/g/${current.slug}`);
    revalidatePath(`/${updated.slug}`);
    revalidatePath(`/g/${updated.slug}`);
    revalidatePath('/');

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro ao atualizar página.' };
  }
}

/**
 * Salva a lista de seções de uma página a partir do PageEditor.
 */
export async function savePageSections(pageId: string, sectionsJson: string): Promise<ActionResponse> {
  try {
    const user = await authorize();

    let parsedSections: PageSection[];
    try {
      const raw = JSON.parse(sectionsJson);
      if (!Array.isArray(raw)) throw new Error('A lista de seções precisa ser um array.');
      parsedSections = sanitizeStructureHtml(raw as PageSection[]);
    } catch (err) {
      if (err instanceof SyntaxError) throw new Error('JSON de seções inválido.');
      throw err;
    }

    const page = await prisma.page.findUnique({ where: { id: pageId } });
    if (!page) {
      return { success: false, error: 'Página não encontrada.' };
    }

    const scope = `pages/${page.slug}`;

    // Auto-ingestão de qualquer imagem com link externo para a pasta MinIO desta página
    const ingestedSections = await ingestExternalImages(parsedSections, scope);

    // Limpeza de mídias órfãs que foram removidas desta página
    const beforeUrls = extractMediaUrls(page.sections, scope);
    const afterUrls = extractMediaUrls(ingestedSections, scope);
    const orphanedUrls = Array.from(beforeUrls).filter((url) => !afterUrls.has(url));

    for (const url of orphanedUrls) {
      await deleteStoredFile(url);
    }

    await prisma.page.update({
      where: { id: pageId },
      data: {
        sections: ingestedSections as unknown as Prisma.InputJsonValue,
      },
    });

    await syncSectionVideosToDatabase(ingestedSections);

    await audit({
      userId: user.id,
      action: AuditAction.PAGINA_ATUALIZADA,
      entity: AuditEntity.Page,
      entityId: page.id,
      after: { sectionsCount: ingestedSections.length },
    });

    revalidatePath(`/admin/paginas/${pageId}`);
    revalidatePath(`/${page.slug}`);
    revalidatePath(`/g/${page.slug}`);
    revalidatePath('/');

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro ao salvar seções da página.' };
  }
}

/**
 * Altera status de publicação de uma página.
 */
export async function publishPage(id: string, publish: boolean): Promise<ActionResponse> {
  try {
    const user = await authorize();
    const page = await prisma.page.findUnique({ where: { id } });
    if (!page) return { success: false, error: 'Página não encontrada.' };

    const newStatus = publish ? PublishStatus.PUBLICADO : PublishStatus.RASCUNHO;
    const publishedAt = publish ? (page.publishedAt || new Date()) : page.publishedAt;

    await prisma.page.update({
      where: { id },
      data: { status: newStatus, publishedAt },
    });

    await audit({
      userId: user.id,
      action: publish ? AuditAction.PAGINA_PUBLICADA : AuditAction.PAGINA_ATUALIZADA,
      entity: AuditEntity.Page,
      entityId: id,
      before: { status: page.status },
      after: { status: newStatus },
    });

    revalidatePath('/admin/paginas');
    revalidatePath(`/admin/paginas/${id}`);
    revalidatePath(`/${page.slug}`);
    revalidatePath(`/g/${page.slug}`);
    revalidatePath('/');

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro ao alterar status da página.' };
  }
}

/**
 * Duplica uma página como rascunho com novo slug.
 */
export async function duplicatePage(id: string): Promise<ActionResponse<{ id: string; slug: string }>> {
  try {
    const user = await authorize();
    const page = await prisma.page.findUnique({ where: { id } });
    if (!page) return { success: false, error: 'Página não encontrada.' };

    // Encontra slug livre para a cópia
    let newSlug = `${page.slug}-copia`;
    let count = 1;
    while (await prisma.page.findUnique({ where: { slug: newSlug } })) {
      count++;
      newSlug = `${page.slug}-copia-${count}`;
    }

    const cloned = await prisma.page.create({
      data: {
        title: `${page.title} (Cópia)`,
        slug: newSlug,
        description: page.description,
        status: PublishStatus.RASCUNHO,
        coverUrl: page.coverUrl,
        showInNav: false,
        position: page.position + 1,
        hideSiteChrome: page.hideSiteChrome,
        sections: page.sections as Prisma.InputJsonValue,
      },
    });

    await audit({
      userId: user.id,
      action: AuditAction.PAGINA_CRIADA,
      entity: AuditEntity.Page,
      entityId: cloned.id,
      after: { title: cloned.title, slug: cloned.slug, duplicatedFrom: page.id },
    });

    revalidatePath('/admin/paginas');

    return { success: true, data: { id: cloned.id, slug: cloned.slug } };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro ao duplicar página.' };
  }
}

/**
 * Exclui permanentemente uma página e remove todas as suas mídias do storage.
 */
export async function deletePage(id: string): Promise<ActionResponse> {
  try {
    const user = await authorize();
    const page = await prisma.page.findUnique({ where: { id } });
    if (!page) return { success: false, error: 'Página não encontrada.' };

    // Remove do MinIO todas as mídias associadas à pasta desta página
    const scope = `pages/${page.slug}`;
    const mediaUrls = extractMediaUrls(page.sections, scope);
    for (const url of mediaUrls) {
      await deleteStoredFile(url);
    }

    if (page.coverUrl && page.coverUrl.startsWith(`/api/media/${scope}/`)) {
      await deleteStoredFile(page.coverUrl);
    }

    await prisma.page.delete({ where: { id } });

    await audit({
      userId: user.id,
      action: AuditAction.PAGINA_REMOVIDA,
      entity: AuditEntity.Page,
      entityId: id,
      before: { title: page.title, slug: page.slug },
    });

    revalidatePath('/admin/paginas');
    revalidatePath(`/${page.slug}`);
    revalidatePath('/');

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Erro ao excluir página.' };
  }
}

/**
 * Upload de imagem para uma pasta contextual de página no storage.
 */
export async function uploadPageImageAction(formData: FormData) {
  await authorize();
  const file = formData.get('file') as File | null;
  const scope = (formData.get('scope') as string) || 'pages/geral';
  const subCategory = (formData.get('subCategory') as string) || 'geral';

  if (!file || file.size === 0) {
    throw new Error('Nenhum arquivo de imagem foi enviado.');
  }

  const { stored, rejected } = await storeFiles([file], scope, { subCategory });
  if (rejected.length > 0 || stored.length === 0) {
    throw new Error(`Falha no upload: ${rejected[0]?.reason ?? 'desconhecida'}`);
  }

  return { success: true, url: stored[0].url, fileName: stored[0].fileName };
}

/**
 * Importação de imagem por URL para a pasta contextual de página.
 */
export async function importPageImageByUrlAction(url: string, scope = 'pages/geral', subCategory = 'geral') {
  await authorize();
  const trimmed = url?.trim();
  if (!trimmed) throw new Error('URL da imagem não pode ser vazia.');
  if (trimmed.startsWith('/api/media/')) return { success: true, url: trimmed };

  const file = await downloadExternalImage(trimmed);
  if (!file) return { success: true, url: trimmed };

  const { stored, rejected } = await storeFiles([file], scope, { subCategory });
  if (rejected.length > 0 || stored.length === 0) return { success: true, url: trimmed };

  return { success: true, url: stored[0].url, fileName: stored[0].fileName };
}

/**
 * Exclusão de imagem enviada para uma página.
 */
export async function deletePageImageAction(url: string) {
  await authorize();
  if (!url) return { success: false };
  await deleteStoredFile(url);
  return { success: true };
}
