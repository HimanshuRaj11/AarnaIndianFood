"use server";

import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { deleteFileFromStorage } from "@/lib/storage";

export async function createProduct(formData: FormData) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only Admin or Owner can create products." };
    }

    const name = formData.get("name") as string;
    const code = formData.get("code") as string;
    const price = Number(formData.get("price"));
    const description = formData.get("description") as string;
    const categoryInput = formData.get("category") as string;
    const categoriesRaw = formData.get("categories") as string;
    const branchId = formData.get("branchId") as string; // Optional (empty means global)

    let categoriesList: string[] = [];
    if (categoriesRaw) {
      try {
        const parsed = JSON.parse(categoriesRaw);
        if (Array.isArray(parsed)) categoriesList = parsed.filter(Boolean);
      } catch (e) {
        categoriesList = categoriesRaw.split(",").map((c) => c.trim()).filter(Boolean);
      }
    }
    if (categoryInput && !categoriesList.includes(categoryInput)) {
      categoriesList.unshift(categoryInput);
    }
    const primaryCategory = categoriesList[0] || categoryInput || "Uncategorized";

    const imagesRaw = formData.get("images") as string;
    let imagesList: string[] = [];
    if (imagesRaw) {
      try {
        const parsed = JSON.parse(imagesRaw);
        if (Array.isArray(parsed)) imagesList = parsed.filter(Boolean);
      } catch (e) {
        imagesList = imagesRaw.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }
    const singleImageUrl = formData.get("imageUrl") as string;
    if (singleImageUrl && !imagesList.includes(singleImageUrl)) {
      imagesList.unshift(singleImageUrl);
    }
    const primaryImage = imagesList[0] || singleImageUrl || null;

    if (!name || !code || price === undefined || categoriesList.length === 0) {
      return { success: false, error: "Missing required fields (Name, Code, Price, or Category)." };
    }

    // Check if code already exists
    const existing = await prisma.product.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (existing) {
      return { success: false, error: `Product code "${code}" already exists.` };
    }

    await prisma.product.create({
      data: {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        price,
        description: description || null,
        category: primaryCategory,
        categories: categoriesList,
        imageUrl: primaryImage,
        images: imagesList,
        branchId: branchId || null,
        isAvailable: true,
      },
    });

    revalidatePath("/management/products");
    revalidatePath("/pos");
    revalidatePath("/menu");
    return { success: true };
  } catch (error: any) {
    console.error("Create Product Error:", error);
    return { success: false, error: "Failed to create product." };
  }
}

export async function updateProduct(id: string, formData: FormData) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only Admin or Owner can update products." };
    }

    const name = formData.get("name") as string;
    const code = formData.get("code") as string;
    const price = Number(formData.get("price"));
    const description = formData.get("description") as string;
    const categoryInput = formData.get("category") as string;
    const categoriesRaw = formData.get("categories") as string;
    const branchId = formData.get("branchId") as string; // Optional (empty means global)
    const isAvailable = formData.get("isAvailable") === "true";

    let categoriesList: string[] = [];
    if (categoriesRaw) {
      try {
        const parsed = JSON.parse(categoriesRaw);
        if (Array.isArray(parsed)) categoriesList = parsed.filter(Boolean);
      } catch (e) {
        categoriesList = categoriesRaw.split(",").map((c) => c.trim()).filter(Boolean);
      }
    }
    if (categoryInput && !categoriesList.includes(categoryInput)) {
      categoriesList.unshift(categoryInput);
    }
    const primaryCategory = categoriesList[0] || categoryInput || "Uncategorized";

    const imagesRaw = formData.get("images") as string;
    let imagesList: string[] = [];
    if (imagesRaw) {
      try {
        const parsed = JSON.parse(imagesRaw);
        if (Array.isArray(parsed)) imagesList = parsed.filter(Boolean);
      } catch (e) {
        imagesList = imagesRaw.split(",").map((s) => s.trim()).filter(Boolean);
      }
    }
    const singleImageUrl = formData.get("imageUrl") as string;
    if (singleImageUrl && !imagesList.includes(singleImageUrl)) {
      imagesList.unshift(singleImageUrl);
    }
    const primaryImage = imagesList[0] || singleImageUrl || null;

    if (!name || !code || price === undefined || categoriesList.length === 0) {
      return { success: false, error: "Missing required fields (Name, Code, Price, or Category)." };
    }

    // Check if code already exists on another product
    const existing = await prisma.product.findFirst({
      where: {
        code: code.trim().toUpperCase(),
        NOT: { id },
      },
    });
    if (existing) {
      return { success: false, error: `Product code "${code}" is already in use by another product.` };
    }

    // Fetch previous images so we can remove any orphaned files from R2/S3
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: { imageUrl: true, images: true },
    });

    await prisma.product.update({
      where: { id },
      data: {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        price,
        description: description || null,
        category: primaryCategory,
        categories: categoriesList,
        imageUrl: primaryImage,
        images: imagesList,
        branchId: branchId || null,
        isAvailable,
      },
    });

    if (existingProduct) {
      const oldUrls = new Set<string>([
        ...(existingProduct.images || []),
        ...(existingProduct.imageUrl ? [existingProduct.imageUrl] : []),
      ]);
      const newUrls = new Set<string>([
        ...imagesList,
        ...(primaryImage ? [primaryImage] : []),
      ]);
      for (const oldUrl of oldUrls) {
        if (!newUrls.has(oldUrl)) {
          await deleteFileFromStorage(oldUrl);
        }
      }
    }

    revalidatePath("/management/products");
    revalidatePath("/pos");
    revalidatePath("/menu");
    return { success: true };
  } catch (error: any) {
    console.error("Update Product Error:", error);
    return { success: false, error: "Failed to update product." };
  }
}

export async function deleteProduct(id: string) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "OWNER")) {
      return { success: false, error: "Unauthorized. Only Admin or Owner can delete products." };
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
      select: { imageUrl: true, images: true },
    });

    await prisma.product.delete({ where: { id } });

    if (existingProduct) {
      const urls = new Set<string>([
        ...(existingProduct.images || []),
        ...(existingProduct.imageUrl ? [existingProduct.imageUrl] : []),
      ]);
      for (const url of urls) {
        await deleteFileFromStorage(url);
      }
    }

    revalidatePath("/management/products");
    revalidatePath("/pos");
    revalidatePath("/menu");
    return { success: true };
  } catch (error: any) {
    console.error("Delete Product Error:", error);
    return { success: false, error: "Failed to delete product." };
  }
}
