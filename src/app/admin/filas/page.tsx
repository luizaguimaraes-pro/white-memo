import type { Metadata } from 'next';
import { requireRole, CAN_EDIT } from '@/lib/auth';
import { mediaQueue } from '@/lib/queue/media-queue';
import { QueueViewer } from './queue-viewer';

export const metadata: Metadata = {
  title: 'Fila de Processamento de Mídia | Curadoria',
  robots: { index: false, follow: false },
};

export default async function AdminFilasPage() {
  await requireRole(CAN_EDIT);
  const initialStatus = mediaQueue.getDetailedStatus();

  return (
    <div className="container-memo py-8">
      <QueueViewer initialStatus={initialStatus} />
    </div>
  );
}
