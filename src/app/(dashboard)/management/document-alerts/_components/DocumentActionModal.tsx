"use client";

import React, { useState } from "react";
import { X, CheckCircle2, Calendar, Loader2 } from "lucide-react";
import { TrackedDocumentItem, takeActionOnDocument } from "../actions";

interface DocumentActionModalProps {
  document: TrackedDocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DocumentActionModal({
  document,
  isOpen,
  onClose,
  onSuccess,
}: DocumentActionModalProps) {
  const [mode, setMode] = useState<"ACTION" | "RENEW">("ACTION");
  const [actionNotes, setActionNotes] = useState("");
  const [newExpiryDate, setNewExpiryDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !document) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (mode === "RENEW" && !newExpiryDate) {
      setError("Please select the new expiration date for this renewed document.");
      setLoading(false);
      return;
    }

    const res = await takeActionOnDocument(
      document.id,
      actionNotes,
      mode === "RENEW" ? newExpiryDate : undefined
    );

    if (res.success) {
      onSuccess();
      onClose();
      setActionNotes("");
      setNewExpiryDate("");
    } else {
      setError(res.error || "Failed to record action.");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/60">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-amber-500" />
              Resolve / Renew Document
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5 truncate max-w-sm">
              {document.title} {document.userName ? `• ${document.userName}` : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 bg-red-950/50 border border-red-800 text-red-300 text-xs rounded-xl">
              {error}
            </div>
          )}

          {/* Mode Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => setMode("ACTION")}
              className={`py-2 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                mode === "ACTION"
                  ? "bg-amber-500 text-zinc-950 shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Mark Action Taken
            </button>
            <button
              type="button"
              onClick={() => setMode("RENEW")}
              className={`py-2 px-3 text-xs font-bold rounded-lg transition cursor-pointer ${
                mode === "RENEW"
                  ? "bg-amber-500 text-zinc-950 shadow"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Record Full Renewal
            </button>
          </div>

          {mode === "ACTION" ? (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300 leading-relaxed">
              <strong>Notice:</strong> Marking action taken will pause recurring expiration notifications
              and flag this document as handled or under renewal.
            </div>
          ) : (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 leading-relaxed">
              <strong>Full Renewal:</strong> Enter the new expiration date. The document will be reset
              to Active and tracked for future expirations.
            </div>
          )}

          {/* New Expiry Date (if renew) */}
          {mode === "RENEW" && (
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-500" />
                New Expiration Date <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                required
                value={newExpiryDate}
                onChange={(e) => setNewExpiryDate(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          )}

          {/* Action Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-300">
              {mode === "RENEW" ? "Renewal Notes / Ref #" : "Action Description / Status"}
            </label>
            <textarea
              rows={3}
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              placeholder={
                mode === "RENEW"
                  ? "e.g. New passport issued with #A9823190 valid for 10 years"
                  : "e.g. Renewal submitted to Immigration / Embassy, waiting for certificate copy"
              }
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-amber-500 transition"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold rounded-xl text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-zinc-950 font-bold rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition cursor-pointer disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "RENEW" ? "Confirm Renewal" : "Save Action"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

