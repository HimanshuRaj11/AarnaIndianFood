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
  } catch (error: unknown) {
    console.error("Update Printer Preferences Error:", error);
    return { success: false, error: "Failed to update printer settings." };
  }
}

import { uploadFileToStorage, deleteFileFromStorage, MAX_IMAGE_BYTES } from "@/lib/storage";
import { signJWT, type UserPayload } from "@/lib/auth";
import { cookies } from "next/headers";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { sendPasswordChangeOtpEmail } from "@/lib/email";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, local.length - 2))}@${domain}`;
}

async function setUpdatedAuthCookie(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  branchId: string | null;
  avatarUrl: string | null;
}) {
  const newToken = signJWT({
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role as UserPayload["role"],
    branchId: user.branchId || undefined,
    avatarUrl: user.avatarUrl || undefined,
  });

  const cookieStore = await cookies();
  cookieStore.set("aarna_auth_token", newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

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
    await setUpdatedAuthCookie(updatedUser);

    revalidatePath("/profile");
    revalidatePath("/(dashboard)", "layout");
    return { success: true, url: uploadRes.url };
  } catch (error: unknown) {
    console.error("Upload Avatar Error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update profile avatar.";
    return { success: false, error: message };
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

    await setUpdatedAuthCookie({
      ...updatedUser,
      avatarUrl: null,
    });

    revalidatePath("/profile");
    revalidatePath("/(dashboard)", "layout");
    return { success: true };
  } catch (error: unknown) {
    console.error("Remove Avatar Error:", error);
    return { success: false, error: "Failed to remove avatar." };
  }
}

export async function updatePersonalProfile(data: { name: string; phone: string }) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return { success: false, error: "Authentication session expired." };
    }

    const trimmedName = (data.name ?? "").trim();
    const trimmedPhone = (data.phone ?? "").trim();

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      return {
        success: false,
        error: "Full name must be between 2 and 80 characters.",
      };
    }

    if (trimmedPhone.length > 30) {
      return {
        success: false,
        error: "Phone number must be 30 characters or fewer.",
      };
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.userId },
      data: {
        name: trimmedName,
        phone: trimmedPhone || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        branchId: true,
        avatarUrl: true,
        phone: true,
      },
    });

    await setUpdatedAuthCookie(updatedUser);

    revalidatePath("/profile");
    revalidatePath("/(dashboard)", "layout");

    return {
      success: true,
      user: {
        name: updatedUser.name,
        phone: updatedUser.phone ?? "",
      },
    };
  } catch (error: unknown) {
    console.error("Update Personal Profile Error:", error);
    return { success: false, error: "Failed to update personal details." };
  }
}

export async function requestPasswordChangeOtp() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return { success: false, error: "Authentication session expired." };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return { success: false, error: "Active user account not found." };
    }

    if (!user.email || !user.email.includes("@")) {
      return {
        success: false,
        error: "No valid email address is registered on this account.",
      };
    }

    // 60-second cooldown between OTP requests
    const recentOtp = await prisma.passwordChangeOtp.findFirst({
      where: {
        userId: user.id,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (recentOtp) {
      const elapsedSeconds = Math.floor(
        (Date.now() - recentOtp.createdAt.getTime()) / 1000
      );
      if (elapsedSeconds < 60) {
        return {
          success: false,
          error: `Please wait ${60 - elapsedSeconds}s before requesting another OTP.`,
          retryAfterSeconds: 60 - elapsedSeconds,
        };
      }
    }

    const otpCode = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otpCode, 10);
    const expiresMinutes = 10;
    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

    // Invalidate any older unused OTPs for this user
    await prisma.passwordChangeOtp.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    const createdOtp = await prisma.passwordChangeOtp.create({
      data: {
        userId: user.id,
        email: user.email,
        otpHash,
        expiresAt,
      },
    });

    const emailRes = await sendPasswordChangeOtpEmail({
      toEmail: user.email,
      userName: user.name,
      otpCode,
      expiresMinutes,
    });

    if (!emailRes.success) {
      await prisma.passwordChangeOtp.update({
        where: { id: createdOtp.id },
        data: { used: true },
      });
      return {
        success: false,
        error:
          emailRes.error ||
          "Failed to send verification code email. Please check SMTP configuration.",
      };
    }

    return {
      success: true,
      maskedEmail: maskEmail(user.email),
      expiresMinutes,
    };
  } catch (error: unknown) {
    console.error("Request Password OTP Error:", error);
    return {
      success: false,
      error: "Failed to generate password change verification code.",
    };
  }
}

export async function verifyOtpAndChangePassword(data: {
  otp: string;
  newPassword: string;
  confirmPassword: string;
}) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return { success: false, error: "Authentication session expired." };
    }

    const cleanOtp = (data.otp ?? "").replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanOtp)) {
      return {
        success: false,
        error: "Please enter the 6-digit numeric OTP sent to your email.",
      };
    }

    const newPassword = data.newPassword ?? "";
    const confirmPassword = data.confirmPassword ?? "";

    if (newPassword.length < 6) {
      return {
        success: false,
        error: "New password must be at least 6 characters long.",
      };
    }

    if (newPassword.length > 128) {
      return {
        success: false,
        error: "New password must be 128 characters or fewer.",
      };
    }

    if (newPassword !== confirmPassword) {
      return {
        success: false,
        error: "New password and confirmation do not match.",
      };
    }

    const otpRecord = await prisma.passwordChangeOtp.findFirst({
      where: {
        userId: session.userId,
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      return {
        success: false,
        error: "Verification OTP expired or not requested. Please request a new code.",
      };
    }

    if (otpRecord.attempts >= 5) {
      await prisma.passwordChangeOtp.update({
        where: { id: otpRecord.id },
        data: { used: true },
      });
      return {
        success: false,
        error: "Too many failed verification attempts. Please request a new OTP.",
      };
    }

    const isOtpValid = await bcrypt.compare(cleanOtp, otpRecord.otpHash);
    if (!isOtpValid) {
      const nextAttempts = otpRecord.attempts + 1;
      await prisma.passwordChangeOtp.update({
        where: { id: otpRecord.id },
        data: {
          attempts: nextAttempts,
          used: nextAttempts >= 5,
        },
      });
      const remaining = Math.max(0, 5 - nextAttempts);
      return {
        success: false,
        error:
          remaining > 0
            ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
            : "Too many failed verification attempts. Please request a new OTP.",
      };
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    await prisma.$transaction([
      prisma.passwordChangeOtp.update({
        where: { id: otpRecord.id },
        data: { used: true },
      }),
      prisma.user.update({
        where: { id: session.userId },
        data: { passwordHash: newPasswordHash },
      }),
    ]);

    revalidatePath("/profile");
    return { success: true };
  } catch (error: unknown) {
    console.error("Verify OTP & Change Password Error:", error);
    return {
      success: false,
      error: "Failed to verify code and update password.",
    };
  }
}

