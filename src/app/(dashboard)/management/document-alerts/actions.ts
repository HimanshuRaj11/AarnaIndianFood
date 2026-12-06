"use server";

import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { processDocumentExpirations } from "@/lib/documentNotificationEngine";
import { deleteFileFromStorage } from "@/lib/storage";
import { DocumentCategory, DocumentStatus } from "@prisma/client";

export interface DocumentFilters {
  category?: string;
  branchId?: string;
  status?: string;
  search?: string;
  userId?: string;
}

export interface TrackedDocumentItem {
  id: string;
  title: string;
  category: DocumentCategory;
  documentType: string;
  documentNumber: string | null;
  userId: string | null;
  userName: string | null;
  userEmail: string | null;
  branchId: string | null;
  branchName: string | null;
  issueDate: string | null;
  expiryDate: string;
  alertEmails: string[];
  fileUrl: string | null;
  notes: string | null;
  actionTaken: boolean;
  actionNotes: string | null;
  status: DocumentStatus;
  daysRemaining: number;
  isExpired: boolean;
  isCritical: boolean;
  isExpiringNextMonth: boolean;
  lastNotificationSentAt: string | null;
  notificationCount: number;
  createdAt: string;
}

export interface DocumentKPIs {
  total: number;
  active: number;
  expiringNextMonth: number;
  criticalTenDays: number;
  expired: number;
  actionTakenCount: number;
}

export async function getTrackedDocuments(filters: DocumentFilters = {}) {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

  const isGlobal = user.role === "ADMIN" || user.role === "OWNER";
  const userBranchId = user.branchId;

  // Build Prisma where filter
  const where: any = {};

  // Branch filtering: staff/manager are restricted to their branch
  if (!isGlobal) {
    where.OR = [
      { branchId: userBranchId || "__NO_BRANCH__" },
      { branchId: null },
    ];
  } else if (filters.branchId && filters.branchId !== "ALL") {
    where.branchId = filters.branchId;
  }

  // Category filter
  if (filters.category && filters.category !== "ALL") {
    where.category = filters.category as DocumentCategory;
  }

  // Specific staff user filter
  if (filters.userId && filters.userId !== "ALL") {
    where.userId = filters.userId;
  }

  // Status filter
  if (filters.status && filters.status !== "ALL") {
    if (filters.status === "ACTION_TAKEN") {
      where.actionTaken = true;
    } else if (filters.status === "PENDING_ACTION") {
      where.actionTaken = false;
    } else {
      where.status = filters.status as DocumentStatus;
    }
  }

  // Text search
  if (filters.search && filters.search.trim()) {
    const term = filters.search.trim();
    where.OR = [
      ...(where.OR || []),
      { title: { contains: term, mode: "insensitive" } },
      { documentNumber: { contains: term, mode: "insensitive" } },
      { user: { name: { contains: term, mode: "insensitive" } } },
      { notes: { contains: term, mode: "insensitive" } },
    ];
  }

  const docs = await prisma.trackedDocument.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          department: true,
          designation: true,
        },
      },
      branch: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: [
      { actionTaken: "asc" },
      { expiryDate: "asc" },
    ],
  });

  const now = new Date();

  let activeCount = 0;
  let expiringNextMonthCount = 0;
  let criticalTenDaysCount = 0;
  let expiredCount = 0;
  let actionTakenCount = 0;

  const items: TrackedDocumentItem[] = docs.map((doc) => {
    const expDate = new Date(doc.expiryDate);
    const diffMs = expDate.getTime() - now.getTime();
    const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    const isExpired = daysRemaining <= 0;
    const isCritical = daysRemaining > 0 && daysRemaining <= 10;
    const isExpiringNextMonth = daysRemaining > 10 && daysRemaining <= 30;

    if (doc.actionTaken) {
      actionTakenCount++;
    } else if (isExpired) {
      expiredCount++;
    } else if (isCritical) {
      criticalTenDaysCount++;
    } else if (isExpiringNextMonth) {
      expiringNextMonthCount++;
    } else {
      activeCount++;
    }

    return {
      id: doc.id,
      title: doc.title,
      category: doc.category,
      documentType: doc.documentType,
      documentNumber: doc.documentNumber,
      userId: doc.userId,
      userName: doc.user?.name || null,
      userEmail: doc.user?.email || null,
      branchId: doc.branchId,
      branchName: doc.branch?.name || null,
      issueDate: doc.issueDate ? doc.issueDate.toISOString() : null,
      expiryDate: doc.expiryDate.toISOString(),
      alertEmails: doc.alertEmails,
      fileUrl: doc.fileUrl,
      notes: doc.notes,
      actionTaken: doc.actionTaken,
      actionNotes: doc.actionNotes,
      status: doc.status,
      daysRemaining,
      isExpired,
      isCritical,
      isExpiringNextMonth,
      lastNotificationSentAt: doc.lastNotificationSentAt
        ? doc.lastNotificationSentAt.toISOString()
        : null,
      notificationCount: doc.notificationCount,
      createdAt: doc.createdAt.toISOString(),
    };
  });

  const kpis: DocumentKPIs = {
    total: docs.length,
    active: activeCount,
    expiringNextMonth: expiringNextMonthCount,
    criticalTenDays: criticalTenDaysCount,
    expired: expiredCount,
    actionTakenCount,
  };

  return { items, kpis };
}

