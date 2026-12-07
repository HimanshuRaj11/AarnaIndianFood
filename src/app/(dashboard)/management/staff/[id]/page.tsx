import React from "react";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft, UserX } from "lucide-react";
import StaffProfileClient from "./_components/StaffProfileClient";
import { DetailedStaffMember } from "../_components/StaffDetailsModal";
import { Invoice } from "@/app/(dashboard)/management/invoices/types";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function StaffMemberProfilePage({ params }: PageProps) {
  const { id } = await params;
  const currentUser = await getCurrentUser();

  if (
    !currentUser ||
    (currentUser.role !== "ADMIN" &&
      currentUser.role !== "MANAGER" &&
      currentUser.role !== "OWNER")
  ) {
    return (
      <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <h2 className="text-2xl font-bold text-red-500 mb-2">Access Denied</h2>
        <p className="text-zinc-400">
          Only authenticated System Administrators and Managers can view staff profiles and invoices.
        </p>
      </div>
    );
  }

  const isAdmin = currentUser.role === "ADMIN" || currentUser.role === "OWNER";
  const isManager = currentUser.role === "MANAGER";

  // Fetch staff member profile
  const staffUser = await prisma.user.findUnique({
    where: { id },
    include: {
      branch: { select: { id: true, name: true } },
      receiptPrinter: { select: { id: true, name: true } },
      kotPrinter: { select: { id: true, name: true } },
    },
  });

  if (!staffUser) {
    return (
      <div className="p-8 max-w-md mx-auto mt-16 bg-zinc-900 border border-zinc-800 rounded-2xl text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-zinc-800 mx-auto flex items-center justify-center text-zinc-400">
          <UserX className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-white">Staff Member Not Found</h2>
        <p className="text-zinc-400 text-xs">
          The requested staff member profile does not exist or has been removed from the system.
        </p>
        <Link
          href="/management/staff"
          className="inline-flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Staff Directory</span>
        </Link>
      </div>
    );
  }

  // Fetch all invoices billed by this staff member
  const dbInvoices = await prisma.invoice.findMany({
    where: {
      billedById: staffUser.id,
      invoiceStatus: { not: "HELD" },
      ...(isAdmin ? {} : { delete: false }),
    },
    orderBy: { createdAt: "desc" },
    include: {
      branch: { select: { id: true, name: true, street: true, city: true, phone: true, email: true } },
      items: true,
      kots: { select: { id: true, kotNo: true, tableNo: true, status: true, createdAt: true } },
    },
  });

  // Fetch company & branches
  const company = await prisma.company.findFirst();
  const dbBranches = await prisma.branch.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const currencySymbol = company?.currencySymbol || "$";

  // Compute KPIs (calculated on active invoices)
  const activeInvoices = dbInvoices.filter((inv) => !inv.delete);
  const totalInvoices = activeInvoices.length;
  const totalRevenue = activeInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalCashRevenue = activeInvoices
    .filter((inv) => inv.paymentMode.toUpperCase() === "CASH")
    .reduce((sum, inv) => sum + inv.total, 0);
  const totalDigitalRevenue = totalRevenue - totalCashRevenue;
  const avgOrderValue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;

  // Format Staff Details
  const staffData: DetailedStaffMember = {
    id: staffUser.id,
    name: staffUser.name,
    email: staffUser.email,
    role: staffUser.role,
    phone: staffUser.phone || "",
    isActive: staffUser.isActive,
    department: staffUser.department || "",
    designation: staffUser.designation || "",
    branchId: staffUser.branchId || "",
    branchName:
      staffUser.role === "ADMIN" || staffUser.role === "OWNER"
        ? "All Branches"
        : staffUser.branch?.name || "Global / Unassigned",
    receiptPrinterName: staffUser.receiptPrinter?.name || "Not Configured",
    kotPrinterName: staffUser.kotPrinter?.name || "Not Configured",
    createdAt: staffUser.createdAt.toISOString(),
    updatedAt: staffUser.updatedAt.toISOString(),
  };

  // Format Invoices for Document Modal and table
  const formattedInvoices: Invoice[] = dbInvoices.map((inv) => {
    // Extract tableNo from notes if formatted as "Table: 4"
    let tableNo: string | null = null;
    if (inv.notes && inv.notes.startsWith("Table:")) {
      tableNo = inv.notes.replace("Table:", "").trim();
    }

    return {
      id: inv.id,
      invoiceId: inv.invoiceId,
      invoiceIdTrack: inv.invoiceIdTrack,
      clientName: inv.clientName || "",
      clientPhone: inv.clientPhone || "",
      subtotal: inv.subtotal,
      discount: inv.discount,
      taxAmount: inv.taxAmount,
      total: inv.total,
      paymentMode: inv.paymentMode,
      isDeleted: inv.delete,
      cashier: staffUser.name,
      createdAt: inv.createdAt.toISOString(),
      itemsCount: inv.items.reduce((sum, item) => sum + item.quantity, 0),
      items: inv.items.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        total: item.total,
        category: item.category,
        categories: item.categories || [],
      })),
      branch: inv.branch
        ? {
            id: inv.branch.id,
            name: inv.branch.name,
            street: inv.branch.street,
            city: inv.branch.city,
            phone: inv.branch.phone,
            email: inv.branch.email,
          }
        : null,
      branchId: inv.branchId,
      notes: inv.notes,
      invoiceStatus: inv.invoiceStatus,
      tableNo,
      kotsCount: inv.kots ? inv.kots.length : 0,
      kots: inv.kots
        ? inv.kots.map((k) => ({
            id: k.id,
            kotNo: k.kotNo,
            tableNo: k.tableNo,
            createdAt: k.createdAt.toISOString(),
            status: k.status,
          }))
        : [],
    };
  });

  const branches = dbBranches.map((b) => ({ id: b.id, name: b.name }));

  return (
    <div className="p-6 md:p-8">
      <StaffProfileClient
        staff={staffData}
        invoices={formattedInvoices}
        company={company ? JSON.parse(JSON.stringify(company)) : null}
        currencySymbol={currencySymbol}
        branches={branches}
        isAdmin={isAdmin}
        isManager={isManager}
        kpis={{
          totalInvoices,
          totalRevenue,
          totalCashRevenue,
          totalDigitalRevenue,
          avgOrderValue,
        }}
      />
    </div>
  );
}
