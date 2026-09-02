import { prisma as db } from "@/lib/db";
import { ContributionsClient } from "./client";

export const metadata = {
  title: "Contribuições | Admin",
};

export default async function ContributionsPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = await props.searchParams;
  const page = Number(searchParams.page) || 1;
  const perPage = 20;
  const statusParam = (searchParams.status as string) || '';
  const sortParam = searchParams.sort === 'asc' ? 'asc' : 'desc';

  const where: any = {};
  if (statusParam && ['PENDENTE', 'APROVADO', 'REJEITADO'].includes(statusParam)) {
    where.status = statusParam;
  }

  const [contributions, total] = await Promise.all([
    db.contribution.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        item: { select: { id: true, title: true, slug: true } }
      },
      orderBy: { createdAt: sortParam },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.contribution.count({ where })
  ]);

  return (
    <ContributionsClient
      initialData={contributions}
      total={total}
      currentPage={page}
      perPage={perPage}
      currentStatus={statusParam}
      currentSort={sortParam}
    />
  );
}