export async function getFormDataOptions() {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Unauthorized");
  }

  const [branches, staffUsers] = await Promise.all([
    prisma.branch.findMany({
      where: { active: true },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        department: true,
        designation: true,
        branchId: true,
        role: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return {
    branches,
    staffUsers,
    isOwnerOrAdmin: user.role === "ADMIN" || user.role === "OWNER",
  };
}

export interface CreateDocumentInput {
  title: string;
  category: DocumentCategory;
  documentType: string;
  documentNumber?: string;
  userId?: string;
  branchId?: string;
  issueDate?: string;
  expiryDate: string;
  alertEmails: string[];
  fileUrl?: string;
  notes?: string;
}

export async function createTrackedDocument(data: CreateDocumentInput) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
    return { success: false, error: "Only Admins and Owners can add document records." };
  }

  if (!data.title || !data.title.trim()) {
    return { success: false, error: "Document title is required." };
  }

  if (!data.expiryDate) {
    return { success: false, error: "Expiration date is required." };
  }

  try {
    const expiryDateObj = new Date(data.expiryDate);
    const issueDateObj = data.issueDate ? new Date(data.issueDate) : null;

    // If userId provided but no branchId, inherit staff's branch
    let finalBranchId = data.branchId || null;
    if (data.userId && !finalBranchId) {
      const staffUser = await prisma.user.findUnique({
        where: { id: data.userId },
        select: { branchId: true },
      });
      if (staffUser?.branchId) {
        finalBranchId = staffUser.branchId;
      }
    }

    const now = new Date();
    const daysRemaining = Math.ceil(
      (expiryDateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    const initialStatus =
      daysRemaining <= 0
        ? "EXPIRED"
        : daysRemaining <= 30
        ? "EXPIRING_SOON"
        : "ACTIVE";

    const newDoc = await prisma.trackedDocument.create({
      data: {
        title: data.title.trim(),
        category: data.category || "STAFF",
        documentType: data.documentType || "OTHER",
        documentNumber: data.documentNumber?.trim() || null,
        userId: data.userId || null,
        branchId: finalBranchId,
        issueDate: issueDateObj,
        expiryDate: expiryDateObj,
        alertEmails: data.alertEmails || [],
        fileUrl: data.fileUrl || null,
        notes: data.notes?.trim() || null,
        status: initialStatus,
        createdById: user.userId,
      },
    });

    revalidatePath("/management/document-alerts");
    revalidatePath("/management/settings");
    revalidatePath("/management/staff");

    return { success: true, document: newDoc };
  } catch (err: any) {
    console.error("Create tracked document error:", err);
    return { success: false, error: err?.message || "Failed to create document record." };
  }
}

export interface UpdateDocumentInput extends CreateDocumentInput {
  id: string;
  actionTaken?: boolean;
  actionNotes?: string;
  status?: DocumentStatus;
}

export async function updateTrackedDocument(data: UpdateDocumentInput) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
    return { success: false, error: "Only Admins and Owners can edit document records." };
  }

  try {
    const expiryDateObj = new Date(data.expiryDate);
    const issueDateObj = data.issueDate ? new Date(data.issueDate) : null;

    let finalBranchId = data.branchId || null;
    if (data.userId && !finalBranchId) {
      const staffUser = await prisma.user.findUnique({
        where: { id: data.userId },
        select: { branchId: true },
      });
      if (staffUser?.branchId) {
        finalBranchId = staffUser.branchId;
      }
    }

    const existingDoc = await prisma.trackedDocument.findUnique({
      where: { id: data.id },
      select: { fileUrl: true },
    });

    const updated = await prisma.trackedDocument.update({
      where: { id: data.id },
      data: {
        title: data.title.trim(),
        category: data.category,
        documentType: data.documentType,
        documentNumber: data.documentNumber?.trim() || null,
        userId: data.userId || null,
        branchId: finalBranchId,
        issueDate: issueDateObj,
        expiryDate: expiryDateObj,
        alertEmails: data.alertEmails || [],
        fileUrl: data.fileUrl || null,
        notes: data.notes?.trim() || null,
        actionTaken: data.actionTaken !== undefined ? data.actionTaken : undefined,
        actionNotes: data.actionNotes?.trim() || null,
        status: data.status,
      },
    });

    if (
      existingDoc?.fileUrl &&
      existingDoc.fileUrl !== (data.fileUrl || null)
    ) {
      await deleteFileFromStorage(existingDoc.fileUrl);
    }

    revalidatePath("/management/document-alerts");
    revalidatePath("/management/settings");
    revalidatePath("/management/staff");

    return { success: true, document: updated };
  } catch (err: any) {
    console.error("Update tracked document error:", err);
    return { success: false, error: err?.message || "Failed to update document record." };
  }
}

export async function deleteTrackedDocument(id: string) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
    return { success: false, error: "Only Admins and Owners can delete document records." };
  }

  try {
    const existingDoc = await prisma.trackedDocument.findUnique({
      where: { id },
      select: { fileUrl: true },
    });

    await prisma.trackedDocument.delete({
      where: { id },
    });

    if (existingDoc?.fileUrl) {
      await deleteFileFromStorage(existingDoc.fileUrl);
    }

    revalidatePath("/management/document-alerts");
    revalidatePath("/management/settings");
    revalidatePath("/management/staff");

    return { success: true };
  } catch (err: any) {
    console.error("Delete tracked document error:", err);
    return { success: false, error: err?.message || "Failed to delete document record." };
  }
}

