import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import InvoiceList from "./_components/InvoiceList";
import { redirect } from "next/navigation";
import { Building2 } from "lucide-react";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";

export const revalidate = 0; // Dynamic data for real-time invoice reviews

export default async function InvoicesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const isAdmin = user.role === "ADMIN" || user.role === "OWNER";

  let branchList: { id: string; name: string }[] = [];
  let initialBranchId = "";
  let userBranchName: string | undefined;

  if (isAdmin) {
    // Admin / Owner has access to all active branches
    const branches = await prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });

    branchList = branches.map((b) => ({ id: b.id, name: b.name }));

    // Admin / Owner default to "ALL" branches consolidated with option to filter
    initialBranchId = "ALL";
  } else {
    // Staff & Manager access: strictly restricted to their assigned branch
    let branchId = user.branchId;
    if (!branchId) {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.userId },
        select: { branchId: true },
      });
      branchId = dbUser?.branchId || undefined;
    }

    if (!branchId) {
      return (
        <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl">
          <h2 className="text-2xl font-bold text-amber-500 mb-2">Branch Context Required</h2>
          <p className="text-zinc-400">
            Your user profile does not have an assigned branch. Please contact your system administrator to assign your profile to an operating branch to view invoices.
          </p>
        </div>
      );
    }

    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { id: true, name: true },
    });

    if (!branch) {
      return (
        <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl">
          <h2 className="text-2xl font-bold text-red-500 mb-2">Assigned Branch Not Found</h2>
          <p className="text-zinc-400">
            The branch linked to your account could not be found. Please contact your system administrator.
          </p>
        </div>
      );
    }

    branchList = [{ id: branch.id, name: branch.name }];
    initialBranchId = branch.id;
    userBranchName = branch.name;
  }

  // Fetch initial invoices for the determined initialBranchId (exclude unfinalized HELD bills)
  const whereClause: any = {
    invoiceStatus: { not: "HELD" },
  };
  if (!isAdmin) {
    whereClause.delete = false;
  }
  if (initialBranchId && initialBranchId !== "ALL") {
    whereClause.branchId = initialBranchId;
  }

  const initialInvoices = await prisma.invoice.findMany({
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
        select: { name: true },
      },
      kots: {
        select: { id: true, tableNo: true, kotNo: true, createdAt: true, status: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const formattedInvoices = initialInvoices.map((inv) => ({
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
    kots: isAdmin ? (inv.kots?.map((k: any) => ({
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
    itemsCount: inv.items.reduce((sum: number, item: any) => sum + item.quantity, 0),
    items: inv.items.map((item: any) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      total: item.total,
      category: item.category || null,
      categories: item.categories || [],
    })),
  }));

  const company = await prisma.company.findFirst();
  const currencySymbol = company?.currencySymbol || "$";

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-[1200px] mx-auto">
      <div className="border-b border-zinc-800/80 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {isAdmin ? "Invoices & Billing Console" : "Branch Invoices & Billing"}
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            {isAdmin
              ? "Review bills in full document format, download official PDFs, print receipts, and manage audit serial codes."
              : `Review bills, inspect receipt details, and download or print documents for ${userBranchName || "your branch"}.`}
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto flex-wrap">
          {!isAdmin && userBranchName && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300">
              <Building2 className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-semibold text-white">{userBranchName}</span>
            </div>
          )}
          <RefreshButton title="Refresh invoice data" />
        </div>
      </div>

      <InvoiceList 
        branches={branchList} 
        initialInvoices={formattedInvoices} 
        initialBranchId={initialBranchId} 
        currencySymbol={currencySymbol}
        canManage={isAdmin}
        userBranchName={userBranchName}
        company={company ? {
          id: company.id,
          name: company.name,
          street: company.street,
          city: company.city,
          state: company.state,
          country: company.country,
          zipCode: company.zipCode,
          email: company.email,
          phone: company.phone,
          website: company.website,
          VATNumber: company.VATNumber,
          logoUrl: company.logoUrl,
          currencyName: company.currencyName,
          currencyCode: company.currencyCode,
          currencySymbol: company.currencySymbol,
        } : null}
      />
    </div>
  );
}
