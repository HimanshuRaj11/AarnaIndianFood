"use client";

import { useState } from "react";
import Link from "next/link";
import { deleteStaffMember } from "../actions";
import {
  Trash2,
  ShieldAlert,
  Loader2,
  Eye,
  Edit3,
  Search,
  Users,
  ShieldCheck,
  Building2,
  Receipt,
  ExternalLink,
} from "lucide-react";
import StaffDetailsModal, { DetailedStaffMember } from "./StaffDetailsModal";
import EditStaffModal from "./EditStaffModal";

interface BranchOption {
  id: string;
  name: string;
}

interface StaffTableProps {
  staffList: DetailedStaffMember[];
  currentUserId: string;
  currentUserRole: string;
  branches: BranchOption[];
}

export default function StaffTable({
  staffList,
  currentUserId,
  currentUserRole,
  branches,
}: StaffTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [branchFilter, setBranchFilter] = useState("ALL");

  const [selectedStaffForView, setSelectedStaffForView] = useState<DetailedStaffMember | null>(null);
  const [selectedStaffForEdit, setSelectedStaffForEdit] = useState<DetailedStaffMember | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canEdit = currentUserRole === "ADMIN" || currentUserRole === "OWNER";

  const handleDelete = async (id: string, name: string) => {
    if (id === currentUserId) {
      alert("You cannot delete your own admin account.");
      return;
    }

    if (!confirm(`Are you sure you want to delete staff member "${name}"?`)) {
      return;
    }

    setDeletingId(id);
    setError(null);

    const res = await deleteStaffMember(id);
    if (!res.success) {
      setError(res.error || "Failed to delete staff member.");
      setDeletingId(null);
    } else {
      setDeletingId(null);
    }
  };

  // Filter staff list
  const filteredStaff = staffList.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.designation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
      member.branchName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === "ALL" || member.role === roleFilter;
    const isGlobalController =
      member.role === "ADMIN" || member.role === "OWNER";
    const matchesBranch =
      branchFilter === "ALL" ||
      (branchFilter === "GLOBAL"
        ? isGlobalController || !member.branchId
        : member.branchId === branchFilter || isGlobalController);

    return matchesSearch && matchesRole && matchesBranch;
  });

  return (
    <div className="w-full space-y-4 select-none">
      {error && (
        <div className="p-3 bg-red-950/50 border border-red-500/30 rounded-xl text-red-200 text-sm flex items-start gap-2 max-w-md">
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-zinc-900/60 border border-zinc-800 p-3 rounded-2xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, email, phone, role or department..."
            className="w-full pl-9 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Role Filter */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-amber-500/50"
          >
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admins</option>
            <option value="MANAGER">Managers</option>
            <option value="STAFF">Staff (POS)</option>
            <option value="OWNER">Owners</option>
          </select>

          {/* Branch Filter */}
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-amber-500/50"
          >
            <option value="ALL">All Branches</option>
            <option value="GLOBAL">Global (All Branches Access)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
        <table className="w-full border-collapse text-left text-sm text-zinc-300">
          <thead className="bg-zinc-900/80 text-[11px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="px-6 py-3.5">Staff Member</th>
              <th className="px-6 py-3.5">Contact Details</th>
              <th className="px-6 py-3.5">System Role</th>
              <th className="px-6 py-3.5">Branch / Dept</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {filteredStaff.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-zinc-500">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Users className="w-8 h-8 text-zinc-600" />
                    <p className="text-xs">No staff members found matching criteria.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredStaff.map((member) => {
                const initials = member.name
                  ? member.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  : "ST";

                return (
                  <tr
                    key={member.id}
                    className="hover:bg-zinc-800/25 transition-colors group cursor-default"
                  >
                    {/* Staff Member */}
                    <td className="px-6 py-4">
                      <Link
                        href={`/management/staff/${member.id}`}
                        className="flex items-center gap-3 group/name cursor-pointer"
                        title="Open staff profile and invoices page"
                      >
                        {member.avatarUrl ? (
                          <div className="w-9 h-9 rounded-xl overflow-hidden border border-zinc-700/60 shrink-0 bg-zinc-950 group-hover/name:border-amber-500/50 group-hover/name:scale-105 transition-all">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={member.avatarUrl} alt={member.name} className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700/60 flex items-center justify-center text-xs font-bold text-amber-400 shrink-0 group-hover/name:border-amber-500/50 group-hover/name:scale-105 transition-all">
                            {initials}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-white text-xs group-hover/name:text-amber-400 transition-colors flex items-center gap-1">
                            <span>{member.name}</span>
                            <ExternalLink className="w-3 h-3 opacity-0 group-hover/name:opacity-100 transition-opacity text-amber-400" />
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {member.designation || "Staff Member"}
                          </div>
                        </div>
                      </Link>
                    </td>

                    {/* Contact Details */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <div className="text-zinc-300 font-mono text-xs">{member.email}</div>
                        <div className="text-[11px] text-zinc-500">
                          {member.phone || "No phone recorded"}
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wider ${
                          member.role === "ADMIN"
                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                            : member.role === "MANAGER"
                            ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            : member.role === "OWNER"
                            ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                            : "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>{member.role}</span>
                      </span>
                    </td>

                    {/* Branch & Dept */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        {member.role === "ADMIN" || member.role === "OWNER" ? (
                          <div className="text-amber-400 font-semibold text-xs flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-amber-500" />
                            <span>All Branches</span>
                          </div>
                        ) : (
                          <div className="text-zinc-300 font-medium text-xs flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-zinc-500" />
                            <span>{member.branchName}</span>
                          </div>
                        )}
                        <div className="text-[11px] text-zinc-500">
                          {member.department || "Operations"}
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          member.isActive
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-zinc-800 text-zinc-500 border border-zinc-700"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            member.isActive ? "bg-emerald-400" : "bg-zinc-500"
                          }`}
                        />
                        <span>{member.isActive ? "Active" : "Inactive"}</span>
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* 1. Open Profile Page & View Invoices (Both Admin and Manager) */}
                        <Link
                          href={`/management/staff/${member.id}`}
                          className="px-2.5 py-1.5 bg-zinc-950 border border-zinc-800 hover:border-amber-500/40 hover:bg-amber-500/10 text-zinc-300 hover:text-amber-400 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                          title="Open staff page to view details and all created invoices"
                        >
                          <Receipt className="w-3.5 h-3.5 text-amber-500" />
                          <span>View & Invoices</span>
                        </Link>

                        {/* 2. Quick View Details Modal */}
                        <button
                          type="button"
                          onClick={() => setSelectedStaffForView(member)}
                          className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-all cursor-pointer"
                          title="Quick View Profile"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* 2. Edit Details & Password (ADMIN / OWNER ONLY) */}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => setSelectedStaffForEdit(member)}
                            className="p-1.5 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-all cursor-pointer"
                            title="Edit Details & Password"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}

                        {/* 3. Delete Member (ADMIN / OWNER ONLY) */}
                        {canEdit && (
                          <>
                            {member.id === currentUserId ? (
                              <span className="text-[10px] text-zinc-600 italic px-2">You</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleDelete(member.id, member.name)}
                                disabled={deletingId === member.id}
                                className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                                title="Delete Staff Account"
                              >
                                {deletingId === member.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* View Details Modal (Admin & Manager) */}
      <StaffDetailsModal
        staff={selectedStaffForView}
        isOpen={!!selectedStaffForView}
        onClose={() => setSelectedStaffForView(null)}
        canEdit={canEdit}
        onOpenEdit={(member) => setSelectedStaffForEdit(member)}
      />

      {/* Edit Profile & Password Modal (Admin Only) */}
      {canEdit && (
        <EditStaffModal
          staff={selectedStaffForEdit}
          branches={branches}
          isOpen={!!selectedStaffForEdit}
          onClose={() => setSelectedStaffForEdit(null)}
        />
      )}
    </div>
  );
}
