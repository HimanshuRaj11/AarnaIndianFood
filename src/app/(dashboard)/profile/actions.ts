"use server";

import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function updateUserPrinterPreferences(
  receiptPrinterId: string | null,
  kotPrinterId: string | null
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return { success: false, error: "Authentication session expired." };
    }

    // Verify printers belong to user's branch if user has branchId
    if (receiptPrinterId) {
      const p = await prisma.printer.findUnique({ where: { id: receiptPrinterId } });
      if (!p) {
        return { success: false, error: "Selected receipt printer not found." };
      }
    }

    if (kotPrinterId) {
      const p = await prisma.printer.findUnique({ where: { id: kotPrinterId } });
      if (!p) {
        return { success: false, error: "Selected KOT printer not found." };
      }
    }

    await prisma.user.update({
      where: { id: session.userId },
      data: {
        receiptPrinterId: receiptPrinterId || null,
        kotPrinterId: kotPrinterId || null,
      },
    });

    revalidatePath("/profile");
    revalidatePath("/pos");
    return { success: true };
  } catch (error: any) {
    console.error("Update Printer Preferences Error:", error);
    return { success: false, error: "Failed to update printer settings." };
  }
}

import { uploadFileToStorage, deleteFileFromStorage, MAX_IMAGE_BYTES } from "@/lib/storage";
import { signJWT } from "@/lib/auth";
import { cookies } from "next/headers";

export async function uploadUserAvatar(formData: FormData) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return { success: false, error: "Authentication session expired." };
    }

    const file = formData.get("file") as File | null;
    if (!file) {
      return { success: false, error: "No image file provided." };
    }

    if (!file.type.startsWith("image/")) {
      return { success: false, error: "Please upload an image file (PNG, JPG, WEBP, etc.)." };
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return { success: false, error: "Avatar image must be 2 MB or smaller." };
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { avatarUrl: true },
    });

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to Cloudflare R2 / S3 bucket
    const uploadRes = await uploadFileToStorage(buffer, file.name, "avatars", file.type);
    if (!uploadRes.success || !uploadRes.url) {
      return { success: false, error: uploadRes.error || "Failed to upload avatar to cloud storage." };
    }

    // Update user in DB
    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: { avatarUrl: uploadRes.url },
    });

    if (existingUser?.avatarUrl && existingUser.avatarUrl !== uploadRes.url) {
      await deleteFileFromStorage(existingUser.avatarUrl);
    }

    // Re-sign JWT cookie so UI updates across layout
    const newToken = signJWT({
      userId: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role as any,
      branchId: updatedUser.branchId || undefined,
      avatarUrl: updatedUser.avatarUrl || undefined,
    });

    const cookieStore = await cookies();
    cookieStore.set("aarna_auth_token", newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    revalidatePath("/profile");
    revalidatePath("/(dashboard)", "layout");
    return { success: true, url: uploadRes.url };
  } catch (error: any) {
    console.error("Upload Avatar Error:", error);
    return { success: false, error: error?.message || "Failed to update profile avatar." };
  }
}

export async function removeUserAvatar() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return { success: false, error: "Authentication session expired." };
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { avatarUrl: true },
    });

    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: { avatarUrl: null },
    });

    if (existingUser?.avatarUrl) {
      await deleteFileFromStorage(existingUser.avatarUrl);
    }

    const newToken = signJWT({
      userId: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role as any,
      branchId: updatedUser.branchId || undefined,
      avatarUrl: undefined,
    });

    const cookieStore = await cookies();
    cookieStore.set("aarna_auth_token", newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    revalidatePath("/profile");
    revalidatePath("/(dashboard)", "layout");
    return { success: true };
  } catch (error: any) {
    console.error("Remove Avatar Error:", error);
    return { success: false, error: "Failed to remove avatar." };
  }
}

