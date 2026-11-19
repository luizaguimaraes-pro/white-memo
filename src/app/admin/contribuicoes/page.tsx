import { prisma as db } from "@/lib/db";
import { CAN_EDIT, requireRole } from "@/lib/auth";
import { ContributionsClient } from "./client";
import { ContributionStatus, type Prisma } from "@/generated/prisma";

export const metadata = {
  title: "Contribuições dos Visitantes | Curadoria White Memo",
};

export default async function ContributionsPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireRole(CAN_EDIT, "/admin/contribuicoes");
  const searchParams = await props.searchParams;
  const page = Math.max(1, Number(searchParams.page) || 1);
  const perPage = Math.max(5, Math.min(50, Number(searchParams.perPage) || 8));
  const statusParam = (typeof searchParams.status === "string" ? searchParams.status : "") as ContributionStatus | "";
  const sortParam = searchParams.sort === "asc" ? "asc" : "desc";
  const queryParam = typeof searchParams.q === "string" ? searchParams.q.trim() : "";

  const where: Prisma.ContributionWhereInput = {};

  if (statusParam && Object.values(ContributionStatus).includes(statusParam as ContributionStatus)) {
    where.status = statusParam as ContributionStatus;
  }

  if (queryParam) {
    where.OR = [
      { content: { contains: queryParam, mode: "insensitive" } },
      { authorName: { contains: queryParam, mode: "insensitive" } },
      { authorEmail: { contains: queryParam, mode: "insensitive" } },
      { user: { name: { contains: queryParam, mode: "insensitive" } } },
      { item: { title: { contains: queryParam, mode: "insensitive" } } },
    ];
  }

  const [contributions, total, pendingCount, approvedCount, rejectedCount, allCount] = await Promise.all([
    db.contribution.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, email: true } },
        item: {
          select: {
            id: true,
            title: true,
            slug: true,
            type: true,
            files: {
              select: { thumbnailUrl: true, url: true },
              orderBy: { position: "asc" },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: sortParam },
      skip: (page - 1) * perPage,
      take: perPage,
    }),
    db.contribution.count({ where }),
    db.contribution.count({ where: { status: ContributionStatus.PENDENTE } }),
    db.contribution.count({ where: { status: ContributionStatus.APROVADO } }),
    db.contribution.count({ where: { status: ContributionStatus.REJEITADO } }),
    db.contribution.count(),
  ]);

  return (
    <ContributionsClient
      initialData={contributions}
      total={total}
      currentPage={page}
      perPage={perPage}
      currentStatus={statusParam}
      currentSort={sortParam}
      currentQuery={queryParam}
      stats={{
        all: allCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      }}
    />
  );
}
