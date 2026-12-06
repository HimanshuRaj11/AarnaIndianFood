import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isGlobalViewer = user.role === "ADMIN" || user.role === "OWNER";

    const whereCondition: any = isGlobalViewer
      ? {
          NOT: {
            readBy: {
              has: user.userId,
            },
          },
        }
      : {
          NOT: {
            readBy: {
              has: user.userId,
            },
          },
          OR: [
            { branchId: user.branchId || "__NO_BRANCH__" },
            { branchId: null },
          ],
        };

    const unreadNotifications = await prisma.documentNotification.findMany({
      where: whereCondition,
      select: { id: true, readBy: true },
    });

    for (const item of unreadNotifications) {
      await prisma.documentNotification.update({
        where: { id: item.id },
        data: {
          readBy: {
            push: user.userId,
          },
          isRead: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      markedCount: unreadNotifications.length,
    });
  } catch (error: any) {
    console.error("Mark all read error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to mark all as read" },
      { status: 500 }
    );
  }
}

