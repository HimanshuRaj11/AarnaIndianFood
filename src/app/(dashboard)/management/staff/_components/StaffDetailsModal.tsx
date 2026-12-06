"use client";

import React from "react";
import Link from "next/link";
import {
  X,
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Printer,
  Calendar,
  ShieldCheck,
  Edit,
  Receipt,
} from "lucide-react";

export interface DetailedStaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  isActive: boolean;
  department: string;
  designation: string;
  branchId: string;
  branchName: string;
  receiptPrinterName: string;
  kotPrinterName: string;
  avatarUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface StaffDetailsModalProps {
  staff: DetailedStaffMember | null;
  isOpen: boolean;
  onClose: () => void;
  canEdit: boolean;
  onOpenEdit?: (staff: DetailedStaffMember) => void;
}

export default function StaffDetailsModal({
  staff,
  isOpen,
  onClose,
  canEdit,
  onOpenEdit,
}: StaffDetailsModalProps) {
  if (!isOpen || !staff) return null;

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
        {/* Header with gradient backdrop */}
        <div className="relative px-6 pt-6 pb-4 border-b border-zinc-800/80 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-amber-950/20">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              {staff.avatarUrl ? (
                <div className="w-12 h-12 rounded-2xl overflow-hidden border border-amber-500/40 shadow-md shrink-0 bg-zinc-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={staff.avatarUrl} alt={staff.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white font-black text-base shadow-md shadow-orange-500/20">
                  {initials}
                </div>
              )}
              <div>
                <h3 className="text-lg font-bold text-white leading-tight">{staff.name}</h3>
                <p className="text-zinc-400 text-xs mt-0.5">
                  {staff.designation || "Staff Member"} • {staff.department || "General"}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Badges */}
          <div className="flex items-center gap-2 mt-4">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider uppercase ${
                staff.role === "ADMIN"
                  ? "bg-red-500/10 text-red-400 border border-red-500/30"
                  : staff.role === "MANAGER"
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                  : staff.role === "OWNER"
                  ? "bg-purple-500/10 text-purple-400 border border-purple-500/30"
                  : "bg-blue-500/10 text-blue-400 border border-blue-500/30"
              }`}
            >
              <ShieldCheck className="w-3 h-3" />
              <span>{staff.role}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                staff.isActive
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                  : "bg-zinc-800 text-zinc-400 border border-zinc-700"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  staff.isActive ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"
                }`}
              />
              <span>{staff.isActive ? "Active Account" : "Suspended / Inactive"}</span>
            </span>
          </div>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-5 text-sm">
          {/* Section 1: Contact Information */}
          <div className="space-y-2.5">
            <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Contact Information</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-950/60 p-3.5 rounded-xl border border-zinc-800/80">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                  <Mail className="w-3 h-3" /> Email Address
                </span>
                <p className="text-zinc-200 text-xs font-mono break-all">{staff.email}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Contact Number
                </span>
                <p className="text-zinc-200 text-xs">{staff.phone || "Not Specified"}</p>
              </div>
            </div>
          </div>

          {/* Section 2: Organization & Branch Context */}
          <div className="space-y-2.5">
            <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>Branch & Department Context</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-zinc-950/60 p-3.5 rounded-xl border border-zinc-800/80">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Operating Branch
                </span>
                <p className="text-zinc-200 text-xs font-semibold">{staff.branchName}</p>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase flex items-center gap-1">
                  <Briefcase className="w-3 h-3" /> Department
                </span>
                <p className="text-zinc-200 text-xs">{staff.department || "General Operations"}</p>
              </div>

              <div className="space-y-1 sm:col-span-2 pt-1 border-t border-zinc-800/60">
                <span className="text-[10px] font-bold text-zinc-500 uppercase">
                  Designation / Role Description
                </span>
                <p className="text-zinc-200 text-xs">{staff.designation || "Staff Member"}</p>
              </div>
            </div>
          </div>

          {/* Section 3: Hardware Printers */}
          <div className="space-y-2.5">
            <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5" />
              <span>Assigned Station Printers</span>
            </h4>
            <div className="grid grid-cols-2 gap-3 bg-zinc-950/60 p-3.5 rounded-xl border border-zinc-800/80 text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase">
                  Counter Receipt Printer
                </span>
                <p className="text-zinc-200 font-semibold">{staff.receiptPrinterName}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-zinc-500 uppercase">
                  Kitchen KOT Printer
                </span>
                <p className="text-zinc-200 font-semibold">{staff.kotPrinterName}</p>
              </div>
            </div>
          </div>

          {/* Section 4: Account Audit */}
          <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-2 border-t border-zinc-800">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" /> Member since: {formattedCreated}
            </span>
            <span>Last modified: {formattedUpdated}</span>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-zinc-950/80 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/management/staff/${staff.id}`}
            className="px-3.5 py-2 bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 hover:bg-amber-500/10 text-zinc-300 hover:text-amber-400 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5 text-amber-500" />
            <span>Open Dedicated Page & Invoices</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              Close
            </button>

            {canEdit && onOpenEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEdit(staff);
                }}
                className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-orange-500/20"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Staff & Password</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
