"use server";

import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

const DEFAULT_SPECIFICATIONS = [
  "Spicy",
  "Extra spicy",
  "Super spicy",
  "Medium spicy",
  "Little spicy",
  "Mild",
  "Gravy",
  "Dry",
  "Semi Gravy",
  "Extra Roasted",
  "no pepper",
  "less oil",
  "takeaway",
];

export interface ItemSpecificationDTO {
  id: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
}

/**
 * Fetches item specifications from PostgreSQL.
 * Automatically seeds the default list if the table is empty, and falls back
 * gracefully if the database migration hasn't been pushed yet.
 */
export async function getItemSpecifications(onlyActive = false): Promise<ItemSpecificationDTO[]> {
  try {
    let specs = await prisma.itemSpecification.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    if (specs.length === 0) {
      await prisma.itemSpecification.createMany({
        data: DEFAULT_SPECIFICATIONS.map((name, idx) => ({
          name,
          isActive: true,
          sortOrder: idx + 1,
        })),
        skipDuplicates: true,
      });
      specs = await prisma.itemSpecification.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      });
    }

    const filtered = onlyActive ? specs.filter((s) => s.isActive) : specs;
    return filtered.map((s) => ({
      id: s.id,
      name: s.name,
      isActive: s.isActive,
      sortOrder: s.sortOrder,
    }));
  } catch (err) {
    console.warn("ItemSpecification query fallback:", err);
    return DEFAULT_SPECIFICATIONS.map((name, idx) => ({
      id: `default-${idx}`,
      name,
      isActive: true,
      sortOrder: idx + 1,
    }));
  }
}

export async function createItemSpecification(name: string, sortOrder?: number) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return {
        success: false,
        error: "Unauthorized. Only Admin and Owner can manage item specifications.",
      };
    }

    const trimmed = name.trim();
    if (!trimmed) {
      return { success: false, error: "Specification name is required." };
    }

    const existing = await prisma.itemSpecification.findFirst({
      where: { name: { equals: trimmed, mode: "insensitive" } },
    });
    if (existing) {
      return { success: false, error: `Specification "${trimmed}" already exists.` };
    }

    const maxOrder = await prisma.itemSpecification.aggregate({
      _max: { sortOrder: true },
    });
    const nextOrder = sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1;

    await prisma.itemSpecification.create({
      data: {
        name: trimmed,
        sortOrder: nextOrder,
        isActive: true,
      },
    });

    revalidatePath("/management/settings");
    revalidatePath("/pos");
    return { success: true };
  } catch (error) {
    console.error("Create ItemSpecification Error:", error);
    return { success: false, error: "Failed to create specification." };
  }
}

export async function updateItemSpecification(
  id: string,
  name: string,
  isActive: boolean,
  sortOrder?: number
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return {
        success: false,
        error: "Unauthorized. Only Admin and Owner can update item specifications.",
      };
    }

    const trimmed = name.trim();
    if (!trimmed) {
      return { success: false, error: "Specification name is required." };
    }

    const existing = await prisma.itemSpecification.findFirst({
      where: {
        name: { equals: trimmed, mode: "insensitive" },
        NOT: { id },
      },
    });
    if (existing) {
      return { success: false, error: `Specification "${trimmed}" already exists.` };
    }

    await prisma.itemSpecification.update({
      where: { id },
      data: {
        name: trimmed,
        isActive,
        ...(sortOrder !== undefined ? { sortOrder } : {}),
      },
    });

    revalidatePath("/management/settings");
    revalidatePath("/pos");
    return { success: true };
  } catch (error) {
    console.error("Update ItemSpecification Error:", error);
    return { success: false, error: "Failed to update specification." };
  }
}

export async function deleteItemSpecification(id: string) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
      return {
        success: false,
        error: "Unauthorized. Only Admin and Owner can delete item specifications.",
      };
    }

    await prisma.itemSpecification.delete({ where: { id } });

    revalidatePath("/management/settings");
    revalidatePath("/pos");
    return { success: true };
  } catch (error) {
    console.error("Delete ItemSpecification Error:", error);
    return { success: false, error: "Failed to delete specification." };
  }
}
