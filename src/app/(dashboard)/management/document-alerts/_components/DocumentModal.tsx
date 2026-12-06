"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  FileText,
  Upload,
  Calendar,
  Building2,
  User,
  Plus,
  Trash2,
  Mail,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import {
  TrackedDocumentItem,
  createTrackedDocument,
  updateTrackedDocument,
} from "../actions";
import { uploadFileToCloud } from "@/lib/clientUpload";
import { DocumentCategory } from "@prisma/client";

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

interface DocumentModalProps {
  document: TrackedDocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  branches: BranchOption[];
  staffUsers: StaffUserOption[];
}

const DOCUMENT_TYPES: Record<DocumentCategory, { label: string; value: string }[]> = {
  STAFF: [
    { label: "Driving Licence", value: "DRIVING_LICENSE" },
    { label: "Passport", value: "PASSPORT" },
    { label: "Visa", value: "VISA" },
    { label: "Work Permit", value: "WORK_PERMIT" },
    { label: "Health / Medical Certificate", value: "HEALTH_CERTIFICATE" },
    { label: "Employment Agreement", value: "EMPLOYMENT_AGREEMENT" },
    { label: "ID Card / Badge", value: "NATIONAL_ID" },
    { label: "Other Staff Document", value: "OTHER" },
  ],
  BRANCH: [
    { label: "Lease / Rental Agreement", value: "LEASE_AGREEMENT" },
    { label: "Trade / Business License", value: "TRADE_LICENSE" },
    { label: "Food Safety / Hygiene Certificate", value: "FOOD_SAFETY" },
    { label: "Fire Safety Certificate", value: "FIRE_SAFETY" },
    { label: "Commercial Insurance", value: "INSURANCE" },
    { label: "Other Branch Agreement", value: "OTHER" },
  ],
  COMPANY: [
    { label: "Company Incorporation / Registration", value: "INCORPORATION" },
    { label: "Tax / VAT Registration", value: "TAX_REGISTRATION" },
    { label: "Corporate Bank Mandate", value: "BANK_MANDATE" },
    { label: "Supplier / Vendor Contract", value: "SUPPLIER_CONTRACT" },
    { label: "Other Company Legal Document", value: "OTHER" },
  ],
  OTHER: [
    { label: "General Agreement", value: "GENERAL_AGREEMENT" },
    { label: "Service Contract", value: "SERVICE_CONTRACT" },
    { label: "Other Document", value: "OTHER" },
  ],
};

