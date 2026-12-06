import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import DashboardStats from "./_components/DashboardStats";
import { redirect } from "next/navigation";
import { MonthlyBarData } from "./_components/SixMonthBarGraph";

interface PageProps {
  searchParams?: Promise<{ branchId?: string }>;
}

export default async function OverviewPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const isPrivileged = user.role === "ADMIN" || user.role === "OWNER";

  // If non-privileged and has no branch association, block access with friendly error
  if (!isPrivileged && !user.branchId) {
    return (
      <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <h2 className="text-2xl font-bold text-red-500 mb-2">Branch Context Required</h2>
        <p className="text-zinc-400">
          Your user profile does not hold an active branch association. 
          Please contact your System Administrator to assign your profile to an operating branch.
        </p>
      </div>
    );
  }

  // 1. Fetch available branches based on role permission
  // ADMIN and OWNER can view both branches; others can ONLY view their own branch!
  const allBranches = isPrivileged
    ? await prisma.branch.findMany({
        where: { active: true },
        select: { id: true, name: true },
        orderBy: { name: "asc" }
      })
    : await prisma.branch.findMany({
        where: { id: user.branchId!, active: true },
        select: { id: true, name: true }
      });

  // 2. Determine target branch filter
  const rawBranchParam = params?.branchId;
  const validBranchSelected = rawBranchParam && allBranches.some((b) => b.id === rawBranchParam);
  
  const selectedBranchId = isPrivileged
    ? (validBranchSelected ? rawBranchParam! : "all")
    : user.branchId!;

  const isAllBranches = isPrivileged && selectedBranchId === "all";
  const branchFilter = isAllBranches ? undefined : selectedBranchId;

  // Active branch display label
  const branchName = isAllBranches
    ? "Both Branches (All Outlets)"
    : allBranches.find((b) => b.id === selectedBranchId)?.name || "Branch Overview";

  // 3. Gross sales metrics using Prisma aggregate
  const invoiceStats = await prisma.invoice.aggregate({
    where: { 
      delete: false,
      invoiceStatus: { not: "HELD" },
      ...(branchFilter ? { branchId: branchFilter } : {})
    },
    _sum: { total: true },
    _count: { id: true },
    _avg: { total: true }
  });

  const stats = {
    totalRevenue: invoiceStats._sum.total || 0,
    totalOrders: invoiceStats._count.id || 0,
    avgOrderValue: invoiceStats._avg.total || 0,
    activeKOTs: 0
  };

  // Fetch count of active KOTs (pending or preparing)
  stats.activeKOTs = await prisma.kOT.count({
    where: {
      status: { in: ["PENDING", "PREPARING"] },
      ...(branchFilter ? { branchId: branchFilter } : {})
    }
  });

  // 4. Category breakdown aggregation
  const invoiceItems = await prisma.invoiceItem.findMany({
    where: {
      invoice: {
        delete: false,
        invoiceStatus: { not: "HELD" },
        ...(branchFilter ? { branchId: branchFilter } : {})
      }
    },
    select: {
      productId: true,
      quantity: true,
    }
  });

  // Load products to map categories
  const products = await prisma.product.findMany({
    select: {
      id: true,
      category: true,
      categories: true,
    }
  });
  const productCategoryMap = new Map(
    products.map((p: any) => [
      p.id,
      p.categories && p.categories.length > 0
        ? p.categories
        : (p.category ? [p.category] : ["Uncategorized"])
    ])
  );

  const categoryQtyMap = new Map<string, number>();
  for (const item of invoiceItems) {
    const cats = (item.productId && productCategoryMap.get(item.productId)) || ["Uncategorized"];
    for (const cat of cats) {
      categoryQtyMap.set(cat, (categoryQtyMap.get(cat) || 0) + item.quantity);
    }
  }

  const categoryAggregation = Array.from(categoryQtyMap.entries())
    .map(([category, value]) => ({ category, value }))
    .sort((a, b) => b.value - a.value);

  // 5. Fetch 5 recent invoices
  const recentDbInvoices = await prisma.invoice.findMany({
    where: { 
      delete: false,
      invoiceStatus: { not: "HELD" },
      ...(branchFilter ? { branchId: branchFilter } : {})
    },
    orderBy: { createdAt: "desc" },
    take: 5,
    include: {
      items: true
    }
  });

  const recentInvoices = recentDbInvoices.map((inv: any) => ({
    id: inv.id,
    invoiceNo: inv.invoiceId,
    total: inv.total,
    paymentMode: inv.paymentMode,
    itemsCount: inv.items.reduce((sum: number, item: any) => sum + item.quantity, 0),
    createdAt: inv.createdAt.toISOString()
  }));

  // 6. Fetch active KOTs list
  const activeDbKOTs = await prisma.kOT.findMany({
    where: {
      status: { in: ["PENDING", "PREPARING"] },
      ...(branchFilter ? { branchId: branchFilter } : {})
    },
    orderBy: { createdAt: "asc" },
    take: 5,
    include: {
      items: true
    }
  });

  const activeKOTsList = activeDbKOTs.map((kot: any) => ({
    id: kot.id,
    kotNo: kot.kotNo,
    tableNo: kot.tableNo,
    itemsCount: kot.items.reduce((sum: number, item: any) => sum + item.quantity, 0),
    status: kot.status,
    createdAt: kot.createdAt.toISOString()
  }));

  // 7. Compute 6-Month Bar Graph Data
  const now = new Date();
  const monthsSequence = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
    const shortLabel = d.toLocaleString("en-US", { month: "short" });
    const fullLabel = `${shortLabel} ${year}`;
    monthsSequence.push({ monthKey, shortLabel, fullLabel, year, month });
  }

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

  // Fetch 6-month invoices (strictly scoped to user permissions)
  const sixMonthsInvoices = await prisma.invoice.findMany({
    where: {
      delete: false,
      invoiceStatus: { not: "HELD" },
      createdAt: { gte: sixMonthsAgo },
      ...(isPrivileged ? {} : { branchId: user.branchId! })
    },
    select: {
      id: true,
      total: true,
      branchId: true,
      createdAt: true
    }
  });

  const monthlyBarData: MonthlyBarData[] = monthsSequence.map((m) => {
    const monthInvoices = sixMonthsInvoices.filter((inv) => {
      const invDate = new Date(inv.createdAt);
      return invDate.getFullYear() === m.year && invDate.getMonth() === m.month;
    });

    const totalRevenue = monthInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalOrders = monthInvoices.length;

    const branchBreakdown = allBranches.map((b) => {
      const bInvoices = monthInvoices.filter((inv) => inv.branchId === b.id);
      return {
        branchId: b.id,
        branchName: b.name,
        revenue: bInvoices.reduce((sum, inv) => sum + inv.total, 0),
        orders: bInvoices.length
      };
    });

    return {
      monthKey: m.monthKey,
      shortLabel: m.shortLabel,
      fullLabel: m.fullLabel,
      totalRevenue,
      totalOrders,
      branches: branchBreakdown
    };
  });

  const company = await prisma.company.findFirst();
  const currencySymbol = company?.currencySymbol || "$";

  return (
    <DashboardStats
      stats={stats}
      recentInvoices={recentInvoices}
      activeKOTsList={activeKOTsList}
      categorySales={categoryAggregation}
      branchName={branchName}
      currencySymbol={currencySymbol}
      isPrivileged={isPrivileged}
      branches={allBranches}
      monthlyBarData={monthlyBarData}
      selectedBranchId={selectedBranchId}
    />
  );
}
