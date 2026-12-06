"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Printer,
  Calendar,
  ShieldCheck,
  Edit3,
  Receipt,
  Search,
  DollarSign,
  TrendingUp,
  CreditCard,
  Banknote,
  Eye,
  Hash,
  ChefHat,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  Loader2,
} from "lucide-react";
import { DetailedStaffMember } from "../../_components/StaffDetailsModal";
import EditStaffModal from "../../_components/EditStaffModal";
import InvoiceDocumentModal from "@/app/(dashboard)/management/invoices/_components/InvoiceDocumentModal";
import { Invoice, CompanyInfo } from "@/app/(dashboard)/management/invoices/types";
import { formatNumericInvoiceId } from "@/lib/formatInvoice";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";
import {
  DatePreset,
  DATE_PRESETS,
  PAYMENT_MODES,
  getPresetDateRange,
  isInvoiceDateInRange,
  isPaymentModeMatch,
} from "@/lib/invoiceFilters";
import { exportInvoicesToExcel } from "@/lib/exportInvoicesExcel";
import { restoreInvoices } from "@/app/(dashboard)/management/invoices/actions";

interface BranchOption {
  id: string;
  name: string;
}

interface StaffProfileClientProps {
  staff: DetailedStaffMember;
  invoices: Invoice[];
  company: CompanyInfo | null;
  currencySymbol: string;
  branches: BranchOption[];
  isAdmin: boolean;
  isManager: boolean;
  kpis: {
    totalInvoices: number;
    totalRevenue: number;
    totalCashRevenue: number;
    totalDigitalRevenue: number;
    avgOrderValue: number;
  };
}

const PAGE_SIZE = 100;

