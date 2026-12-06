"use client";

import React from "react";
import { 
  X, 
  ChefHat, 
  Printer, 
  CheckSquare, 
  Square, 
  Minus, 
  Plus, 
  Receipt, 
  AlertCircle,
  Clock,
  UtensilsCrossed,
  Sparkles,
  Loader2
} from "lucide-react";

export interface PrintableKotItem {
  id: string; // unique key in cart
  productId: string;
  name: string;
  quantity: number;
  printQuantity: number;
  isComplement: boolean;
  specification?: string;
  category?: string;
  categories?: string[];
  selected: boolean;
}

interface PrintKOTModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableNo: string;
  setTableNo: (table: string) => void;
  kotNotes: string;
  setKotNotes: (notes: string) => void;
  items: PrintableKotItem[];
  onToggleItem: (id: string) => void;
  onUpdatePrintQuantity: (id: string, delta: number) => void;
  onSelectAll: (select: boolean) => void;
  onConfirmPrint: (selectedItems: PrintableKotItem[]) => Promise<void>;
  loading: boolean;
  activeKotPrinter?: string;
  isUpdate?: boolean;
}

export default function PrintKOTModal({
  isOpen,
  onClose,
  tableNo,
  setTableNo,
  kotNotes,
  setKotNotes,
  items,
  onToggleItem,
  onUpdatePrintQuantity,
  onSelectAll,
  onConfirmPrint,
  loading,
  activeKotPrinter = "",
  isUpdate = false
}: PrintKOTModalProps) {
  if (!isOpen) return null;

  const selectedItems = items.filter((item) => item.selected);
  const selectedCount = selectedItems.length;
  const totalCount = items.length;
  const allSelected = totalCount > 0 && selectedCount === totalCount;
  const noneSelected = selectedCount === 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCount === 0 || loading) return;
    await onConfirmPrint(selectedItems);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div 
        className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-800/80 bg-zinc-950/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-white uppercase tracking-wider">
                  {isUpdate ? "Update Kitchen Order Ticket" : "Print Kitchen Order Ticket (KOT)"}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Selective Print
                </span>
              </div>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                Check only the items to prepare now. Unchecked items stay stored on the bill.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-800 transition-all cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin">
          
          {/* Table & Notes configuration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-zinc-950/50 border border-zinc-850 rounded-xl">
            <div>
              <label className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                Table Number <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Table 4"
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-750 rounded-lg text-white placeholder-zinc-650 text-xs font-bold focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                Kitchen Station / Printer
              </label>
              <div className="px-3 py-1.5 bg-zinc-900/80 border border-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 flex items-center justify-between">
                <span className="truncate">{activeKotPrinter || "Default KOT Station"}</span>
                <span className="text-[8px] font-black uppercase text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 shrink-0">
                  {activeKotPrinter ? "Assigned" : "Auto"}
                </span>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                Kitchen Instructions / KOT Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Less spicy, serve starter first, extra gravy..."
                value={kotNotes}
                onChange={(e) => setKotNotes(e.target.value)}
                className="w-full px-3 py-1.5 bg-zinc-900 border border-zinc-750 rounded-lg text-white placeholder-zinc-650 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Item Selection Toolbar */}
          <div className="flex items-center justify-between border-b border-zinc-800 pb-2 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-white uppercase tracking-wider">
                Select Items to Print
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                selectedCount > 0 
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" 
                  : "bg-red-500/15 text-red-400 border border-red-500/30"
              }`}>
                {selectedCount} of {totalCount} selected
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectAll(true)}
                disabled={allSelected}
                className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 hover:text-amber-400 bg-zinc-800 hover:bg-zinc-750 px-2 py-1 rounded border border-zinc-700 transition-colors disabled:opacity-40 cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => onSelectAll(false)}
                disabled={noneSelected}
                className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-750 px-2 py-1 rounded border border-zinc-700 transition-colors disabled:opacity-40 cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </div>

          {/* Items List */}
          <div className="space-y-2">
            {items.length === 0 ? (
              <div className="py-8 text-center text-xs text-zinc-500">
                No items in bill to print.
              </div>
            ) : (
              items.map((item) => {
                const isChecked = item.selected;
                return (
                  <div
                    key={item.id}
                    onClick={() => onToggleItem(item.id)}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                      isChecked
                        ? "bg-amber-500/10 border-amber-500/40 shadow-sm shadow-amber-500/5 hover:border-amber-500/60"
                        : "bg-zinc-950/40 border-zinc-850 hover:border-zinc-800 opacity-60 hover:opacity-85"
                    }`}
                  >
                    {/* Checkbox and Name */}
                    <div className="flex items-center gap-3 min-w-0 flex-1 pr-3">
                      <div className="shrink-0 text-amber-400">
                        {isChecked ? (
                          <CheckSquare className="w-5 h-5 text-amber-500" />
                        ) : (
                          <Square className="w-5 h-5 text-zinc-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-xs font-bold truncate ${isChecked ? "text-white" : "text-zinc-400"}`}>
                            {item.name}
                          </span>
                          {item.isComplement && (
                            <span className="text-[7.5px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-black uppercase">
                              Free
                            </span>
                          )}
                        </div>
                        {item.specification && (
                          <div className="text-[9px] text-amber-400/90 italic mt-0.5">
                            ↳ Note: {item.specification}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quantity & Status Badge */}
                    <div className="flex items-center gap-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {/* Quantity adjuster (if checked) */}
                      {isChecked ? (
                        <div className="flex items-center bg-zinc-950 border border-zinc-800 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdatePrintQuantity(item.id, -1)}
                            disabled={item.printQuantity <= 1}
                            className="p-1 text-zinc-400 hover:text-white rounded disabled:opacity-30 cursor-pointer"
                            title="Decrease quantity to print"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-12 text-center text-[10px] font-black text-amber-400">
                            {item.printQuantity} / {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdatePrintQuantity(item.id, 1)}
                            disabled={item.printQuantity >= item.quantity}
                            className="p-1 text-zinc-400 hover:text-white rounded disabled:opacity-30 cursor-pointer"
                            title="Increase quantity to print"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold text-zinc-500">
                          Qty: {item.quantity}
                        </span>
                      )}

                      {/* Status pill */}
                      <span className={`px-2 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider ${
                        isChecked
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-zinc-800/80 text-zinc-450 border border-zinc-700/60"
                      }`}>
                        {isChecked ? "To Cook" : "Billed Only"}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Info notification */}
          <div className="p-3 bg-zinc-950/40 border border-zinc-800 rounded-xl flex items-start gap-2.5 text-[10px] text-zinc-400">
            <Receipt className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-zinc-200">Invoice Data Preservation:</span>
              <p className="mt-0.5 text-zinc-400 leading-normal">
                Items unchecked here are excluded from this kitchen print ticket, but remain 100% saved on this invoice bill for final billing and payment.
              </p>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-zinc-800/80 bg-zinc-950/60 flex items-center justify-between shrink-0">
          <div className="text-[10px] text-zinc-400">
            {selectedCount === 0 ? (
              <span className="text-red-400 font-bold flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Select at least 1 item to print
              </span>
            ) : (
              <span>
                Sending <strong className="text-white">{selectedCount} item{selectedCount > 1 ? "s" : ""}</strong> to kitchen printer
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg border border-zinc-750 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 hover:text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || selectedCount === 0 || !tableNo.trim()}
              className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isUpdate ? "Updating & Printing KOT..." : "Creating & Printing KOT..."}</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span>{`Print KOT (${selectedCount})`}</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