export default function DocumentModal({
  document,
  isOpen,
  onClose,
  onSuccess,
  branches,
  staffUsers,
}: DocumentModalProps) {
  const isEditing = Boolean(document);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("STAFF");
  const [documentType, setDocumentType] = useState("WORK_PERMIT");
  const [documentNumber, setDocumentNumber] = useState("");
  const [userId, setUserId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [alertEmails, setAlertEmails] = useState<string[]>([]);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [notes, setNotes] = useState("");

  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (document) {
      setTitle(document.title);
      setCategory(document.category);
      setDocumentType(document.documentType);
      setDocumentNumber(document.documentNumber || "");
      setUserId(document.userId || "");
      setBranchId(document.branchId || "");
      setIssueDate(document.issueDate ? document.issueDate.substring(0, 10) : "");
      setExpiryDate(document.expiryDate ? document.expiryDate.substring(0, 10) : "");
      setAlertEmails(document.alertEmails || []);
      setFileUrl(document.fileUrl || "");
      setNotes(document.notes || "");
    } else {
      setTitle("");
      setCategory("STAFF");
      setDocumentType("WORK_PERMIT");
      setDocumentNumber("");
      setUserId("");
      setBranchId("");
      setIssueDate("");
      setExpiryDate("");
      setAlertEmails([]);
      setFileUrl("");
      setNotes("");
    }
    setError(null);
  }, [document, isOpen]);

  // When staff is selected, automatically update branch and propose staff email
  const handleStaffChange = (selectedUserId: string) => {
    setUserId(selectedUserId);
    const selectedStaff = staffUsers.find((s) => s.id === selectedUserId);
    if (selectedStaff) {
      if (selectedStaff.branchId && !branchId) {
        setBranchId(selectedStaff.branchId);
      }
      if (selectedStaff.email && !alertEmails.includes(selectedStaff.email)) {
        setAlertEmails((prev) => [...prev, selectedStaff.email]);
      }
    }
  };

  const handleAddEmail = () => {
    const trimmed = newEmailInput.trim().toLowerCase();
    if (trimmed && trimmed.includes("@") && !alertEmails.includes(trimmed)) {
      setAlertEmails([...alertEmails, trimmed]);
      setNewEmailInput("");
    }
  };

  const handleRemoveEmail = (emailToRemove: string) => {
    setAlertEmails(alertEmails.filter((e) => e !== emailToRemove));
  };

  const handleAddBranchEmail = () => {
    const branch = branches.find((b) => b.id === branchId);
    if (branch?.email && !alertEmails.includes(branch.email)) {
      setAlertEmails([...alertEmails, branch.email]);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const url = await uploadFileToCloud(file, "documents");
      setFileUrl(url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload document file.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!title.trim()) {
      setError("Document title is required.");
      setLoading(false);
      return;
    }

    if (!expiryDate) {
      setError("Document expiration date is required.");
      setLoading(false);
      return;
    }

    if (alertEmails.length === 0) {
      setError("Please add at least one alert email for notifications.");
      setLoading(false);
      return;
    }

    try {
      if (isEditing && document) {
        const res = await updateTrackedDocument({
          id: document.id,
          title,
          category,
          documentType,
          documentNumber,
          userId: userId || undefined,
          branchId: branchId || undefined,
          issueDate: issueDate || undefined,
          expiryDate,
          alertEmails,
          fileUrl,
          notes,
        });

        if (!res.success) {
          setError(res.error || "Failed to update document");
          setLoading(false);
          return;
        }
      } else {
        const res = await createTrackedDocument({
          title,
          category,
          documentType,
          documentNumber,
          userId: userId || undefined,
          branchId: branchId || undefined,
          issueDate: issueDate || undefined,
          expiryDate,
          alertEmails,
          fileUrl,
          notes,
        });

        if (!res.success) {
          setError(res.error || "Failed to create document");
          setLoading(false);
          return;
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-500" />
              {isEditing ? "Edit Document Record" : "Add Tracked Document / Expiration"}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Configure document details, expiration alerts, and recipient emails
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 scrollbar-thin">
          {error && (
            <div className="p-3.5 bg-red-950/50 border border-red-800 text-red-300 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Category Tabs */}
          <div>
            <label className="text-xs font-bold text-zinc-300 block mb-1.5">
              Document Category <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(["STAFF", "BRANCH", "COMPANY", "OTHER"] as DocumentCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    const defaultType = DOCUMENT_TYPES[cat][0]?.value || "OTHER";
                    setDocumentType(defaultType);
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-xl border transition cursor-pointer text-center ${
                    category === cat
                      ? "bg-amber-500/15 border-amber-500 text-amber-400 shadow-sm"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                  }`}
                >
                  {cat === "STAFF"
                    ? "Staff Doc"
                    : cat === "BRANCH"
                    ? "Branch Agreement"
                    : cat === "COMPANY"
                    ? "Company"
                    : "Other"}
                </button>
              ))}
            </div>
          </div>

          {/* Document Title & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300">
                Document Title <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Driving Licence - Ramesh or Branch Lease"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300">
                Specific Document Type <span className="text-red-400">*</span>
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500 transition"
              >
                {DOCUMENT_TYPES[category]?.map((t) => (
                  <option key={t.value} value={t.value} className="bg-zinc-900">
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* If STAFF category: Staff User Dropdown */}
          {category === "STAFF" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <User className="w-4 h-4 text-amber-500" />
                Associated Staff Member
              </label>
              <select
                value={userId}
                onChange={(e) => handleStaffChange(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500 transition"
              >
                <option value="">-- Select Staff Member (Optional) --</option>
                {staffUsers.map((s) => (
                  <option key={s.id} value={s.id} className="bg-zinc-900">
                    {s.name} ({s.role}) {s.department ? `- ${s.department}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Branch & Reference Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-amber-500" />
                Branch Location
              </label>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500 transition"
              >
                <option value="">-- All Branches / Central --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id} className="bg-zinc-900">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300">
                Document / Identification # (Optional)
              </label>
              <input
                type="text"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                placeholder="e.g. DL-1928374 or PASS-G892301"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>

          {/* Issue Date & Expiration Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-zinc-400" />
                Issue Date (Optional)
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-500" />
                Expiration Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>

          {/* Alert Emails */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-amber-500" />
                Target Alert Emails <span className="text-red-400">*</span>
              </label>
              <div className="flex items-center gap-2">
                {branchId && (
                  <button
                    type="button"
                    onClick={handleAddBranchEmail}
                    className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
                  >
                    + Branch Email
                  </button>
                )}
              </div>
            </div>

            {/* Existing email pills */}
            <div className="flex flex-wrap gap-1.5 min-h-[36px] p-2 bg-zinc-950 rounded-xl border border-zinc-800">
              {alertEmails.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-800 text-white text-xs font-medium border border-zinc-700"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => handleRemoveEmail(email)}
                    className="hover:text-red-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
              {alertEmails.length === 0 && (
                <span className="text-xs text-zinc-600 italic py-1 px-1">
                  No alert emails configured yet. Add recipients below:
                </span>
              )}
            </div>

            {/* Input to add email */}
            <div className="flex gap-2">
              <input
                type="email"
                value={newEmailInput}
                onChange={(e) => setNewEmailInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddEmail();
                  }
                }}
                placeholder="Enter alert email address (e.g. hr@company.com)..."
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition"
              />
              <button
                type="button"
                onClick={handleAddEmail}
                className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            <p className="text-[11px] text-zinc-500">
              Recurring notifications will be dispatched to these addresses based on the expiration schedule.
            </p>
          </div>

          {/* Document Attachment Upload */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Upload className="w-4 h-4 text-zinc-400" />
              Document Attachment (PDF or Image, max 5MB)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={handleFileUpload}
                disabled={uploading}
                className="text-xs text-zinc-400 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700 cursor-pointer"
              />
              {uploading && (
                <div className="flex items-center gap-1.5 text-xs text-amber-400">
                  <Loader2 className="w-4 h-4 animate-spin" /> Uploading to R2...
                </div>
              )}
            </div>
            {fileUrl && (
              <div className="flex items-center gap-2 p-2 bg-zinc-950 rounded-xl border border-zinc-800 mt-2 text-xs text-zinc-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate flex-1">{fileUrl}</span>
                <a
                  href={fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> View
                </a>
                <button
                  type="button"
                  onClick={() => setFileUrl("")}
                  className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                  title="Remove file"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Notes / Description */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-300">
              Notes & Renewal Instructions (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Visa renewal requires passport valid for at least 6 months, submit to HR 1 month before expiry."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || uploading}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Document Record"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

