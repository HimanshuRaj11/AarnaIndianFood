"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBranchInvoices, deleteInvoices, restoreInvoices, resequenceInvoices, getInvoiceDetail } from "../actions";
import {
  Trash2,
  Shuffle,
  ShieldAlert,
  CheckCircle2,
  Loader2,
  FileText,
  Eye,
  Building2,
  ChefHat,
  RefreshCw,
  Search,
  Calendar,
  CreditCard,
  DollarSign,
  Receipt,
  Banknote,
  TrendingUp,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  RotateCcw,
} from "lucide-react";
import { Invoice, CompanyInfo } from "../types";
import InvoiceDocumentModal from "./InvoiceDocumentModal";
import CalendarDatePicker from "@/components/CalendarDatePicker";
import { formatNumericInvoiceId } from "@/lib/formatInvoice";
import {
  DatePreset,
  DATE_PRESETS,
  PAYMENT_MODES,
  getPresetDateRange,
  isInvoiceDateInRange,
  isPaymentModeMatch,
} from "@/lib/invoiceFilters";
import { exportInvoicesToExcel } from "@/lib/exportInvoicesExcel";

interface Branch {
  id: string;
  name: string;
}

interface InvoiceListProps {
  branches: Branch[];
  initialInvoices: Invoice[];
  initialBranchId: string;
  currencySymbol: string;
  company?: CompanyInfo | null;
  canManage?: boolean;
  userBranchName?: string;
}

const PAGE_SIZE = 100;

