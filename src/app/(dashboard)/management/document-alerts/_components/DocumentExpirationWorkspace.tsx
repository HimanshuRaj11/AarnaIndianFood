"use client";

import React, { useState, useEffect, useTransition } from "react";
import {
  TrackedDocumentItem,
  DocumentKPIs,
  getTrackedDocuments,
  triggerManualExpirationCheck,
} from "../actions";
import DocumentExpiryTable from "./DocumentExpiryTable";
import DocumentModal from "./DocumentModal";
import {
  FileText,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertOctagon,
  Search,
  Plus,
  RefreshCw,
  Filter,
  Building2,
  Calendar,
  Send,
  Loader2,
} from "lucide-react";

interface BranchOption {
  id: string;
  name: string;
  email?: string | null;
}

interface StaffUserOption {
  id: string;
  name: string;
  email: string;
  department?: string | null;
  designation?: string | null;
  branchId?: string | null;
  role: string;
}

interface DocumentExpirationWorkspaceProps {
  initialDocuments: TrackedDocumentItem[];
  initialKpis: DocumentKPIs;
  branches: BranchOption[];
  staffUsers: StaffUserOption[];
  isOwnerOrAdmin: boolean;
  userRole: string;
}

export default function DocumentExpirationWorkspace({
  initialDocuments,
  initialKpis,
  branches,
  staffUsers,
  isOwnerOrAdmin,
  userRole,
}: DocumentExpirationWorkspaceProps) {
  const [documents, setDocuments] = useState<TrackedDocumentItem[]>(initialDocuments);
  const [kpis, setKpis] = useState<DocumentKPIs>(initialKpis);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [staffFilter, setStaffFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<TrackedDocumentItem | null>(null);

  // Transitions & states
  const [isPending, startTransition] = useTransition();
  const [checkingExpirations, setCheckingExpirations] = useState(false);
  const [checkResult, setCheckResult] = useState<string | null>(null);

  const fetchFilteredData = () => {
    startTransition(async () => {
      try {
        const res = await getTrackedDocuments({
          search: searchTerm,
          category: categoryFilter,
          branchId: branchFilter,
          userId: staffFilter,
          status: statusFilter,
        });
        setDocuments(res.items);
        setKpis(res.kpis);
      } catch (err) {
        console.error("Failed to load documents:", err);
      }
    });
  };

  useEffect(() => {
    fetchFilteredData();
  }, [categoryFilter, branchFilter, staffFilter, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFilteredData();
  };

  const handleRunCheckNow = async () => {
    if (!confirm("Run automated document expiration check and dispatch pending notices now?")) {
      return;
    }

    setCheckingExpirations(true);
    setCheckResult(null);

    const res = await triggerManualExpirationCheck();
    setCheckingExpirations(false);

    if (res.success && res.result) {
      setCheckResult(
        `Checked ${res.result.totalChecked} docs: ${res.result.notificationsCreated} in-app alerts created, ${res.result.emailsSent} emails sent.`
      );
      fetchFilteredData();
    } else {
      setCheckResult(res.error || "Expiration check failed.");
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Total Documents */}
        <div
          onClick={() => setStatusFilter("ALL")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "ALL"
              ? "bg-zinc-900 border-zinc-700 shadow-lg"
              : "bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700"
          }`}
        >
          <div className="flex items-center justify-between text-zinc-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Total Tracked</span>
            <FileText className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="text-2xl font-black text-white">{kpis.total}</div>
          <p className="text-[11px] text-zinc-500 mt-1">Staff licenses & agreements</p>
        </div>

        {/* Expiring in 10 Days (Critical) */}
        <div
          onClick={() => setStatusFilter("EXPIRING_SOON")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "EXPIRING_SOON"
              ? "bg-orange-500/15 border-orange-500/50 shadow-lg"
              : "bg-orange-950/20 border-orange-900/30 hover:border-orange-700/50"
          }`}
        >
          <div className="flex items-center justify-between text-orange-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">&le; 10 Days Left</span>
            <AlertTriangle className="w-4 h-4 text-orange-400" />
          </div>
          <div className="text-2xl font-black text-orange-400">{kpis.criticalTenDays}</div>
          <p className="text-[11px] text-orange-300/80 mt-1">Daily alerts active</p>
        </div>

        {/* Expiring Next Month */}
        <div
          onClick={() => setCategoryFilter("ALL")}
          className="p-4 rounded-2xl border bg-amber-950/20 border-amber-900/30 hover:border-amber-700/50 transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between text-amber-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Next Month</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400">{kpis.expiringNextMonth}</div>
          <p className="text-[11px] text-amber-300/80 mt-1">Every 2nd day alert</p>
        </div>

        {/* Expired */}
        <div
          onClick={() => setStatusFilter("EXPIRED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "EXPIRED"
              ? "bg-red-500/15 border-red-500/50 shadow-lg"
              : "bg-red-950/20 border-red-900/30 hover:border-red-700/50"
          }`}
        >
          <div className="flex items-center justify-between text-red-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Expired</span>
            <AlertOctagon className="w-4 h-4 text-red-400" />
          </div>
          <div className="text-2xl font-black text-red-400">{kpis.expired}</div>
          <p className="text-[11px] text-red-300/80 mt-1">Immediate action needed</p>
        </div>

        {/* Action Taken / Renewed */}
        <div
          onClick={() => setStatusFilter("ACTION_TAKEN")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer col-span-2 md:col-span-1 ${
            statusFilter === "ACTION_TAKEN"
              ? "bg-emerald-500/15 border-emerald-500/50 shadow-lg"
              : "bg-emerald-950/20 border-emerald-900/30 hover:border-emerald-700/50"
          }`}
        >
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Resolved</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400">{kpis.actionTakenCount}</div>
          <p className="text-[11px] text-emerald-300/80 mt-1">Action recorded / safe</p>
        </div>
      </div>

      {/* Manual Check Banner */}
      {checkResult && (
        <div className="p-3.5 bg-zinc-900 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{checkResult}</span>
          </div>
          <button
            onClick={() => setCheckResult(null)}
            className="text-zinc-500 hover:text-white text-xs font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Control & Filter Toolbar */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title, staff name, or document #..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500 transition"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {isOwnerOrAdmin && (
              <button
                type="button"
                onClick={handleRunCheckNow}
                disabled={checkingExpirations}
                className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-amber-400 font-bold rounded-xl text-xs flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                title="Trigger automated check and dispatch pending alerts right now"
              >
                {checkingExpirations ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Check & Send Alerts</span>
              </button>
            )}

            <button
              type="button"
              onClick={fetchFilteredData}
              disabled={isPending}
              className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition cursor-pointer"
              title="Refresh document list"
            >
              <RefreshCw className={`w-4 h-4 ${isPending ? "animate-spin" : ""}`} />
            </button>

            {isOwnerOrAdmin && (
              <button
                type="button"
                onClick={() => {
                  setEditingDoc(null);
                  setIsAddModalOpen(true);
                }}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Document</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800/60">
          <span className="text-xs font-bold text-zinc-400 flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-amber-500" /> Category:
          </span>

          {[
            { label: "All Categories", value: "ALL" },
            { label: "Staff Documents", value: "STAFF" },
            { label: "Branch Agreements", value: "BRANCH" },
            { label: "Company Legal", value: "COMPANY" },
            { label: "Other", value: "OTHER" },
          ].map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategoryFilter(cat.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                categoryFilter === cat.value
                  ? "bg-amber-500 text-zinc-950 shadow-sm"
                  : "bg-zinc-950 text-zinc-400 border border-zinc-800 hover:text-white hover:border-zinc-700"
              }`}
            >
              {cat.label}
            </button>
          ))}

          {/* Staff Filter dropdown */}
          <div className="ml-auto flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-zinc-400">Staff:</span>
              <select
                value={staffFilter}
                onChange={(e) => setStaffFilter(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500 transition"
              >
                <option value="ALL">All Staff</option>
                {staffUsers.map((s) => (
                  <option key={s.id} value={s.id} className="bg-zinc-900">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Branch Filter dropdown (for Owner/Admin) */}
            {isOwnerOrAdmin && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-zinc-400">Branch:</span>
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500 transition"
                >
                  <option value="ALL">All Branches</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id} className="bg-zinc-900">
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Table */}
      <DocumentExpiryTable
        documents={documents}
        isOwnerOrAdmin={isOwnerOrAdmin}
        onEdit={(doc) => {
          setEditingDoc(doc);
          setIsAddModalOpen(true);
        }}
        onRefresh={fetchFilteredData}
      />

      {/* Add / Edit Modal */}
      {isAddModalOpen && (
        <DocumentModal
          document={editingDoc}
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingDoc(null);
          }}
          onSuccess={fetchFilteredData}
          branches={branches}
          staffUsers={staffUsers}
        />
      )}
    </div>
  );
}

