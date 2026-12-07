"use server";

import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const staffSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["ADMIN", "MANAGER", "STAFF", "OWNER"]),
  branchId: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
});

export async function registerStaffMember(prevState: any, formData: FormData) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "OWNER")) {
      return { success: false, error: "Unauthorized: Only Admins can register new members." };
    }

    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const role = formData.get("role") as string;
    const rawBranchId = ((formData.get("branchId") as string) || "").trim();
    const branchId = rawBranchId || null;
    const phone = ((formData.get("phone") as string) || "").trim() || null;
    const department = (formData.get("department") as string) || null;
    const designation = (formData.get("designation") as string) || null;

    const validated = staffSchema.safeParse({ name, email, password, role, branchId, department, designation });
    if (!validated.success) {
      return {
        success: false,
        error: Object.values(validated.error.flatten().fieldErrors).flat().join(", "),
      };
    }

    if ((role === "STAFF" || role === "MANAGER") && !branchId) {
      return {
        success: false,
        error: "Branch assignment is required for Staff and Manager roles.",
      };
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (existingUser) {
      return { success: false, error: "A user with this email address already exists." };
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role: role as any,
        branchId,
        phone,
        department,
        designation,
      },
    });

    revalidatePath("/management/staff");
    return { success: true };
  } catch (error: any) {
    console.error("Staff Registration Error:", error);
    return { success: false, error: "An unexpected error occurred during registration." };
  }
}

export async function updateStaffMember(prevState: any, formData: FormData) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "OWNER")) {
      return { success: false, error: "Unauthorized: Only Admins can edit staff details or update passwords." };
    }

    const userId = formData.get("userId") as string;
    if (!userId) {
      return { success: false, error: "Missing staff identifier." };
    }

    const name = (formData.get("name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const role = formData.get("role") as string;
    const branchId = (formData.get("branchId") as string) || null;
    const phone = ((formData.get("phone") as string) || "").trim() || null;
    const department = ((formData.get("department") as string) || "").trim() || null;
    const designation = ((formData.get("designation") as string) || "").trim() || null;
    const isActive = formData.get("isActive") === "true";
    const newPassword = ((formData.get("newPassword") as string) || "").trim();

    if (!name || name.length < 2) {
      return { success: false, error: "Name must be at least 2 characters." };
    }
    if (!email || !email.includes("@")) {
      return { success: false, error: "Please enter a valid email address." };
    }
    if (!["ADMIN", "MANAGER", "STAFF", "OWNER"].includes(role)) {
      return { success: false, error: "Invalid role selected." };
    }
    if ((role === "STAFF" || role === "MANAGER") && !branchId) {
      return {
        success: false,
        error: "Branch assignment is required for Staff and Manager roles.",
      };
    }

    // Check if another user already has this email
    const emailConflict = await prisma.user.findFirst({
      where: {
        email: email,
        id: { not: userId },
      },
    });
    if (emailConflict) {
      return { success: false, error: `Email address "${email}" is already in use by another user.` };
    }

    // Build update payload
    const updateData: any = {
      name,
      email,
      role: role as any,
      branchId: branchId || null,
      phone,
      department,
      designation,
      isActive,
    };

    // If new password is provided, validate and hash it
    if (newPassword) {
      if (newPassword.length < 6) {
        return { success: false, error: "New password must be at least 6 characters long." };
      }
      const salt = await bcrypt.genSalt(10);
      updateData.passwordHash = await bcrypt.hash(newPassword, salt);
    }

    await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    revalidatePath("/management/staff");
    return { success: true };
  } catch (error: any) {
    console.error("Update Staff Error:", error);
    return { success: false, error: "An unexpected error occurred while updating staff details." };
  }
}

export async function deleteStaffMember(userId: string) {
  try {
    const admin = await getCurrentUser();
    if (!admin || (admin.role !== "ADMIN" && admin.role !== "OWNER")) {
      return { success: false, error: "Unauthorized: Only Admins can remove members." };
    }

    // Prevent admin from deleting themselves
    if (admin.userId === userId) {
      return { success: false, error: "Cannot delete your own admin account." };
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    revalidatePath("/management/staff");
    return { success: true };
  } catch (error: any) {
    console.error("Delete Staff Error:", error);
    return { success: false, error: "Failed to delete staff member." };
  }
}

