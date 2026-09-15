import { PrismaClient } from '../generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = globalThis as unknown as { prismaControl?: PrismaClient };

function createClient() {
  const connectionString =
    process.env.DATABASE_URL ||
    'postgresql://snm_admin:snm_password_2026_sec!@localhost:5432/memo_control_plane?schema=public';

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
}

export const prisma = globalForPrisma.prismaControl ?? createClient();
export const db = prisma;

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaControl = prisma;
}

export default prisma;
