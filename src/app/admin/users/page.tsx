import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireRole, CAN_MANAGE_USERS } from "@/lib/auth";
import { UserManagementView } from "@/components/admin/users/user-management-view";

export const metadata: Metadata = {
  title: "Gerenciar Usuários",
  robots: { index: false, follow: false },
};

function UsersLoadingFallback() {
  return (
    <div className="container-memo py-10 space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-9 w-72 max-w-full rounded-xl bg-surface-2" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-surface-2/60" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-card bg-surface-2 border border-line-subtle" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-16 rounded-card bg-surface-2 border border-line-subtle" />
        ))}
      </div>
      <div className="h-64 rounded-card bg-surface-2 border border-line-subtle" />
    </div>
  );
}

export default async function UsersPage() {
  const currentAdmin = await requireRole(CAN_MANAGE_USERS);

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      title: true,
      department: true,
      phone: true,
      emailVerifiedAt: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      lastLoginAt: true,
      forcePasswordChange: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return (
    <Suspense fallback={<UsersLoadingFallback />}>
      <UserManagementView
        initialUsers={users}
        currentUserId={currentAdmin.id}
      />
    </Suspense>
  );
}