export async function takeActionOnDocument(
  id: string,
  actionNotes: string,
  renewedNewExpiryDate?: string
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER" && user.role !== "MANAGER")) {
    return { success: false, error: "Permission denied." };
  }

  try {
    if (renewedNewExpiryDate) {
      // Document has been renewed with a new expiration date
      const newExp = new Date(renewedNewExpiryDate);
      await prisma.trackedDocument.update({
        where: { id },
        data: {
          expiryDate: newExp,
          actionTaken: false, // Reset so future expiration starts tracking
          actionNotes: `Renewed on ${new Date().toLocaleDateString()}: ${actionNotes}`,
          status: "ACTIVE",
          lastNotificationSentAt: null,
          notificationCount: 0,
        },
      });
    } else {
      // Mark action taken (e.g. renewal applied / pending approval / acknowledged)
      await prisma.trackedDocument.update({
        where: { id },
        data: {
          actionTaken: true,
          actionNotes: actionNotes?.trim() || `Action marked by ${user.name} on ${new Date().toLocaleDateString()}`,
          status: "ACTIVE",
        },
      });
    }

    revalidatePath("/management/document-alerts");
    revalidatePath("/management/settings");
    revalidatePath("/management/staff");

    return { success: true };
  } catch (err: any) {
    console.error("Take action error:", err);
    return { success: false, error: err?.message || "Failed to save action." };
  }
}

export async function triggerManualExpirationCheck() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
    return { success: false, error: "Only Admins and Owners can run manual checks." };
  }

  try {
    const result = await processDocumentExpirations(true);
    revalidatePath("/management/document-alerts");
    return { success: true, result };
  } catch (err: any) {
    console.error("Manual expiration check error:", err);
    return { success: false, error: err?.message || "Failed to process expiration check." };
  }
}

