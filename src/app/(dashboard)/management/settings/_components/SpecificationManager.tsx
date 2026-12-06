"use client";

import React, { useState } from "react";
import {
  createItemSpecification,
  updateItemSpecification,
  deleteItemSpecification,
  type ItemSpecificationDTO,
} from "../specActions";
import {
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Loader2,
  SlidersHorizontal,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

interface SpecificationManagerProps {
  specifications: ItemSpecificationDTO[];
}

export default function SpecificationManager({
  specifications: initialSpecs,
}: SpecificationManagerProps) {
  const [specs, setSpecs] = useState<ItemSpecificationDTO[]>(initialSpecs);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editSortOrder, setEditSortOrder] = useState<number>(0);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    setError(null);
    setSuccess(null);

    const res = await createItemSpecification(newName);
    if (res.success) {
      setSuccess(`Added specification "${newName.trim()}".`);
      setNewName("");
      window.location.reload();
    } else {
      setError(res.error || "Failed to add specification.");
    }
    setAdding(false);
  };

  const handleStartEdit = (spec: ItemSpecificationDTO) => {
    setEditingId(spec.id);
    setEditName(spec.name);
    setEditSortOrder(spec.sortOrder);
    setError(null);
    setSuccess(null);
  };

  const handleSaveEdit = async (spec: ItemSpecificationDTO) => {
    if (!editName.trim()) return;
    setSavingId(spec.id);
    setError(null);

    const res = await updateItemSpecification(
      spec.id,
      editName,
      spec.isActive,
      editSortOrder
    );

    if (res.success) {
      setSpecs((prev) =>
        prev.map((item) =>
          item.id === spec.id
            ? { ...item, name: editName.trim(), sortOrder: editSortOrder }
            : item
        )
      );
      setEditingId(null);
      setSuccess(`Updated specification "${editName.trim()}".`);
    } else {
      setError(res.error || "Failed to update specification.");
    }
    setSavingId(null);
  };

  const handleToggleActive = async (spec: ItemSpecificationDTO) => {
    setSavingId(spec.id);
    setError(null);
    const nextActive = !spec.isActive;
    const res = await updateItemSpecification(
      spec.id,
      spec.name,
      nextActive,
      spec.sortOrder
    );
    if (res.success) {
      setSpecs((prev) =>
        prev.map((item) =>
          item.id === spec.id ? { ...item, isActive: nextActive } : item
        )
      );
    } else {
      setError(res.error || "Failed to toggle specification status.");
    }
    setSavingId(null);
  };

  const handleDelete = async (spec: ItemSpecificationDTO) => {
    if (!confirm(`Delete specification "${spec.name}" from POS item options?`)) {
      return;
    }
    setDeletingId(spec.id);
    setError(null);

    const res = await deleteItemSpecification(spec.id);
    if (res.success) {
      setSpecs((prev) => prev.filter((item) => item.id !== spec.id));
      setSuccess(`Deleted specification "${spec.name}".`);
    } else {
      setError(res.error || "Failed to delete specification.");
    }
    setDeletingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {error && (
        <div className="p-3.5 bg-red-950/50 border border-red-500/30 rounded-xl text-red-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{success}</span>
        </div>
      )}

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-amber-400 shrink-0">
          <SlidersHorizontal className="w-4 h-4" />
          <span>Add POS Specification:</span>
        </div>
        <input
          type="text"
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="e.g. Less Sugar, Extra Sauce, No Onion/Garlic..."
          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={adding || !newName.trim()}
          className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-zinc-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/15 transition cursor-pointer disabled:opacity-50"
        >
          {adding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>Add Option</span>
        </button>
      </form>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
        <table className="w-full border-collapse text-left text-xs text-zinc-300">
          <thead className="bg-zinc-900/80 text-[11px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="px-5 py-3.5 w-20">Order</th>
              <th className="px-5 py-3.5">Specification Name</th>
              <th className="px-5 py-3.5">POS Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {specs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-zinc-500">
                  No specifications configured. Add one above to show in POS Billing.
                </td>
              </tr>
            ) : (
              specs.map((spec) => {
                const isEditing = editingId === spec.id;
                return (
                  <tr key={spec.id} className="hover:bg-zinc-800/20 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-zinc-400">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editSortOrder}
                          onChange={(e) => setEditSortOrder(Number(e.target.value) || 0)}
                          className="w-14 bg-zinc-950 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-white"
                        />
                      ) : (
                        `#${spec.sortOrder}`
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-white">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full max-w-xs bg-zinc-950 border border-amber-500/50 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                        />
                      ) : (
                        spec.name
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(spec)}
                        disabled={savingId === spec.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase cursor-pointer transition ${
                          spec.isActive
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/20"
                            : "bg-zinc-800 text-zinc-400 border border-zinc-700 hover:text-white"
                        }`}
                        title="Click to toggle availability in POS"
                      >
                        {spec.isActive ? "Active in POS" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(spec)}
                              disabled={savingId === spec.id}
                              className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer"
                              title="Save"
                            >
                              {savingId === spec.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(spec)}
                              className="p-1.5 text-zinc-400 hover:text-amber-400 hover:bg-zinc-800 rounded-lg cursor-pointer"
                              title="Edit Specification"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(spec)}
                              disabled={deletingId === spec.id}
                              className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer"
                              title="Delete Specification"
                            >
                              {deletingId === spec.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </button>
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
    </div>
  );
}
