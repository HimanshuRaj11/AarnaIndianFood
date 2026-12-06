import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const globalForPrisma = global as unknown as {
  prisma?: PrismaClient;
  pool?: Pool;
}

const pool = globalForPrisma.pool || new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  min: 2,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

const adapter = new PrismaPg(pool)

// In dev mode, if the cached client does not have newly added models or schema fields, invalidate it
if (globalForPrisma.prisma) {
  const pRecord = globalForPrisma.prisma as unknown as Record<string, unknown>;
  const isStale =
    !('printer' in pRecord) ||
    !('trackedDocument' in pRecord) ||
    !('itemSpecification' in pRecord) ||
    !('passwordChangeOtp' in pRecord) ||
    // @ts-expect-error runtime check for updated schema fields
    !pRecord._runtimeDataModel?.models?.InvoiceItem?.fields?.some((f: { name: string }) => f.name === 'category') ||
    // @ts-expect-error runtime check for avatarUrl on User model
    !pRecord._runtimeDataModel?.models?.User?.fields?.some((f: { name: string }) => f.name === 'avatarUrl') ||
    // @ts-expect-error runtime check for images on Product model
    !pRecord._runtimeDataModel?.models?.Product?.fields?.some((f: { name: string }) => f.name === 'images') ||
    // @ts-expect-error runtime check for heldAt on Invoice model
    !pRecord._runtimeDataModel?.models?.Invoice?.fields?.some((f: { name: string }) => f.name === 'heldAt');
  if (isStale) {
    globalForPrisma.prisma = undefined;
  }
}

const prisma = globalForPrisma.prisma || new PrismaClient({ adapter })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.pool = pool;
  globalForPrisma.prisma = prisma;
}

export default prisma;