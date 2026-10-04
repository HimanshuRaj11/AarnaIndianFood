"use server";

import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getBranchInvoices(branchId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Unauthorized. Please log in." };
    }

    const isAdmin = user.role === "ADMIN" || user.role === "OWNER";
    let targetBranchId = branchId;

    if (!isAdmin) {
      let userBranchId = user.branchId;
      if (!userBranchId) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.userId },
          select: { branchId: true },
        });
        userBranchId = dbUser?.branchId || undefined;
      }

      if (!userBranchId) {
        return { success: false, error: "No branch assigned to your user account." };
      }

      // Enforce that staff can only query their own assigned branch
      targetBranchId = userBranchId;
    }

    const whereClause: any = {};
    if (!isAdmin) {
      whereClause.delete = false;
    }
    if (targetBranchId && targetBranchId !== "ALL") {
      whereClause.branchId = targetBranchId;
    }

    const invoices = await prisma.invoice.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        branch: {
          select: {
            id: true,
            name: true,
            street: true,
            city: true,
            phone: true,
            email: true,
          },
        },
        billedBy: {
          select: { name: true, email: true },
        },
        kots: {
          select: { id: true, tableNo: true, kotNo: true, createdAt: true, status: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    const formatted = invoices.map((inv) => ({
      id: inv.id,
      invoiceId: inv.invoiceId,
      invoiceIdTrack: isAdmin ? inv.invoiceIdTrack : undefined,
      clientName: inv.clientName || "Walk-in Customer",
      clientPhone: inv.clientPhone || "N/A",
      subtotal: inv.subtotal,
      discount: inv.discount,
      taxAmount: inv.taxAmount,
      total: inv.total,
      paymentMode: inv.paymentMode,
      invoiceStatus: inv.invoiceStatus || "Done",
      isDeleted: inv.delete,
      notes: inv.notes || null,
      tableNo: inv.kots?.[0]?.tableNo || null,
      kotsCount: isAdmin ? (inv.kots?.length || 0) : undefined,
      kots: isAdmin ? (inv.kots?.map((k) => ({
        id: k.id,
        kotNo: k.kotNo,
        tableNo: k.tableNo,
        createdAt: k.createdAt ? new Date(k.createdAt).toISOString() : undefined,
        status: k.status,
      })) || []) : undefined,
      branch: inv.branch || null,
      branchId: inv.branchId,
      cashier: inv.billedBy?.name || "Unknown",
      createdAt: inv.createdAt.toISOString(),
      itemsCount: inv.items.reduce((sum, item) => sum + item.quantity, 0),
      items: inv.items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        total: item.price * item.quantity,
        category: item.category || null,
        categories: item.categories || [],
      })),
    }));

    return { success: true, invoices: formatted };
  } catch (error) {
    console.error("Get Invoices Error:", error);
    return { success: false, error: "Failed to load invoices." };
  }
}

