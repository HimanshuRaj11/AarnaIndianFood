import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import RegisterStaffModal from "./_components/RegisterStaffModal";
import StaffTable from "./_components/StaffTable";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";

export default async function StaffPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== "ADMIN" && user.role !== "MANAGER" && user.role !== "OWNER")) {
    return (
      <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <h2 className="text-2xl font-bold text-red-500 mb-2">Access Denied</h2>
        <p className="text-zinc-400">
          Only authenticated System Administrators or Managers can access the staff directory.
        </p>
      </div>
    );
  }

  const isAdminOrOwner = user.role === "ADMIN" || user.role === "OWNER";

  // Fetch users with full relations
  const dbUsers = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      branch: { select: { id: true, name: true } },
      receiptPrinter: { select: { id: true, name: true } },
      kotPrinter: { select: { id: true, name: true } },
    },
  });

  const dbBranches = await prisma.branch.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const staffList = dbUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone || "",
    avatarUrl: u.avatarUrl || null,
    isActive: u.isActive,
    department: u.department || "",
    designation: u.designation || "",
    branchId: u.branchId || "",
    branchName:
      u.role === "ADMIN" || u.role === "OWNER"
        ? "All Branches"
        : u.branch?.name || "Global / Unassigned",
    receiptPrinterName: u.receiptPrinter?.name || "Not Configured",
    kotPrinterName: u.kotPrinter?.name || "Not Configured",
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  }));

  const branches = dbBranches.map((b) => ({
    id: b.id,
    name: b.name,
  }));

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Staff Management</h1>
          <p className="text-zinc-400 text-sm mt-1">
            {isAdminOrOwner
              ? "Manage credentials, assign branch rules, and configure accounts across branches."
              : "View staff directory and operating roles across branches."}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <RefreshButton label="Refresh Staff" title="Refresh staff member accounts" />
          {isAdminOrOwner && <RegisterStaffModal branches={branches} />}
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-300">Active Directory</h3>
          <span className="text-xs text-zinc-500 font-medium">
            {staffList.length} staff member{staffList.length !== 1 ? "s" : ""} enrolled
          </span>
        </div>
        <StaffTable
          staffList={staffList}
          currentUserId={user.userId}
          currentUserRole={user.role}
          branches={branches}
        />
      </div>
    </div>
  );
}
