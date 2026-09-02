import { prisma as db } from "@/lib/db";
import { ContributionsClient } from "./client";

export const metadata = {
  title: "Contribuições | Admin",
};

export default async function ContributionsPage() {
  const contributions = await db.contribution.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      item: { select: { id: true, title: true, slug: true } }
    },
    orderBy: { createdAt: 'desc' }
  });

  return <ContributionsClient initialData={contributions} />;
}
