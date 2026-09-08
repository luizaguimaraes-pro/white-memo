import { prisma } from '@/lib/db';
import { enqueueOcrJob, getQueueStats } from '@/lib/queue/ocr-queue';
import { runNextQueueJob } from '@/lib/queue/worker';

async function main() {
  const isPdfsOnly = !process.argv.includes('--all');
  const shouldProcess = process.argv.includes('--run');

  console.log(`[Backfill OCR] Buscando arquivos de mídia existentes no banco... (modo: ${isPdfsOnly ? 'Apenas PDFs' : 'Todos os arquivos'})`);

  const whereCondition = isPdfsOnly
    ? { mimeType: 'application/pdf' }
    : { NOT: { mimeType: { startsWith: 'video/' } } };

  const files = await prisma.mediaFile.findMany({
    where: whereCondition,
    select: {
      id: true,
      fileName: true,
      mimeType: true,
      item: { select: { title: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  console.log(`[Backfill OCR] Encontrados ${files.length} arquivos elegíveis para OCR.`);

  let enqueuedCount = 0;
  for (const file of files) {
    try {
      await enqueueOcrJob(file.id);
      enqueuedCount++;
    } catch (err) {
      console.error(`[Backfill OCR] Erro ao enfileirar arquivo ${file.id} (${file.fileName}):`, err);
    }
  }

  console.log(`[Backfill OCR] Sucesso! ${enqueuedCount} arquivos enfileirados em OcrJob.`);
  const stats = await getQueueStats();
  console.log(`[Backfill OCR] Estatísticas da fila:`, stats);

  if (shouldProcess) {
    console.log(`[Backfill OCR] Iniciando processamento imediato dos jobs enfileirados...`);
    let processed = 0;
    let pagesTotal = 0;
    const workerId = `backfill-${process.pid}`;

    while (true) {
      const result = await runNextQueueJob(workerId);
      if (!result) break;
      processed++;
      pagesTotal += result.pagesProcessed;
      console.log(`[Backfill OCR] (${processed}/${enqueuedCount}) Job ${result.jobId} - ${result.pagesProcessed} páginas processadas (sucesso: ${result.success})`);
    }

    console.log(`[Backfill OCR] Processamento concluído! ${processed} arquivos processados, ${pagesTotal} páginas indexadas.`);
    const finalStats = await getQueueStats();
    console.log(`[Backfill OCR] Fila final:`, finalStats);
  } else {
    console.log(`[Backfill OCR] Para iniciar o processamento dos arquivos, execute:`);
    console.log(`   pnpm ocr:worker   (para processar em segundo plano)`);
    console.log(`   OU execute com a flag --run: pnpm tsx --env-file .env scripts/enqueue-existing-media.ts --run`);
  }
}

main()
  .catch((err) => {
    console.error('[Backfill OCR] Erro fatal:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
