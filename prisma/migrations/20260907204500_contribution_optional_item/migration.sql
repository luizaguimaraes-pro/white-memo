-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "ContributionStatus" AS ENUM ('PENDENTE', 'APROVADO', 'REJEITADO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "Contribution" (
    "id" TEXT NOT NULL,
    "itemId" TEXT,
    "userId" TEXT,
    "authorName" TEXT,
    "authorEmail" TEXT,
    "content" TEXT NOT NULL,
    "status" "ContributionStatus" NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contribution_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Contribution_itemId_status_idx" ON "Contribution"("itemId", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Contribution_userId_idx" ON "Contribution"("userId");

-- AddForeignKey
ALTER TABLE "Contribution" DROP CONSTRAINT IF EXISTS "Contribution_itemId_fkey";
ALTER TABLE "Contribution" ADD CONSTRAINT "Contribution_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contribution" DROP CONSTRAINT IF EXISTS "Contribution_userId_fkey";
ALTER TABLE "Contribution" ADD CONSTRAINT "Contribution_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
