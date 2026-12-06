import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "30", 10);

    const isGlobalViewer = user.role === "ADMIN" || user.role === "OWNER";

    // Branch scoping: Owners & Admins see all; staff/manager only sees their branch
    const whereCondition: any = isGlobalViewer
      ? {}
      : {
          OR: [
            { branchId: user.branchId || "__NO_BRANCH__" },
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
      take: limit,
    });

    const formatted = notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      severity: n.severity,
      daysRemaining: n.daysRemaining,
      createdAt: n.createdAt,
      branchId: n.branchId,
      branchName: n.branch?.name || null,
      documentId: n.documentId,
      document: n.document,
      isRead: n.readBy.includes(user.userId),
    }));

    const unreadCount = formatted.filter((n) => !n.isRead).length;

    return NextResponse.json({
      notifications: formatted,
      unreadCount,
    });
  } catch (error: any) {
    console.error("Fetch notifications error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to load notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { notificationId } = body;

    if (!notificationId) {
      return NextResponse.json({ error: "notificationId is required" }, { status: 400 });
    }

    const notification = await prisma.documentNotification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      return NextResponse.json({ error: "Notification not found" }, { status: 404 });
    }

    // Check branch permission
    const isGlobalViewer = user.role === "ADMIN" || user.role === "OWNER";
    if (!isGlobalViewer && notification.branchId && notification.branchId !== user.branchId) {
      return NextResponse.json({ error: "Forbidden: Not permitted for this branch" }, { status: 403 });
    }

    if (!notification.readBy.includes(user.userId)) {
      await prisma.documentNotification.update({
        where: { id: notificationId },
        data: {
          readBy: {
            push: user.userId,
          },
          isRead: true,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Mark notification read error:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to update notification" },
      { status: 500 }
    );
  }
}

