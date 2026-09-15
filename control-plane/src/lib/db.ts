import { PrismaClient } from '../generated/prisma';

const globalForPrisma = globalThis as unknown as { prismaControl?: PrismaClient };

export const prisma =
  globalForPrisma.prismaControl ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaControl = prisma;
}