export default function InvoiceList({
  branches,
  initialInvoices,
  initialBranchId,
  currencySymbol,
  company,
  canManage = false,
  userBranchName,
}: InvoiceListProps) {
  const router = useRouter();
  const [branchId, setBranchId] = useState(initialBranchId);
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    setInvoices(initialInvoices);
  }, [initialInvoices]);

  // Document Modal state
  const [selectedInvoiceForDoc, setSelectedInvoiceForDoc] = useState<Invoice | null>(null);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docLoadingId, setDocLoadingId] = useState<string | null>(null);

  // Filters state
  const defaultDateRange = useMemo(() => getPresetDateRange("THIS_MONTH"), []);
  const [recordStatusFilter, setRecordStatusFilter] = useState<"ACTIVE" | "DELETED" | "ALL">("ACTIVE");
  const [datePreset, setDatePreset] = useState<DatePreset>("THIS_MONTH");
  const [startDate, setStartDate] = useState(defaultDateRange.startDate);
  const [endDate, setEndDate] = useState(defaultDateRange.endDate);
  const [paymentModeFilter, setPaymentModeFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  // Loading & alerts state
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Reset page when any filter changes
  const resetPagination = () => setCurrentPage(1);

  const selectedActiveIds = useMemo(() => {
    return selectedIds.filter((id) => {
      const inv = invoices.find((i) => i.id === id);
      return inv && !inv.isDeleted;
    });
  }, [selectedIds, invoices]);

  const selectedDeletedIds = useMemo(() => {
    return selectedIds.filter((id) => {
      const inv = invoices.find((i) => i.id === id);
      return inv && inv.isDeleted;
    });
  }, [selectedIds, invoices]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getBranchInvoices(branchId);
      if (res.success && res.invoices) {
        setInvoices(res.invoices);
      } else {
        setError(res.error || "Failed to load invoices.");
      }
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Error refreshing invoice list.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDocument = async (inv: Invoice) => {
    if (inv.items && inv.items.length > 0) {
      setSelectedInvoiceForDoc(inv);
      setIsDocModalOpen(true);
      return;
    }

    setDocLoadingId(inv.id);
    const res = await getInvoiceDetail(inv.id);
    if (res.success && res.invoice) {
      setSelectedInvoiceForDoc(res.invoice);
      setIsDocModalOpen(true);
    } else {
      setSelectedInvoiceForDoc(inv);
      setIsDocModalOpen(true);
    }
    setDocLoadingId(null);
  };

  const handleBranchChange = async (newBranchId: string) => {
    setBranchId(newBranchId);
    setSelectedIds([]);
    resetPagination();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const res = await getBranchInvoices(newBranchId);
    if (res.success && res.invoices) {
      setInvoices(res.invoices);
    } else {
      setError(res.error || "Failed to load invoices.");
    }
    setLoading(false);
  };

  const handlePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    resetPagination();
    if (preset === "ALL") {
      setStartDate("");
      setEndDate("");
    } else if (preset !== "CUSTOM") {
      const range = getPresetDateRange(preset);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    }
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    setDatePreset("CUSTOM");
    resetPagination();
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    setDatePreset("CUSTOM");
    resetPagination();
  };

  const handlePaymentModeChange = (val: string) => {
    setPaymentModeFilter(val);
    resetPagination();
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    resetPagination();
  };

  const handleClearFilters = () => {
    setRecordStatusFilter("ACTIVE");
    const monthRange = getPresetDateRange("THIS_MONTH");
    setDatePreset("THIS_MONTH");
    setStartDate(monthRange.startDate);
    setEndDate(monthRange.endDate);
    setPaymentModeFilter("ALL");
    setSearchQuery("");
    resetPagination();
  };

  const handleExportExcel = () => {
    const invoicesToExport =
      selectedIds.length > 0
        ? filteredInvoices.filter((inv) => selectedIds.includes(inv.id))
        : filteredInvoices;

    const branchObj = branches.find((b) => b.id === branchId);
    const targetBranchName =
      branchObj?.name || (branchId === "ALL" ? "All_Branches" : userBranchName || "Branch");

    exportInvoicesToExcel({
      invoices: invoicesToExport,
      currencySymbol,
      filenamePrefix: selectedIds.length > 0 ? "Selected_Invoices" : "Invoices_Report",
      branchName: targetBranchName,
      startDate,
      endDate,
      includeTrackId: canManage,
    });
  };

  const isAnyFilterActive =
    (canManage && recordStatusFilter !== "ACTIVE") ||
    datePreset !== "THIS_MONTH" ||
    startDate !== defaultDateRange.startDate ||
    endDate !== defaultDateRange.endDate ||
    paymentModeFilter !== "ALL" ||
    searchQuery.trim() !== "";

  // Perform multi-criteria filtering
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // 0. Record status filter (Active, Deleted, All)
      if (canManage) {
        if (recordStatusFilter === "ACTIVE" && inv.isDeleted) return false;
        if (recordStatusFilter === "DELETED" && !inv.isDeleted) return false;
      } else {
        if (inv.isDeleted) return false;
      }

      // 1. Date filter
      if (!isInvoiceDateInRange(inv.createdAt, startDate, endDate)) {
        return false;
      }

      // 2. Payment mode filter
      if (!isPaymentModeMatch(inv.paymentMode, paymentModeFilter)) {
        return false;
      }

      // 3. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesInvoiceId = inv.invoiceId.toLowerCase().includes(q);
        const matchesTrackId = inv.invoiceIdTrack
          ? inv.invoiceIdTrack.toLowerCase().includes(q)
          : false;
        const matchesCustomer =
          (inv.clientName && inv.clientName.toLowerCase().includes(q)) ||
          (inv.clientPhone && inv.clientPhone.toLowerCase().includes(q));
        const matchesCashier = inv.cashier && inv.cashier.toLowerCase().includes(q);
        const matchesBranch = inv.branch?.name
          ? inv.branch.name.toLowerCase().includes(q)
          : false;

        if (
          !matchesInvoiceId &&
          !matchesTrackId &&
          !matchesCustomer &&
          !matchesCashier &&
          !matchesBranch
        ) {
          return false;
        }
      }

      return true;
    });
  }, [invoices, startDate, endDate, paymentModeFilter, searchQuery, canManage, recordStatusFilter]);

  // Aggregate Top Dashboard Metrics across ALL filtered invoices
  const dashboardStats = useMemo(() => {
    const totalInvoices = filteredInvoices.length;
    const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);
    const totalSubtotal = filteredInvoices.reduce((sum, inv) => sum + (inv.subtotal || 0), 0);
    const totalTax = filteredInvoices.reduce((sum, inv) => sum + (inv.taxAmount || 0), 0);

    let cashRevenue = 0;
    let cashCount = 0;
    let digitalRevenue = 0;
    let digitalCount = 0;

    for (const inv of filteredInvoices) {
      const mode = (inv.paymentMode || "").toUpperCase().trim();
      if (mode === "CASH") {
        cashRevenue += inv.total || 0;
        cashCount++;
      } else {
        digitalRevenue += inv.total || 0;
        digitalCount++;
      }
    }

    const avgOrderValue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;
    const cashPercent = totalRevenue > 0 ? Math.round((cashRevenue / totalRevenue) * 100) : 0;
    const digitalPercent = totalRevenue > 0 ? Math.round((digitalRevenue / totalRevenue) * 100) : 0;

    return {
      totalInvoices,
      totalRevenue,
      totalSubtotal,
      totalTax,
      cashRevenue,
      cashCount,
      cashPercent,
      digitalRevenue,
      digitalCount,
      digitalPercent,
      avgOrderValue,
    };
  }, [filteredInvoices]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedInvoices = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredInvoices.slice(start, start + PAGE_SIZE);
  }, [filteredInvoices, safeCurrentPage]);

  // Selection handlers
  const isAllCurrentPageSelected =
    paginatedInvoices.length > 0 &&
    paginatedInvoices.every((inv) => selectedIds.includes(inv.id));

  const handleSelectAllCurrentPage = (checked: boolean) => {
    if (checked) {
      const pageIds = paginatedInvoices.map((inv) => inv.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageIds = new Set(paginatedInvoices.map((inv) => inv.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleDeleteSelected = async (targetIds?: string[]) => {
    const idsToDelete = targetIds || selectedActiveIds;
    if (idsToDelete.length === 0) return;

    if (
      !confirm(
        `Are you sure you want to delete ${idsToDelete.length} invoice(s)? They will be moved to Deleted / Archived.`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccess(null);

    const res = await deleteInvoices(idsToDelete);
    if (res.success) {
      setSuccess(`Successfully archived / deleted ${idsToDelete.length} invoice(s).`);
      setSelectedIds((prev) => prev.filter((id) => !idsToDelete.includes(id)));
      const reload = await getBranchInvoices(branchId);
      if (reload.success && reload.invoices) {
        setInvoices(reload.invoices);
      }
    } else {
      setError(res.error || "Failed to delete invoices.");
    }
    setActionLoading(false);
  };

  const handleRestoreSelected = async (targetIds?: string[]) => {
    const idsToRestore = targetIds || selectedDeletedIds;
    if (idsToRestore.length === 0) return;

    if (
      !confirm(
        `Are you sure you want to recover ${idsToRestore.length} invoice(s)? They will be restored back to Active Invoices.`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccess(null);

    const res = await restoreInvoices(idsToRestore);
    if (res.success) {
      setSuccess(`Successfully recovered ${idsToRestore.length} invoice(s) back to active records.`);
      setSelectedIds((prev) => prev.filter((id) => !idsToRestore.includes(id)));
      const reload = await getBranchInvoices(branchId);
      if (reload.success && reload.invoices) {
        setInvoices(reload.invoices);
      }
    } else {
      setError(res.error || "Failed to recover selected invoices.");
    }
    setActionLoading(false);
  };

  const handleResequence = async () => {
    const scopeText =
      branchId === "ALL"
        ? "each branch independently"
        : "this branch";

    if (
      !confirm(
        `Re-sequence will check active invoices across ${scopeText} for gaps, preserve all Track IDs, and renumber consecutive Invoice IDs from the earliest deleted item up to the latest bill. Proceed?`
      )
    ) {
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccess(null);

    const res = await resequenceInvoices(branchId);
    if (res.success) {
      if (res.message) {
        setSuccess(res.message);
      } else if (res.updatedCount === 0) {
        setSuccess("Invoices are already in consecutive order! No changes were needed.");
      } else {
        setSuccess(
          `Successfully re-sequenced ${res.updatedCount} invoice(s) starting from #${res.firstUpdatedSeq} up to today's latest (#${res.latestSeq})! Track IDs were preserved.`
        );
      }
      const reload = await getBranchInvoices(branchId);
      if (reload.success && reload.invoices) {
        setInvoices(reload.invoices);
      }
    } else {
      setError(res.error || "Failed to re-sequence invoices.");
    }
    setActionLoading(false);
  };

  // Generate pagination page items with ellipses
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) {
        pages.push("...");
      }
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) {
        pages.push(i);
      }
      if (safeCurrentPage < totalPages - 2) {
        pages.push("...");
      }
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="space-y-6">
      {/* 1. TOP METRICS DASHBOARD (Calculated dynamically across active filters) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Total Revenue */}
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-emerald-500/20 rounded-2xl p-4.5 relative overflow-hidden group shadow-lg shadow-emerald-500/5">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/90">
              Total Revenue
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-white font-mono tracking-tight">
              {currencySymbol}
              {dashboardStats.totalRevenue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 mt-1">
              <span>Subtotal: {currencySymbol}{dashboardStats.totalSubtotal.toFixed(0)}</span>
              <span>•</span>
              <span>Tax: {currencySymbol}{dashboardStats.totalTax.toFixed(0)}</span>
            </div>
          </div>
        </div>

        {/* Total Invoices Count */}
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-sky-500/20 rounded-2xl p-4.5 relative overflow-hidden group shadow-lg shadow-sky-500/5">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400/90">
              Invoices Count
            </span>
            <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-white font-mono tracking-tight">
              {dashboardStats.totalInvoices.toLocaleString()}
            </div>
            <p className="text-[10px] text-zinc-400 mt-1 truncate">
              {branchId === "ALL" ? "Across all branches" : "At selected branch"}
            </p>
          </div>
        </div>

        {/* Cash Tendered */}
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-amber-500/20 rounded-2xl p-4.5 relative overflow-hidden group shadow-lg shadow-amber-500/5">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400/90">
              Cash Tendered
            </span>
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Banknote className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-amber-400 font-mono tracking-tight">
              {currencySymbol}
              {dashboardStats.cashRevenue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <p className="text-[10px] text-zinc-400 mt-1">
              {dashboardStats.cashCount} bills ({dashboardStats.cashPercent}%)
            </p>
          </div>
        </div>

        {/* Digital / Card Tendered */}
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-purple-500/20 rounded-2xl p-4.5 relative overflow-hidden group shadow-lg shadow-purple-500/5">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-400/90">
              Card & Digital
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-purple-400 font-mono tracking-tight">
              {currencySymbol}
              {dashboardStats.digitalRevenue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
            <p className="text-[10px] text-zinc-400 mt-1">
              {dashboardStats.digitalCount} bills ({dashboardStats.digitalPercent}%)
            </p>
          </div>
        </div>

        {/* Average Order Value */}
        <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-orange-500/20 rounded-2xl p-4.5 relative overflow-hidden group shadow-lg shadow-orange-500/5 col-span-2 sm:col-span-2 lg:col-span-1">
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-400/90">
              Average Bill
            </span>
            <div className="p-2 rounded-xl bg-orange-500/10 border border-orange-500/20 text-orange-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-white font-mono tracking-tight">
              {currencySymbol}
              {dashboardStats.avgOrderValue.toFixed(2)}
            </div>
            <p className="text-[10px] text-zinc-400 mt-1">Average per customer</p>
          </div>
        </div>
      </div>

      {/* 2. COMPREHENSIVE FILTER TOOLBAR */}
      <div className="bg-zinc-900/90 border border-zinc-800 p-5 rounded-2xl space-y-4 shadow-xl">
        {/* First Row: Branch Filter + Date Presets */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Branch Filter */}
          <div className="w-full lg:w-64 shrink-0">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
              {canManage ? "Branch Selection" : "Assigned Branch"}
            </label>
            {canManage ? (
              <div className="relative">
                <Building2 className="w-4 h-4 text-amber-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={branchId}
                  onChange={(e) => handleBranchChange(e.target.value)}
                  className="w-full pl-9 pr-8 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs font-medium focus:outline-none focus:border-amber-500/50 cursor-pointer transition-all"
                >
                  <option value="ALL">All Branches (Consolidated)</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs flex items-center justify-between">
                <div className="flex items-center gap-2 truncate">
                  <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="font-semibold text-white truncate">
                    {branches[0]?.name || userBranchName || "Current Branch"}
                  </span>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 shrink-0">
                  Staff
                </span>
              </div>
            )}
          </div>

          {/* Record Status Filter (Admin & Owner) */}
          {canManage && (
            <div className="shrink-0 space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                Record Status
              </label>
              <div className="flex items-center gap-1 bg-zinc-950 p-1 border border-zinc-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setRecordStatusFilter("ACTIVE");
                    resetPagination();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    recordStatusFilter === "ACTIVE"
                      ? "bg-emerald-500 text-zinc-950 font-bold shadow-xs"
                      : "text-zinc-400 hover:text-white"
                  }`}
                  title="View active invoices"
                >
                  Active Invoices
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecordStatusFilter("DELETED");
                    resetPagination();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    recordStatusFilter === "DELETED"
                      ? "bg-red-500 text-white font-bold shadow-xs"
                      : "text-zinc-400 hover:text-white"
                  }`}
                  title="View deleted and archived invoices"
                >
                  Deleted / Archived
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecordStatusFilter("ALL");
                    resetPagination();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    recordStatusFilter === "ALL"
                      ? "bg-amber-500 text-zinc-950 font-bold shadow-xs"
                      : "text-zinc-400 hover:text-white"
                  }`}
                  title="View all records (both active and deleted)"
                >
                  All Records
                </button>
              </div>
            </div>
          )}

          {/* Date Presets Quick Pills */}
          <div className="flex-1 space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
              Quick Date Filters
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {DATE_PRESETS.map((p) => {
                const isActive = datePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePresetChange(p.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? "bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20"
                        : "bg-zinc-950/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Refresh */}
          <div className="self-end lg:self-center shrink-0">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2.5 bg-zinc-950/80 hover:bg-zinc-800 text-zinc-300 hover:text-white font-semibold rounded-xl text-xs border border-zinc-800 hover:border-zinc-700 transition-all cursor-pointer disabled:opacity-50"
              title="Refresh invoice records from database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-amber-400" : "text-amber-500"}`} />
              <span>{loading ? "Refreshing..." : "Refresh Data"}</span>
            </button>
          </div>
        </div>

        {/* Second Row: Custom Dates, Payment Mode, Search Query, and Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-zinc-800/80">
          {/* Start Date */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-amber-500" />
              <span>From Date</span>
            </label>
            <CalendarDatePicker
              value={startDate}
              onChange={handleStartDateChange}
              max={endDate || undefined}
              placeholder="From date..."
              title="From Date"
            />
          </div>

          {/* End Date */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-amber-500" />
              <span>To Date</span>
            </label>
            <CalendarDatePicker
              value={endDate}
              onChange={handleEndDateChange}
              min={startDate || undefined}
              placeholder="To date..."
              title="To Date"
            />
          </div>

          {/* Payment Mode Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
              <CreditCard className="w-3 h-3 text-amber-500" />
              <span>Payment Mode</span>
            </label>
            <select
              value={paymentModeFilter}
              onChange={(e) => handlePaymentModeChange(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500/50 cursor-pointer"
            >
              {PAYMENT_MODES.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.label}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
              <Search className="w-3 h-3 text-amber-500" />
              <span>Search Invoices</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Invoice #, customer, cashier..."
                className="w-full pl-3 pr-8 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-amber-500/50 placeholder-zinc-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls & Clear Filters Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-3">
            {isAnyFilterActive && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold cursor-pointer transition-all border border-zinc-700"
              >
                <X className="w-3.5 h-3.5 text-amber-400" />
                <span>Reset All Filters</span>
              </button>
            )}
            <span className="text-xs text-zinc-400">
              Showing <strong className="text-white">{filteredInvoices.length}</strong> matching invoice{filteredInvoices.length !== 1 ? "s" : ""} (100 per page)
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Download Excel Button */}
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredInvoices.length === 0}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-md shadow-emerald-600/10 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title={
                selectedIds.length > 0
                  ? `Download ${selectedIds.length} selected invoices as Excel spreadsheet`
                  : `Download all ${filteredInvoices.length} filtered invoices for selected date range as Excel spreadsheet`
              }
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-100" />
              <span>
                {selectedIds.length > 0
                  ? `Download Excel (${selectedIds.length} Selected)`
                  : `Download Excel (${filteredInvoices.length})`}
              </span>
            </button>

            {canManage && (
              <>
                {selectedActiveIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSelected()}
                    disabled={actionLoading}
                    className="flex items-center gap-2 px-3.5 py-1.5 bg-red-950/50 border border-red-500/30 text-red-400 hover:text-red-300 font-semibold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    <span>Delete Active ({selectedActiveIds.length})</span>
                  </button>
                )}

                {selectedDeletedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleRestoreSelected()}
                    disabled={actionLoading}
                    className="flex items-center gap-2 px-3.5 py-1.5 bg-emerald-950/60 border border-emerald-500/40 text-emerald-400 hover:text-emerald-300 font-semibold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-50 shadow-md shadow-emerald-500/10"
                  >
                    {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                    <span>Recover Selected ({selectedDeletedIds.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResequence}
                  disabled={actionLoading || invoices.length === 0}
                  className="flex items-center gap-2 px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold rounded-xl text-xs shadow-md shadow-orange-500/10 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title={branchId === "ALL" ? "Consecutively re-sequence invoice numbers for each branch" : "Consecutively re-sequence invoice numbers"}
                >
                  {actionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Shuffle className="w-3.5 h-3.5" />}
                  <span>Re-sequence Numbers</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Banners */}
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-500/20 text-red-200 text-sm flex items-start gap-2.5 rounded-2xl">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/20 text-emerald-200 text-sm flex items-start gap-2.5 rounded-2xl">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {/* 3. INVOICES TABLE (Showing up to 100 per page) */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40 shadow-xl">
        <table className="w-full border-collapse text-left text-sm text-zinc-300">
          <thead className="bg-zinc-900/90 text-xs font-semibold uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
            <tr>
              {canManage && (
                <th className="px-5 py-4 w-12 text-center">
                  <input
                    type="checkbox"
                    checked={isAllCurrentPageSelected}
                    onChange={(e) => handleSelectAllCurrentPage(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 bg-zinc-950 border-zinc-800 text-amber-500 rounded cursor-pointer"
                    title="Select all on this page"
                  />
                </th>
              )}
              <th className="px-5 py-4">Invoice ID</th>
              {canManage && <th className="px-5 py-4">Track ID</th>}
              {branchId === "ALL" && <th className="px-5 py-4">Branch</th>}
              <th className="px-5 py-4">Date & Time</th>
              <th className="px-5 py-4">Customer</th>
              <th className="px-5 py-4">Cashier</th>
              <th className="px-5 py-4">Payment</th>
              {canManage && <th className="px-5 py-4 text-center">KOTs</th>}
              <th className="px-5 py-4 text-right">Amount</th>
              <th className="px-5 py-4 text-center">Document</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {loading ? (
              <tr>
                <td colSpan={canManage ? (branchId === "ALL" ? 11 : 10) : (branchId === "ALL" ? 8 : 7)} className="px-6 py-16 text-center text-zinc-500">
                  <div className="flex flex-col items-center gap-2.5">
                    <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
                    <span>Loading billing history...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedInvoices.length === 0 ? (
              <tr>
                <td colSpan={canManage ? (branchId === "ALL" ? 11 : 10) : (branchId === "ALL" ? 8 : 7)} className="px-6 py-12 text-center text-zinc-500">
                  <div className="flex flex-col items-center gap-2">
                    <Receipt className="w-8 h-8 text-zinc-600" />
                    <p className="font-semibold text-zinc-400">No invoices found matching criteria.</p>
                    {isAnyFilterActive && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="text-xs text-amber-400 hover:underline mt-1"
                      >
                        Clear active filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              paginatedInvoices.map((inv) => (
                <tr
                  key={inv.id}
                  className={`transition-colors group ${
                    inv.isDeleted
                      ? "bg-red-950/15 hover:bg-red-950/25 border-l-2 border-l-red-500/50"
                      : "hover:bg-zinc-800/25"
                  }`}
                >
                  {canManage && (
                    <td className="px-5 py-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(inv.id)}
                        onChange={(e) => handleSelectOne(inv.id, e.target.checked)}
                        className="w-4 h-4 accent-amber-500 bg-zinc-950 border-zinc-800 text-amber-500 rounded cursor-pointer"
                      />
                    </td>
                  )}
                  <td className="px-5 py-4 font-mono font-bold text-white text-xs">
                    <div className="flex flex-col items-start gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenDocument(inv)}
                        className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer group-hover:text-amber-300 ${
                          inv.isDeleted ? "text-red-400 line-through decoration-red-500/70" : "text-white hover:text-amber-400"
                        }`}
                        title="Open Bill Document"
                      >
                        <span>{formatNumericInvoiceId(inv.invoiceId)}</span>
                        <Eye className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-amber-400 transition-opacity" />
                      </button>
                      {inv.isDeleted && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-wider bg-red-500/15 text-red-400 border border-red-500/30">
                          <Trash2 className="w-2.5 h-2.5" />
                          <span>Deleted</span>
                        </span>
                      )}
                    </div>
                  </td>
                  {canManage && (
                    <td className="px-5 py-4 font-mono text-zinc-500 text-xs">
                      {inv.invoiceIdTrack ? formatNumericInvoiceId(inv.invoiceIdTrack) : "-"}
                    </td>
                  )}
                  {branchId === "ALL" && (
                    <td className="px-5 py-4 text-xs">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800/80 text-zinc-300 border border-zinc-700/60 font-medium">
                        <Building2 className="w-3 h-3 text-amber-500 shrink-0" />
                        <span className="truncate max-w-[120px]">{inv.branch?.name || "Global"}</span>
                      </span>
                    </td>
                  )}
                  <td className="px-5 py-4 text-zinc-400 text-xs whitespace-nowrap">
                    <div>
                      {new Date(inv.createdAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                    {inv.heldAt && (
                      <div className="text-[10px] text-zinc-500 mt-0.5">
                        Held:{" "}
                        {new Date(inv.heldAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-white">{inv.clientName || "Walk-in Guest"}</div>
                    <div className="text-zinc-500 text-xs mt-0.5">{inv.clientPhone || "N/A"}</div>
                  </td>
                  <td className="px-5 py-4 text-zinc-400 text-xs">{inv.cashier}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`px-2 py-0.5 text-[10px] rounded font-semibold border ${
                        inv.paymentMode.toUpperCase() === "CASH"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-purple-500/10 text-purple-400 border-purple-500/30"
                      }`}
                    >
                      {inv.paymentMode}
                    </span>
                  </td>
                  {canManage && (
                    <td className="px-5 py-4 text-center">
                      {inv.kotsCount && inv.kotsCount > 0 ? (
                        <Link
                          href={`/management/kots/${inv.id}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/25 text-amber-400 hover:text-amber-300 border border-amber-500/25 hover:border-amber-500/50 text-xs font-semibold transition-all group/kot"
                          title={`View ${inv.kotsCount} KOT history tickets for this invoice`}
                        >
                          <ChefHat className="w-3.5 h-3.5 text-amber-500 group-hover/kot:scale-110 transition-transform" />
                          <span>
                            {inv.kotsCount} {inv.kotsCount === 1 ? "KOT" : "KOTs"}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-zinc-600 text-xs font-mono">-</span>
                      )}
                    </td>
                  )}
                  <td className="px-5 py-4 text-right font-black text-amber-500 whitespace-nowrap font-mono text-sm">
                    {currencySymbol}
                    {inv.total.toFixed(2)}
                  </td>
                  <td className="px-5 py-4 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {canManage && inv.isDeleted && (
                        <button
                          type="button"
                          onClick={() => handleRestoreSelected([inv.id])}
                          disabled={actionLoading}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/60 text-xs font-semibold transition-all cursor-pointer shadow-xs disabled:opacity-50"
                          title="Recover / Un-delete this invoice"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Recover</span>
                        </button>
                      )}
                      {canManage && !inv.isDeleted && (
                        <button
                          type="button"
                          onClick={() => handleDeleteSelected([inv.id])}
                          disabled={actionLoading}
                          className="p-1.5 rounded-xl bg-zinc-800/80 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 border border-zinc-700/80 hover:border-red-500/40 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                          title="Delete / Archive this invoice"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenDocument(inv)}
                        disabled={docLoadingId === inv.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/25 hover:to-orange-500/25 text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-500/60 text-xs font-semibold transition-all cursor-pointer shadow-xs disabled:opacity-50"
                        title="Open Bill in Document Format"
                      >
                        {docLoadingId === inv.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-amber-400" />
                        )}
                        <span>View Bill</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          exportInvoicesToExcel({
                            invoices: [inv],
                            currencySymbol,
                            filenamePrefix: `Invoice_${inv.invoiceId}`,
                            branchName: inv.branch?.name,
                            includeTrackId: canManage,
                          });
                        }}
                        className="p-1.5 rounded-xl bg-zinc-800/80 hover:bg-emerald-600/20 text-zinc-400 hover:text-emerald-400 border border-zinc-700/80 hover:border-emerald-500/40 transition-all cursor-pointer shadow-xs"
                        title="Download this invoice as an Excel file (.xlsx)"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 4. PAGINATION CONTROLS (100 per page) */}
      {filteredInvoices.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-900 border border-zinc-800 p-4 rounded-2xl">
          <div className="text-xs text-zinc-400">
            Showing{" "}
            <strong className="text-white">
              {(safeCurrentPage - 1) * PAGE_SIZE + 1}
            </strong>{" "}
            to{" "}
            <strong className="text-white">
              {Math.min(safeCurrentPage * PAGE_SIZE, filteredInvoices.length)}
            </strong>{" "}
            of <strong className="text-white">{filteredInvoices.length}</strong>{" "}
            invoices (Page <strong className="text-amber-400">{safeCurrentPage}</strong> of{" "}
            <strong className="text-white">{totalPages}</strong>)
          </div>

          <div className="flex items-center gap-1.5 self-center sm:self-auto flex-wrap">
            {/* First Page */}
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              title="First Page"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            {/* Previous Page */}
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev</span>
            </button>

            {/* Page Number Buttons */}
            {getPageNumbers().map((item, idx) => {
              if (item === "...") {
                return (
                  <span key={`dots-${idx}`} className="px-2 text-zinc-600 text-xs">
                    ...
                  </span>
                );
              }
              const pageNum = item as number;
              const isCurrent = pageNum === safeCurrentPage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isCurrent
                      ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20"
                      : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            {/* Next Page */}
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="px-3 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-semibold flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Last Page */}
            <button
              type="button"
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage === totalPages}
              className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              title="Last Page"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bill in Document Format Modal */}
      <InvoiceDocumentModal
        isOpen={isDocModalOpen}
        onClose={() => {
          setIsDocModalOpen(false);
          setSelectedInvoiceForDoc(null);
        }}
        invoice={selectedInvoiceForDoc}
        company={company || null}
        canManage={canManage}
        onRecover={async (recoveredId) => {
          setInvoices((prev) =>
            prev.map((i) => (i.id === recoveredId ? { ...i, isDeleted: false } : i))
          );
          setSuccess("Invoice successfully recovered!");
        }}
      />
    </div>
  );
}
