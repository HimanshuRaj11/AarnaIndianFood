"use server";

import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function updateKOTStatus(kotId: string, status: "PENDING" | "PREPARING" | "SERVED" | "CANCELLED") {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only System Administrators can update KOT status." };
    }

    await prisma.kOT.update({
      where: { id: kotId },
      data: { status }
    });

    revalidatePath("/management/kots");
    revalidatePath("/overview");
    
    return { success: true };
  } catch (error: any) {
    console.error("Update KOT Error:", error);
    return { success: false, error: "Failed to update KOT state." };
  }
}

export async function getKOTsList() {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only System Administrators can access KOT history." };
    }

    const dbKots = await prisma.kOT.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        branch: {
          select: { name: true }
        }
      }
    });

    const kotsList = dbKots.map((kot) => ({
      id: kot.id,
      kotNo: kot.kotNo,
      branchName: kot.branch.name,
      tableNo: kot.tableNo,
      status: kot.status as "PENDING" | "PREPARING" | "SERVED" | "CANCELLED",
      invoiceId: kot.invoiceId || "Not Checked out",
      invoiceMongoId: kot.invoiceMongoId || null,
      createdAt: kot.createdAt.toISOString(),
      items: kot.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        notes: item.notes || "None",
        category: item.category || null,
        categories: item.categories || [],
      }))
    }));

    return { success: true, kots: kotsList };
  } catch (error: any) {
    console.error("Get KOTs Error:", error);
    return { success: false, error: "Failed to load KOT tickets." };
  }
}

