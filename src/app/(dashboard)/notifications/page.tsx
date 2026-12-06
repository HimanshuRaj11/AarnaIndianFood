import React from "react";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import NotificationsClient, {
  type NotificationItem,
} from "./_components/NotificationsClient";

export const revalidate = 0;

export default async function NotificationsPage() {
  const session = await getCurrentUser();
  if (!session) {
    redirect("/login");
  }

  const isGlobalViewer =
    session.role === "ADMIN" || session.role === "OWNER";

  const whereCondition = isGlobalViewer
    ? {}
    : {
        OR: [
          { branchId: session.branchId || "__NO_BRANCH__" },
          { branchId: null },
        ],
      };

  const notifications = await prisma.documentNotification.findMany({
    where: whereCondition,
    include: {
      branch: {
        select: {
          id: true,
          name: true,
        },
      },
      document: {
        select: {
          id: true,
          title: true,
          category: true,
          documentType: true,
          expiryDate: true,
          actionTaken: true,
          user: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
  });

  const formatted: NotificationItem[] = notifications.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    severity: n.severity,
    daysRemaining: n.daysRemaining,
    createdAt: n.createdAt.toISOString(),
    branchId: n.branchId,
    branchName: n.branch?.name ?? null,
    documentId: n.documentId,
    document: n.document
      ? {
          id: n.document.id,
          title: n.document.title,
          category: n.document.category,
          documentType: n.document.documentType,
          expiryDate: n.document.expiryDate.toISOString(),
          actionTaken: n.document.actionTaken,
          staffName: n.document.user?.name ?? null,
        }
      : null,
    isRead: n.readBy.includes(session.userId),
  }));

  const canManageAlerts =
    session.role === "ADMIN" ||
    session.role === "OWNER" ||
    session.role === "MANAGER";

  return (
    <NotificationsClient
      initialNotifications={formatted}
      canManageAlerts={canManageAlerts}
    />
  );
}