export async function getInvoiceDetail(invoiceId: string) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Unauthorized. Please log in." };
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: {
        items: true,
        branch: {
          select: {
            id: true,
            name: true,
            street: true,
            city: true,
            phone: true,
            email: true,
          },
        },
        billedBy: {
          select: { name: true, email: true },
        },
        kots: {
          select: { id: true, tableNo: true, kotNo: true, createdAt: true, status: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!invoice) {
      return { success: false, error: "Invoice not found." };
    }

    const isAdmin = user.role === "ADMIN" || user.role === "OWNER";
    if (invoice.delete && !isAdmin) {
      return { success: false, error: "This invoice has been archived or deleted." };
    }

    if (!isAdmin) {
      let userBranchId = user.branchId;
      if (!userBranchId) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.userId },
          select: { branchId: true },
        });
        userBranchId = dbUser?.branchId || undefined;
      }

      if (invoice.branchId !== userBranchId) {
        return { success: false, error: "Unauthorized. You can only view invoices for your assigned branch." };
      }
    }

    const formatted = {
      id: invoice.id,
      invoiceId: invoice.invoiceId,
      invoiceIdTrack: isAdmin ? invoice.invoiceIdTrack : undefined,
      clientName: invoice.clientName || "Walk-in Customer",
      clientPhone: invoice.clientPhone || "N/A",
      subtotal: invoice.subtotal,
      discount: invoice.discount,
      taxAmount: invoice.taxAmount,
      total: invoice.total,
      paymentMode: invoice.paymentMode,
      invoiceStatus: invoice.invoiceStatus || "Done",
      isDeleted: invoice.delete,
      notes: invoice.notes || null,
      tableNo: invoice.kots?.[0]?.tableNo || null,
      kotsCount: isAdmin ? (invoice.kots?.length || 0) : undefined,
      kots: isAdmin ? (invoice.kots?.map((k) => ({
        id: k.id,
        kotNo: k.kotNo,
        tableNo: k.tableNo,
        createdAt: k.createdAt ? new Date(k.createdAt).toISOString() : undefined,
        status: k.status,
      })) || []) : undefined,
      branch: invoice.branch || null,
      branchId: invoice.branchId,
      cashier: invoice.billedBy?.name || "Unknown",
      createdAt: invoice.createdAt.toISOString(),
      itemsCount: invoice.items.reduce((sum, item) => sum + item.quantity, 0),
      items: invoice.items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        total: item.total,
        category: item.category || null,
        categories: item.categories || [],
      })),
    };

    return { success: true, invoice: formatted };
  } catch (error) {
    console.error("Get Invoice Detail Error:", error);
    return { success: false, error: "Failed to fetch invoice details." };
  }
}

export async function deleteInvoices(ids: string[]) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only System Administrators can delete invoices." };
    }

    if (!ids || ids.length === 0) {
      return { success: false, error: "No invoices selected for deletion." };
    }

    // Soft delete invoices
    await prisma.invoice.updateMany({
      where: { id: { in: ids } },
      data: { delete: true },
    });

    revalidatePath("/management/invoices");
    return { success: true };
  } catch (error: any) {
    console.error("Delete Invoices Error:", error);
    return { success: false, error: "Failed to delete selected invoices." };
  }
}

export async function restoreInvoices(ids: string[]) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only System Administrators can recover invoices." };
    }

    if (!ids || ids.length === 0) {
      return { success: false, error: "No invoices selected for recovery." };
    }

    // Recover / un-delete invoices
    await prisma.invoice.updateMany({
      where: { id: { in: ids } },
      data: { delete: false },
    });

    revalidatePath("/management/invoices");
    return { success: true };
  } catch (error: any) {
    console.error("Restore Invoices Error:", error);
    return { success: false, error: "Failed to recover selected invoices." };
  }
}

export async function resequenceInvoices(branchId: string) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only System Administrators can resequence invoices." };
    }

    if (!branchId) {
      return { success: false, error: "Branch selection is required." };
    }

    const branch = await prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) {
      return { success: false, error: "Selected branch does not exist." };
    }

    // Fetch all active invoices sorted by creation date
    const invoices = await prisma.invoice.findMany({
      where: { branchId, delete: false },
      orderBy: { createdAt: "asc" },
    });

    // Transactionally update all invoice sequences and sync branch counter
    await prisma.$transaction(async (tx) => {
      let index = 1;
      for (const inv of invoices) {
        const newInvoiceId = String(1000 + index);
        const newTrackId = String(1000 + index);
        
        // Update Invoice ID and Tracking Ref as pure numbers (e.g. 1001, 1523)
        await tx.invoice.update({
          where: { id: inv.id },
          data: { 
            invoiceId: newInvoiceId,
            invoiceIdTrack: newTrackId,
          },
        });

        // Sync linked KOTs invoice ID
        await tx.kOT.updateMany({
          where: { invoiceMongoId: inv.id },
          data: { invoiceId: newInvoiceId },
        });

        index++;
      }

      // Reset branch's current sequence tracker
      await tx.branch.update({
        where: { id: branchId },
        data: { invoiceSequence: 1000 + invoices.length },
      });
    });

    revalidatePath("/management/invoices");
    return { success: true };
  } catch (error: any) {
    console.error("Resequence Invoices Error:", error);
    return { success: false, error: "Failed to resequence invoice list." };
  }
}
