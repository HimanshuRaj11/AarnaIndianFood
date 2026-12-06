"use client";

import React, { useState } from "react";
import {
  TrackedDocumentItem,
  deleteTrackedDocument,
} from "../actions";
import {
  FileText,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertOctagon,
  Eye,
  Edit2,
  Trash2,
  User,
  Building2,
  Mail,
  ExternalLink,
  Bell,
} from "lucide-react";
import DocumentActionModal from "./DocumentActionModal";

interface DocumentExpiryTableProps {
  documents: TrackedDocumentItem[];
  isOwnerOrAdmin: boolean;
  onEdit: (doc: TrackedDocumentItem) => void;
  onRefresh: () => void;
}

export default function DocumentExpiryTable({
  documents,
  isOwnerOrAdmin,
  onEdit,
  onRefresh,
}: DocumentExpiryTableProps) {
  const [selectedActionDoc, setSelectedActionDoc] = useState<TrackedDocumentItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (doc: TrackedDocumentItem) => {
    if (
      !confirm(
        `Are you sure you want to delete "${doc.title}"? This will permanently remove its expiration schedule and history.`
      )
    ) {
      return;
    }

    setDeletingId(doc.id);
    const res = await deleteTrackedDocument(doc.id);
    setDeletingId(null);

    if (res.success) {
      onRefresh();
    } else {
      alert(res.error || "Failed to delete document.");
    }
  };

  if (documents.length === 0) {
    return (
      <div className="p-12 text-center bg-zinc-900/40 border border-zinc-800/80 rounded-2xl">
        <FileText className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <h4 className="text-base font-bold text-white">No Tracked Documents Found</h4>
        <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
          No documents match your active filters. Add staff licenses, visas, passports, or branch agreements to begin automated tracking.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-xl">
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-950/70 border-b border-zinc-800 text-zinc-400 font-bold uppercase text-[11px] tracking-wider">
              <th className="py-3.5 px-4">Document Details</th>
              <th className="py-3.5 px-4">Staff / Branch</th>
              <th className="py-3.5 px-4">Expiration & Status</th>
              <th className="py-3.5 px-4">Alert Recipients</th>
              <th className="py-3.5 px-4">Notice History</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {documents.map((doc) => {
              const formattedExp = new Date(doc.expiryDate).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              });

              return (
                <tr
                  key={doc.id}
                  className="hover:bg-zinc-800/30 transition-colors group"
                >
                  {/* Document Details */}
                  <td className="py-4 px-4 align-top">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          doc.actionTaken
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : doc.isExpired
                            ? "bg-red-500/15 border-red-500/40 text-red-400"
                            : doc.isCritical
                            ? "bg-orange-500/15 border-orange-500/40 text-orange-400"
                            : doc.isExpiringNextMonth
                            ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                            : "bg-zinc-800 border-zinc-700 text-zinc-300"
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm group-hover:text-amber-400 transition truncate max-w-xs">
                            {doc.title}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
                            {doc.documentType.replace(/_/g, " ")}
                          </span>
                        </div>
                        {doc.documentNumber && (
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            Ref: <span className="font-mono text-zinc-300">{doc.documentNumber}</span>
                          </p>
                        )}
                        {doc.fileUrl && (
                          <a
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 mt-1 font-semibold"
                          >
                            <ExternalLink className="w-3 h-3" /> View Scanned Copy
                          </a>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Staff / Branch */}
                  <td className="py-4 px-4 align-top">
                    <div className="space-y-1">
                      {doc.userName ? (
                        <div className="flex items-center gap-1.5 text-zinc-200 font-medium">
                          <User className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate max-w-[160px]">{doc.userName}</span>
                        </div>
                      ) : (
                        <span className="text-zinc-500 italic text-[11px]">General / Unassigned</span>
                      )}

                      <div className="flex items-center gap-1.5 text-zinc-400 text-[11px]">
                        <Building2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        <span>{doc.branchName || "All Branches"}</span>
                      </div>
                    </div>
                  </td>

                  {/* Expiration & Status */}
                  <td className="py-4 px-4 align-top">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-zinc-200">
                        <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{formattedExp}</span>
                      </div>

                      {/* Status Badges */}
                      {doc.actionTaken ? (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3" />
                          Action Recorded
                        </div>
                      ) : doc.isExpired ? (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-red-500/20 border border-red-500/40 text-red-400 animate-pulse">
                          <AlertOctagon className="w-3 h-3" />
                          Expired ({Math.abs(doc.daysRemaining)}d ago)
                        </div>
                      ) : doc.isCritical ? (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-orange-500/20 border border-orange-500/40 text-orange-400 animate-pulse">
                          <AlertTriangle className="w-3 h-3" />
                          Critical: {doc.daysRemaining}d left (Daily Alert)
                        </div>
                      ) : doc.isExpiringNextMonth ? (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-400">
                          <Clock className="w-3 h-3" />
                          {doc.daysRemaining}d left (Every 2nd day)
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700">
                          <CheckCircle2 className="w-3 h-3 text-zinc-500" />
                          {doc.daysRemaining}d remaining
                        </div>
                      )}

                      {doc.actionNotes && (
                        <p className="text-[11px] text-zinc-400 italic line-clamp-1 max-w-xs">
                          {doc.actionNotes}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Alert Recipients */}
                  <td className="py-4 px-4 align-top">
                    <div className="space-y-1 max-w-[200px]">
                      {doc.alertEmails.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {doc.alertEmails.map((email) => (
                            <span
                              key={email}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] truncate max-w-[180px]"
                              title={email}
                            >
                              <Mail className="w-2.5 h-2.5 text-amber-500" />
                              <span className="truncate">{email}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-zinc-500 text-[11px] italic">None configured</span>
                      )}
                    </div>
                  </td>

                  {/* Notice History */}
                  <td className="py-4 px-4 align-top">
                    <div className="space-y-1 text-[11px]">
                      <div className="flex items-center gap-1 text-zinc-300">
                        <Bell className="w-3 h-3 text-amber-500" />
                        <span>Sent: <strong>{doc.notificationCount}</strong> notices</span>
                      </div>
                      {doc.lastNotificationSentAt && (
                        <p className="text-zinc-500 text-[10px]">
                          Last: {new Date(doc.lastNotificationSentAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4 align-top text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Action / Renew Button */}
                      <button
                        onClick={() => setSelectedActionDoc(doc)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                          doc.actionTaken
                            ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                            : "bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/15"
                        }`}
                        title="Mark Action Taken or Record Renewal"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{doc.actionTaken ? "Update" : "Resolve"}</span>
                      </button>

                      {/* Edit Button (Admins & Owners) */}
                      {isOwnerOrAdmin && (
                        <button
                          onClick={() => onEdit(doc)}
                          className="p-1.5 text-zinc-400 hover:text-white bg-zinc-800/80 hover:bg-zinc-700 rounded-lg transition cursor-pointer"
                          title="Edit Document Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Delete Button (Admins & Owners) */}
                      {isOwnerOrAdmin && (
                        <button
                          onClick={() => handleDelete(doc)}
                          disabled={deletingId === doc.id}
                          className="p-1.5 text-zinc-500 hover:text-red-400 bg-zinc-800/80 hover:bg-red-950/30 rounded-lg transition cursor-pointer disabled:opacity-50"
                          title="Delete Document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Action / Renewal Modal */}
      {selectedActionDoc && (
        <DocumentActionModal
          document={selectedActionDoc}
          isOpen={Boolean(selectedActionDoc)}
          onClose={() => setSelectedActionDoc(null)}
          onSuccess={onRefresh}
        />
      )}
    </div>
  );
}

