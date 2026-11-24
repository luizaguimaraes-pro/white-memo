import type { Metadata } from 'next';
import {
  StatesDirectoryView,
  buildStatesDirectoryMetadata,
} from '@/components/public/states-views';

export async function generateMetadata(): Promise<Metadata> {
  return buildStatesDirectoryMetadata();
}

export default async function EstadosPage() {
  return <StatesDirectoryView />;
}
