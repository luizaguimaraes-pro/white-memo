import type { Metadata } from 'next';
import {
  StateDetailView,
  buildStateDetailMetadata,
} from '@/components/public/states-views';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  return buildStateDetailMetadata(slug);
}

export default async function EstadoPage({ params }: PageProps) {
  const { slug } = await params;
  return <StateDetailView slug={slug} />;
}
