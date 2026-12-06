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

    const whereClause: any = {
      invoiceStatus: { not: "HELD" },
    };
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
      heldAt: inv.heldAt ? inv.heldAt.toISOString() : null,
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
      heldAt: invoice.heldAt ? invoice.heldAt.toISOString() : null,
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

async function resequenceSingleBranch(branch: {
  id: string;
  name: string;
  invoiceSequence: number;
}) {
  const invoices = await prisma.invoice.findMany({
    where: {
      branchId: branch.id,
      delete: false,
      invoiceStatus: { not: "HELD" },
    },
    orderBy: [
      { createdAt: "asc" },
      { id: "asc" },
    ],
    select: {
      id: true,
      invoiceId: true,
    },
  });

  if (invoices.length === 0) {
    if (branch.invoiceSequence !== 1000) {
      await prisma.branch.update({
        where: { id: branch.id },
        data: { invoiceSequence: 1000 },
      });
    }
    return {
      branchName: branch.name,
      updatedCount: 0,
      firstUpdatedSeq: null as number | null,
      latestSeq: 1000,
      totalInvoices: 0,
    };
  }

  let firstMismatchIndex = -1;
  for (let i = 0; i < invoices.length; i++) {
    const expectedId = String(1000 + i + 1);
    if (invoices[i].invoiceId !== expectedId) {
      firstMismatchIndex = i;
      break;
    }
  }

  const finalSequence = 1000 + invoices.length;
  if (firstMismatchIndex === -1) {
    if (branch.invoiceSequence !== finalSequence) {
      await prisma.branch.update({
        where: { id: branch.id },
        data: { invoiceSequence: finalSequence },
      });
    }
    return {
      branchName: branch.name,
      updatedCount: 0,
      firstUpdatedSeq: null as number | null,
      latestSeq: finalSequence,
      totalInvoices: invoices.length,
    };
  }

  const toUpdate = invoices.slice(firstMismatchIndex);
  const CHUNK_SIZE = 100;
  for (let c = 0; c < toUpdate.length; c += CHUNK_SIZE) {
    const chunk = toUpdate.slice(c, c + CHUNK_SIZE);

    await prisma.$transaction(
      chunk.flatMap((inv, relIdx) => {
        const absoluteIndex = firstMismatchIndex + c + relIdx;
        const newInvoiceId = String(1000 + absoluteIndex + 1);

        return [
          prisma.invoice.update({
            where: { id: inv.id },
            data: {
              invoiceId: newInvoiceId,
            },
          }),
          prisma.kOT.updateMany({
            where: { invoiceMongoId: inv.id },
            data: { invoiceId: newInvoiceId },
          }),
        ];
      })
    );
  }

  await prisma.branch.update({
    where: { id: branch.id },
    data: { invoiceSequence: finalSequence },
  });

  return {
    branchName: branch.name,
    updatedCount: toUpdate.length,
    firstUpdatedSeq: 1000 + firstMismatchIndex + 1,
    latestSeq: finalSequence,
    totalInvoices: invoices.length,
  };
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

    if (branchId === "ALL") {
      const branches = await prisma.branch.findMany({
        select: { id: true, name: true, invoiceSequence: true },
        orderBy: { name: "asc" },
      });

      if (branches.length === 0) {
        return { success: true, message: "No branches found to resequence.", updatedCount: 0 };
      }

      const results = [];
      for (const b of branches) {
        results.push(await resequenceSingleBranch(b));
      }

      const totalUpdated = results.reduce((sum, r) => sum + r.updatedCount, 0);
      const changedSummary = results
        .filter((r) => r.updatedCount > 0)
        .map((r) => `${r.branchName}: ${r.updatedCount} updated (#${r.firstUpdatedSeq}-#${r.latestSeq})`)
        .join("; ");

      revalidatePath("/management/invoices");
      revalidatePath("/management/staff");
      revalidatePath("/pos");

      return {
        success: true,
        updatedCount: totalUpdated,
        message:
          totalUpdated === 0
            ? "All branches are already consecutively sequenced. No changes needed."
            : `Re-sequenced ${totalUpdated} invoice(s) (${changedSummary}). Track IDs were preserved.`,
      };
    }

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { id: true, name: true, invoiceSequence: true },
    });
    if (!branch) {
      return { success: false, error: "Selected branch does not exist." };
    }

    const res = await resequenceSingleBranch(branch);

    revalidatePath("/management/invoices");
    revalidatePath("/management/staff");
    revalidatePath("/pos");

    if (res.updatedCount === 0) {
      return {
        success: true,
        message: "Invoices are already consecutively sequenced. No changes needed.",
        updatedCount: 0,
        totalInvoices: res.totalInvoices,
        latestSeq: res.latestSeq,
      };
    }

    return {
      success: true,
      updatedCount: res.updatedCount,
      firstUpdatedSeq: res.firstUpdatedSeq ?? undefined,
      latestSeq: res.latestSeq,
      totalInvoices: res.totalInvoices,
    };
  } catch (error: unknown) {
    console.error("Resequence Invoices Error:", error);
    return { success: false, error: "Failed to resequence invoice list." };
  }
}
