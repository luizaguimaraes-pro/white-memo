import { runNextQueueJob } from '@/lib/queue/worker';
import { getQueueStats, recoverStaleJobs } from '@/lib/queue/ocr-queue';

async function main() {
  const isOnce = process.argv.includes('--once');
  const workerId = `worker-${process.pid}-${Date.now().toString(36)}`;

  console.log(`[OCR Worker] Iniciando worker ${workerId} (modo: ${isOnce ? 'única rodada' : 'contínuo'})...`);

  // Recupera jobs que possam ter ficado travados por shutdown anterior
  const recovered = await recoverStaleJobs(15);
  if (recovered > 0) {
    console.log(`[OCR Worker] Recuperados ${recovered} jobs travados.`);
  }

  const initialStats = await getQueueStats();
  console.log(`[OCR Worker] Fila atual:`, initialStats);

  if (isOnce) {
    let processedCount = 0;
    while (true) {
      const result = await runNextQueueJob(workerId);
      if (!result) break;
      processedCount++;
      console.log(`[OCR Worker] Job ${result.jobId} processado: ${result.pagesProcessed} páginas (sucesso: ${result.success})`);
    }
    console.log(`[OCR Worker] Concluído. Total processado nesta rodada: ${processedCount}`);
    process.exit(0);
  }

  // Loop contínuo com backoff de polling quando a fila estiver ociosa
  let consecutiveIdle = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      const result = await runNextQueueJob(workerId);
      if (result) {
        consecutiveIdle = 0;
        console.log(`[OCR Worker] Job ${result.jobId} processado: ${result.pagesProcessed} páginas (sucesso: ${result.success})`);
      } else {
        consecutiveIdle++;
        // Espera entre 2s e 10s quando a fila estiver vazia
        const sleepMs = Math.min(2000 + consecutiveIdle * 500, 10000);
        await new Promise((resolve) => setTimeout(resolve, sleepMs));
      }
    } catch (err) {
      console.error('[OCR Worker] Erro no loop de processamento:', err);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

main().catch((err) => {
  console.error('[OCR Worker] Falha fatal:', err);
  process.exit(1);
});