export default function StaffProfileClient({
  staff,
  invoices,
  company,
  currencySymbol,
  branches,
  isAdmin,
  isManager,
  kpis,
}: StaffProfileClientProps) {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const [localInvoices, setLocalInvoices] = useState<Invoice[]>(invoices);
  useEffect(() => {
    setLocalInvoices(invoices);
  }, [invoices]);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Filters state
  const [recordStatusFilter, setRecordStatusFilter] = useState<"ACTIVE" | "DELETED" | "ALL">("ACTIVE");
  const [searchTerm, setSearchTerm] = useState("");
  const defaultDateRange = useMemo(() => getPresetDateRange("THIS_MONTH"), []);
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [datePreset, setDatePreset] = useState<DatePreset>("THIS_MONTH");
  const [startDate, setStartDate] = useState(defaultDateRange.startDate);
  const [endDate, setEndDate] = useState(defaultDateRange.endDate);
  const [branchFilter, setBranchFilter] = useState("ALL");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  const resetPagination = () => setCurrentPage(1);

  const initials = staff.name
    ? staff.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "ST";

  const formattedCreated = staff.createdAt
    ? new Date(staff.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "N/A";

  const formattedUpdated = staff.updatedAt
    ? new Date(staff.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "N/A";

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

  const handleRecoverInvoice = async (invId: string) => {
    if (!confirm("Are you sure you want to recover this invoice? It will be restored to Active Invoices.")) {
      return;
    }
    setActionLoading(true);
    setActionError(null);
    setActionSuccess(null);
    const res = await restoreInvoices([invId]);
    if (res.success) {
      setActionSuccess("Invoice successfully recovered!");
      setLocalInvoices((prev) =>
        prev.map((i) => (i.id === invId ? { ...i, isDeleted: false } : i))
      );
    } else {
      setActionError(res.error || "Failed to recover invoice.");
    }
    setActionLoading(false);
  };

  const handleClearFilters = () => {
    setRecordStatusFilter("ACTIVE");
    setSearchTerm("");
    setPaymentFilter("ALL");
    const monthRange = getPresetDateRange("THIS_MONTH");
    setDatePreset("THIS_MONTH");
    setStartDate(monthRange.startDate);
    setEndDate(monthRange.endDate);
    setBranchFilter("ALL");
    resetPagination();
  };

  const handleExportExcel = () => {
    exportInvoicesToExcel({
      invoices: filteredInvoices,
      currencySymbol,
      filenamePrefix: `Staff_${staff.name.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
      branchName: staff.branchName,
      startDate,
      endDate,
      includeTrackId: isAdmin,
    });
  };

  const isAnyFilterActive =
    (isAdmin && recordStatusFilter !== "ACTIVE") ||
    searchTerm.trim() !== "" ||
    paymentFilter !== "ALL" ||
    datePreset !== "THIS_MONTH" ||
    startDate !== defaultDateRange.startDate ||
    endDate !== defaultDateRange.endDate ||
    branchFilter !== "ALL";

  // Filter invoices created by this staff member
  const filteredInvoices = useMemo(() => {
    return localInvoices.filter((inv) => {
      // 0. Record Status Filter (Admin & Owner)
      if (isAdmin) {
        if (recordStatusFilter === "ACTIVE" && inv.isDeleted) return false;
        if (recordStatusFilter === "DELETED" && !inv.isDeleted) return false;
      } else {
        if (inv.isDeleted) return false;
      }

      // 1. Search Query
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase().trim();
        const matchesSearch =
          inv.invoiceId.toLowerCase().includes(searchLower) ||
          (inv.invoiceIdTrack && inv.invoiceIdTrack.toLowerCase().includes(searchLower)) ||
          (inv.clientName && inv.clientName.toLowerCase().includes(searchLower)) ||
          (inv.clientPhone && inv.clientPhone.toLowerCase().includes(searchLower)) ||
          (inv.branch?.name && inv.branch.name.toLowerCase().includes(searchLower));

        if (!matchesSearch) return false;
      }

      // 2. Payment Mode
      if (!isPaymentModeMatch(inv.paymentMode, paymentFilter)) {
        return false;
      }

      // 3. Date Range
      if (!isInvoiceDateInRange(inv.createdAt, startDate, endDate)) {
        return false;
      }

      // 4. Branch Filter (for Admin)
      if (branchFilter !== "ALL") {
        if (inv.branchId !== branchFilter && inv.branch?.id !== branchFilter) {
          return false;
        }
      }

      return true;
    });
  }, [localInvoices, isAdmin, recordStatusFilter, searchTerm, paymentFilter, startDate, endDate, branchFilter]);

  // Dynamically calculate KPIs based on filtered invoices
  const dynamicKpis = useMemo(() => {
    const totalInvoices = filteredInvoices.length;
    const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + (inv.total || 0), 0);

    let totalCashRevenue = 0;
    let cashCount = 0;
    let digitalCount = 0;

    for (const inv of filteredInvoices) {
      if ((inv.paymentMode || "").toUpperCase().trim() === "CASH") {
        totalCashRevenue += inv.total || 0;
        cashCount++;
      } else {
        digitalCount++;
      }
    }

    const totalDigitalRevenue = totalRevenue - totalCashRevenue;
    const avgOrderValue = totalInvoices > 0 ? totalRevenue / totalInvoices : 0;
    const cashPercent = totalRevenue > 0 ? Math.round((totalCashRevenue / totalRevenue) * 100) : 0;
    const digitalPercent = totalRevenue > 0 ? Math.round((totalDigitalRevenue / totalRevenue) * 100) : 0;

    return {
      totalInvoices,
      totalRevenue,
      totalCashRevenue,
      totalDigitalRevenue,
      cashCount,
      digitalCount,
      cashPercent,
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

  // Pagination page buttons generator
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) pages.push("...");
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safeCurrentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 select-none">
      {/* 1. TOP HEADER & BREADCRUMB */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div className="space-y-1.5">
          <Link
            href="/management/staff"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-amber-400 transition-colors group mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Staff Directory</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
              <span>{staff.name}</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                staff.role === "ADMIN"
                  ? "bg-red-500/10 text-red-400 border border-red-500/30"
                  : staff.role === "MANAGER"
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                  : staff.role === "OWNER"
                  ? "bg-purple-500/10 text-purple-400 border border-purple-500/30"
                  : "bg-blue-500/10 text-blue-400 border border-blue-500/30"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{staff.role}</span>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                staff.isActive
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                  : "bg-zinc-800 text-zinc-400 border border-zinc-700"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  staff.isActive ? "bg-emerald-400" : "bg-zinc-500"
                }`}
              />
              <span>{staff.isActive ? "Active" : "Suspended"}</span>
            </span>
          </div>
          <p className="text-zinc-400 text-xs">
            Review detailed employee performance, issued invoices, hardware settings, and employment documents.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 self-start md:self-auto flex-wrap">
          <RefreshButton title="Refresh staff information & records" />

          {/* Edit Staff Button (Admin Only) */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold rounded-xl text-xs shadow-md shadow-orange-500/10 transition-all cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Staff Details</span>
            </button>
          )}

          {/* Expiration & Document Tracking Shortcut */}
          <Link
            href="/management/settings?tab=document-alerts"
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 font-bold rounded-xl text-xs border border-amber-500/30 transition-all cursor-pointer"
            title="Track staff licenses, visas, passports, or permits"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Document Alerts</span>
          </Link>

          {/* Official Document Generator Dropdown / Links */}
          <div className="flex items-center gap-2">
            <Link
              href={`/management/staff/${staff.id}/letters/reference`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white font-semibold rounded-xl text-xs border border-zinc-800 hover:border-zinc-700 transition-all"
              title="Generate Bank Account Opening Reference Letter"
            >
              <span>Bank Reference</span>
            </Link>
            <Link
              href={`/management/staff/${staff.id}/letters/experience`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white font-semibold rounded-xl text-xs border border-zinc-800 hover:border-zinc-700 transition-all"
              title="Generate Experience & Relieving Certificate"
            >
              <span>Experience Letter</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. PROFILE HERO & DETAILS CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Basic Information */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-amber-500/20 via-orange-500/20 to-zinc-800 border-2 border-amber-500/40 flex items-center justify-center text-amber-400 font-black text-3xl shadow-xl shadow-amber-500/10">
            {initials}
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white">{staff.name}</h2>
            <p className="text-zinc-400 text-xs font-medium">
              {staff.designation || "Staff Member"} • {staff.department || "Operations"}
            </p>
          </div>

          <div className="w-full pt-4 border-t border-zinc-800/80 space-y-2.5 text-xs text-left">
            <div className="flex items-center gap-2.5 text-zinc-300">
              <Mail className="w-4 h-4 text-zinc-500 shrink-0" />
              <span className="truncate">{staff.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-zinc-300">
              <Phone className="w-4 h-4 text-zinc-500 shrink-0" />
              <span>{staff.phone || "No phone registered"}</span>
            </div>
            <div className="flex items-center gap-2.5 text-zinc-300">
              <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="font-semibold text-white">{staff.branchName}</span>
            </div>
          </div>
        </div>

        {/* Right Columns: Operating Station & System Metadata */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-amber-500" />
            <span>Station Configuration & Hardware</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-zinc-950/60 border border-zinc-800/80 p-4 rounded-xl space-y-1.5">
              <div className="flex items-center gap-2 text-zinc-400">
                <Printer className="w-4 h-4 text-blue-400" />
                <span className="font-semibold uppercase tracking-wider text-[10px]">
                  Assigned Receipt Thermal Printer
                </span>
              </div>
              <p className="text-sm font-bold text-white">{staff.receiptPrinterName}</p>
            </div>

            <div className="bg-zinc-950/60 border border-zinc-800/80 p-4 rounded-xl space-y-1.5">
              <div className="flex items-center gap-2 text-zinc-400">
                <Printer className="w-4 h-4 text-orange-400" />
                <span className="font-semibold uppercase tracking-wider text-[10px]">
                  Assigned Kitchen KOT Printer
                </span>
              </div>
              <p className="text-sm font-bold text-white">{staff.kotPrinterName}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
            <div className="bg-zinc-950/60 border border-zinc-800/80 p-3 rounded-xl space-y-1">
              <span className="text-[10px] font-bold uppercase text-zinc-500">Account Created</span>
              <p className="font-semibold text-zinc-200">{formattedCreated}</p>
            </div>

            <div className="bg-zinc-950/60 border border-zinc-800/80 p-3 rounded-xl space-y-1">
              <span className="text-[10px] font-bold uppercase text-zinc-500">Last Profile Update</span>
              <p className="font-semibold text-zinc-200">{formattedUpdated}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. PERFORMANCE & SALES KPIS GENERATED BY THIS STAFF (Dynamically updates with filters) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Total Invoices */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
              <Receipt className="w-4 h-4" />
            </div>
            <span>Invoices</span>
          </div>
          <div>
            <span className="text-2xl font-black text-white">
              {dynamicKpis.totalInvoices.toLocaleString()}
            </span>
            <span className="text-zinc-500 text-[10px] block mt-1">Orders billed</span>
          </div>
        </div>

        {/* Total Gross Revenue */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </div>
            <span>Gross Sales</span>
          </div>
          <div>
            <span className="text-2xl font-black text-white font-mono">
              {currencySymbol}{Math.round(dynamicKpis.totalRevenue).toLocaleString()}
            </span>
            <span className="text-zinc-500 text-[10px] block mt-1">Total revenue collected</span>
          </div>
        </div>

        {/* Cash Collected */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <Banknote className="w-4 h-4" />
            </div>
            <span>Cash</span>
          </div>
          <div>
            <span className="text-2xl font-black text-amber-400 font-mono">
              {currencySymbol}{Math.round(dynamicKpis.totalCashRevenue).toLocaleString()}
            </span>
            <span className="text-zinc-500 text-[10px] block mt-1">
              {dynamicKpis.cashCount} bills ({dynamicKpis.cashPercent}%)
            </span>
          </div>
        </div>

        {/* Card & Digital */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4.5 space-y-2">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <span>Card / Digital</span>
          </div>
          <div>
            <span className="text-2xl font-black text-purple-400 font-mono">
              {currencySymbol}{Math.round(dynamicKpis.totalDigitalRevenue).toLocaleString()}
            </span>
            <span className="text-zinc-500 text-[10px] block mt-1">
              {dynamicKpis.digitalCount} bills ({dynamicKpis.digitalPercent}%)
            </span>
          </div>
        </div>

        {/* Average Bill Value */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4.5 space-y-2 col-span-2 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center gap-2 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span>Avg Bill</span>
          </div>
          <div>
            <span className="text-2xl font-black text-white font-mono">
              {currencySymbol}{dynamicKpis.avgOrderValue.toFixed(2)}
            </span>
            <span className="text-zinc-500 text-[10px] block mt-1">Per order average</span>
          </div>
        </div>
      </div>

      {/* 4. ALL INVOICES CREATED BY THIS STAFF MEMBER WITH COMPLETE FILTERS & 100/PAGE PAGINATION */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-orange-500" />
              <span>Invoices Created by {staff.name}</span>
            </h3>
            <p className="text-zinc-500 text-xs mt-0.5">
              Complete chronological billing history generated by this staff member.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredInvoices.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-md shadow-emerald-600/10 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title={`Download all ${filteredInvoices.length} invoices created by ${staff.name} for selected date range in Excel (.xlsx)`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-100" />
              <span>Download Excel ({filteredInvoices.length})</span>
            </button>
            <span className="px-3 py-1 bg-zinc-950 border border-zinc-800 rounded-xl text-xs font-semibold text-zinc-400">
              {filteredInvoices.length} of {invoices.length} invoices
            </span>
          </div>
        </div>

        {/* Comprehensive Filter Toolbar */}
        <div className="space-y-3 bg-zinc-950/60 p-4 rounded-xl border border-zinc-850">
          {/* Record Status Filter (Admin Only) */}
          {isAdmin && (
            <div className="flex items-center gap-1.5 flex-wrap pb-2 border-b border-zinc-800/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mr-1.5">
                Record Status:
              </span>
              <div className="flex items-center gap-1 bg-zinc-900 p-1 border border-zinc-800 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setRecordStatusFilter("ACTIVE");
                    resetPagination();
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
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
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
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
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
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

          {/* Quick Date Presets Row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mr-1.5 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-amber-500" />
              <span>Presets:</span>
            </span>
            {DATE_PRESETS.map((p) => {
              const isActive = datePreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePresetChange(p.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-amber-500 text-zinc-950 font-bold"
                      : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {/* Search, Custom Dates, Payment Mode, Branch Filter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  resetPagination();
                }}
                placeholder="Search invoice #, customer..."
                className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50"
              />
            </div>

            {/* Payment Filter */}
            <div>
              <select
                value={paymentFilter}
                onChange={(e) => {
                  setPaymentFilter(e.target.value);
                  resetPagination();
                }}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-amber-500/50"
              >
                {PAYMENT_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* From Date */}
            <div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-amber-500/50"
                title="From Date"
              />
            </div>

            {/* To Date */}
            <div>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-amber-500/50"
                title="To Date"
              />
            </div>
          </div>

          {/* Branch Filter for Admin & Clear Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            {isAdmin && branches.length > 1 ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[10px] font-bold uppercase text-zinc-500">Filter Branch:</span>
                <select
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value);
                    resetPagination();
                  }}
                  className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white"
                >
                  <option value="ALL">All Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div />
            )}

            {isAnyFilterActive && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500 hover:text-amber-400 cursor-pointer self-start sm:self-auto"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear All Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Action feedback notifications */}
        {actionError && (
          <div className="p-3.5 bg-red-950/40 border border-red-500/20 text-red-200 text-xs flex items-start gap-2.5 rounded-xl">
            <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
            <span>{actionError}</span>
          </div>
        )}

        {actionSuccess && (
          <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/20 text-emerald-200 text-xs flex items-start gap-2.5 rounded-xl">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Invoices Table */}
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/40">
          <table className="w-full border-collapse text-left text-xs text-zinc-300">
            <thead className="bg-zinc-950/80 text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-5 py-3.5">Invoice #</th>
                {isAdmin && <th className="px-5 py-3.5">Track ID</th>}
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Branch</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Items</th>
                <th className="px-5 py-3.5">KOTs</th>
                <th className="px-5 py-3.5 text-right">Total Amount</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {paginatedInvoices.length === 0 ? (
                <tr>
                  <td
                    colSpan={isAdmin ? 10 : 9}
                    className="px-6 py-12 text-center text-zinc-500"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Receipt className="w-8 h-8 text-zinc-600" />
                      <p>No invoices found matching criteria for this staff member.</p>
                      {isAnyFilterActive && (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="text-xs text-amber-400 hover:underline mt-1"
                        >
                          Reset filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedInvoices.map((inv) => {
                  const invoiceDate = new Date(inv.createdAt);
                  const formattedDate = invoiceDate.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });
                  const formattedTime = invoiceDate.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <tr
                      key={inv.id}
                      className={`transition-colors group cursor-default ${
                        inv.isDeleted
                          ? "bg-red-950/15 hover:bg-red-950/25 border-l-2 border-l-red-500/50"
                          : "hover:bg-zinc-800/25"
                      }`}
                    >
                      {/* Invoice ID */}
                      <td className="px-5 py-3.5 font-bold text-white">
                        <div className="flex flex-col items-start gap-0.5">
                          <span className={inv.isDeleted ? "text-red-400 line-through decoration-red-500/70" : "text-white"}>
                            {formatNumericInvoiceId(inv.invoiceId)}
                          </span>
                          {inv.isDeleted && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-red-500/15 text-red-400 border border-red-500/30">
                              <Trash2 className="w-2.5 h-2.5" />
                              <span>Deleted</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Track ID (Admin Only) */}
                      {isAdmin && (
                        <td className="px-5 py-3.5 font-mono text-[11px] text-zinc-400">
                          {inv.invoiceIdTrack || "N/A"}
                        </td>
                      )}

                      {/* Date & Time */}
                      <td className="px-5 py-3.5 text-zinc-400 whitespace-nowrap">
                        <div>{formattedDate}</div>
                        <div className="text-[10px] text-zinc-500">{formattedTime}</div>
                      </td>

                      {/* Customer */}
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-zinc-200">
                          {inv.clientName || "Walk-in Guest"}
                        </div>
                        {inv.clientPhone && (
                          <div className="text-[10px] text-zinc-500 font-mono">
                            {inv.clientPhone}
                          </div>
                        )}
                      </td>

                      {/* Branch */}
                      <td className="px-5 py-3.5 text-zinc-400 text-[11px]">
                        {inv.branch?.name || staff.branchName}
                      </td>

                      {/* Payment Mode */}
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            inv.paymentMode.toUpperCase() === "CASH"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                          }`}
                        >
                          {inv.paymentMode}
                        </span>
                      </td>

                      {/* Items Count */}
                      <td className="px-5 py-3.5 text-zinc-300">
                        {inv.itemsCount} unit{inv.itemsCount !== 1 ? "s" : ""}
                      </td>

                      {/* KOT Count */}
                      <td className="px-5 py-3.5">
                        {inv.kotsCount && inv.kotsCount > 0 ? (
                          isAdmin ? (
                            <Link
                              href={`/management/kots/${inv.id}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-400 text-[10px] font-bold hover:bg-orange-500/20 transition-all"
                              title="View KOT tickets history"
                            >
                              <ChefHat className="w-3 h-3" />
                              <span>{inv.kotsCount} KOT{inv.kotsCount > 1 ? "s" : ""}</span>
                            </Link>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-800 text-zinc-400 text-[10px] font-medium">
                              <ChefHat className="w-3 h-3 text-zinc-500" />
                              <span>{inv.kotsCount}</span>
                            </span>
                          )
                        ) : (
                          <span className="text-zinc-600 text-[10px]">None</span>
                        )}
                      </td>

                      {/* Total */}
                      <td className="px-5 py-3.5 text-right font-black text-white text-xs font-mono">
                        {currencySymbol} {Number(inv.total).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isAdmin && inv.isDeleted && (
                            <button
                              type="button"
                              onClick={() => handleRecoverInvoice(inv.id)}
                              disabled={actionLoading}
                              className="px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-400 hover:text-emerald-300 border border-emerald-500/30 hover:border-emerald-500/60 rounded-lg text-[11px] font-semibold transition-all inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              title="Recover / Un-delete this invoice"
                            >
                              {actionLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3 text-emerald-400" />}
                              <span>Recover</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(inv)}
                            className="px-2.5 py-1.5 bg-zinc-900 border border-zinc-800 hover:bg-amber-500/10 hover:border-amber-500/30 text-zinc-300 hover:text-amber-400 rounded-lg text-[11px] font-semibold transition-all inline-flex items-center gap-1 cursor-pointer"
                            title="View invoice document & thermal receipt"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Bill</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportInvoicesToExcel({
                                invoices: [inv],
                                currencySymbol,
                                filenamePrefix: `Invoice_${inv.invoiceId}`,
                                branchName: inv.branch?.name || staff.branchName,
                                includeTrackId: isAdmin,
                              });
                            }}
                            className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-emerald-600/20 text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/40 transition-all cursor-pointer"
                            title="Download this invoice as an Excel file (.xlsx)"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 100 per page Pagination Controls */}
        {filteredInvoices.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-zinc-800/80">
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

            <div className="flex items-center gap-1 self-center sm:self-auto flex-wrap">
              <button
                type="button"
                onClick={() => setCurrentPage(1)}
                disabled={safeCurrentPage === 1}
                className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                title="First Page"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white text-xs disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {getPageNumbers().map((item, idx) => {
                if (item === "...") {
                  return (
                    <span key={`dots-${idx}`} className="px-1.5 text-zinc-600 text-xs">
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
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      isCurrent
                        ? "bg-amber-500 text-zinc-950"
                        : "bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white text-xs disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage(totalPages)}
                disabled={safeCurrentPage === totalPages}
                className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                title="Last Page"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Invoice Document Modal */}
      <InvoiceDocumentModal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        invoice={selectedInvoice}
        company={company}
        canManage={isAdmin}
        onRecover={(recoveredId) => {
          setLocalInvoices((prev) =>
            prev.map((i) => (i.id === recoveredId ? { ...i, isDeleted: false } : i))
          );
          setActionSuccess("Invoice successfully recovered!");
        }}
      />

      {/* Edit Staff Modal (Admin Only) */}
      {isAdmin && (
        <EditStaffModal
          staff={staff}
          branches={branches}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
        />
      )}
    </div>
  );
}
