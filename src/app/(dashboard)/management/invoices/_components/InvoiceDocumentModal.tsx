"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Invoice, CompanyInfo } from "../types";
import { generateInvoicePDF } from "./pdf/generateInvoicePdf";
import { numberToWords } from "@/app/(dashboard)/management/document/_components/utils/numberToWords";
import { formatNumericInvoiceId } from "@/lib/formatInvoice";
import {
  X,
  Download,
  Printer,
  Receipt,
  CheckCircle2,
  Calendar,
  User,
  CreditCard,
  MapPin,
  Utensils,
  Phone,
  Hash,
  Loader2,
  FileText,
  Clock,
  Building2,
  ChefHat,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { exportInvoicesToExcel } from "@/lib/exportInvoicesExcel";
import { restoreInvoices } from "../actions";
import { usePrinter } from "@/components/PrinterContext";

interface InvoiceDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  company: CompanyInfo | null;
  canManage?: boolean;
  onRecover?: (invoiceId: string) => void;
}

export default function InvoiceDocumentModal({
  isOpen,
  onClose,
  invoice,
  company,
  canManage = false,
  onRecover,
}: InvoiceDocumentModalProps) {
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isThermalPrinting, setIsThermalPrinting] = useState(false);
  const [thermalPrintStatus, setThermalPrintStatus] = useState<string | null>(null);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoverySuccess, setRecoverySuccess] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"document" | "thermal">("document");
  const documentRef = useRef<HTMLDivElement>(null);
  const thermalRef = useRef<HTMLDivElement>(null);
  const { config: printerConfig, connectionState, printFormattedDocument } = usePrinter();

  // Preload logo as base64 for jsPDF
  useEffect(() => {
    const loadLogo = async () => {
      try {
        const response = await fetch("/aarna.png");
        const blob = await response.blob();
        const reader = new FileReader();
        reader.onloadend = () => {
          setLogoBase64(reader.result as string);
        };
        reader.readAsDataURL(blob);
      } catch (err) {
        console.warn("Could not load /aarna.png for PDF generation", err);
      }
    };
    loadLogo();
  }, []);

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !invoice) return null;

  const currencySymbol = company?.currencySymbol || "$";
  const currencyCode = company?.currencyCode || "GYD";
  const numericInvoiceId = formatNumericInvoiceId(invoice.invoiceId);

  const handleRecoverInvoice = async () => {
    if (!invoice) return;
    if (
      !confirm(
        `Are you sure you want to recover invoice #${numericInvoiceId}? It will be restored back to Active Invoices.`
      )
    ) {
      return;
    }
    setIsRecovering(true);
    setRecoveryError(null);
    try {
      const res = await restoreInvoices([invoice.id]);
      if (res.success) {
        setRecoverySuccess(true);
        invoice.isDeleted = false;
        if (onRecover) {
          onRecover(invoice.id);
        }
      } else {
        setRecoveryError(res.error || "Failed to recover invoice.");
      }
    } catch (err: any) {
      setRecoveryError(err?.message || "Failed to recover invoice.");
    } finally {
      setIsRecovering(false);
    }
  };

  const dateObj = new Date(invoice.createdAt);
  const formattedDate = dateObj.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const formattedTime = dateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const items = invoice.items && invoice.items.length > 0
    ? invoice.items
    : [
        {
          id: "1",
          name: "Food & Beverage Order",
          price: invoice.subtotal || invoice.total,
          quantity: 1,
          total: invoice.subtotal || invoice.total,
        },
      ];

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      generateInvoicePDF(invoice, company, logoBase64);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // Dedicated clean printing via isolated hidden iframe (A4 or browser fallback)
  const handleBrowserPrint = (mode: "document" | "thermal" = viewMode) => {
    const targetElement = mode === "document" ? documentRef.current : thermalRef.current;
    if (!targetElement) return;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const isThermal = mode === "thermal";
    const styles = isThermal
      ? `
        @page {
          size: 80mm auto;
          margin: 2mm;
        }
        body {
          font-family: monospace, -apple-system, sans-serif;
          width: 76mm;
          margin: 0 auto;
          padding: 3mm 1mm;
          color: #000;
          font-size: 11px;
          line-height: 1.35;
        }
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        .no-print { display: none !important; }
        .thermal-border { border-top: 1px dashed #000; border-bottom: 1px dashed #000; }
        .thermal-row { display: flex; justify-content: space-between; margin-bottom: 2px; }
      `
      : `
        @page {
          size: A4 portrait;
          margin: 10mm;
        }
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          color: #18181b;
          background: #ffffff;
          padding: 0;
        }
        .no-print { display: none !important; }
      `;

    // Clone target node and strip buttons/interactive elements
    const clone = targetElement.cloneNode(true) as HTMLElement;
    // ensure watermarks and colors stay visible
    clone.style.boxShadow = "none";
    clone.style.border = "none";
    clone.style.margin = "0";
    clone.style.width = "100%";

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bill_${numericInvoiceId}</title>
          <link rel="stylesheet" href="/_next/static/css/app/layout.css">
          <script src="https://cdn.tailwindcss.com"></script>
          <style>${styles}</style>
        </head>
        <body class="bg-white text-zinc-900 p-0 m-0">
          ${clone.outerHTML}
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 450);
  };

  const handlePrint = async (mode: "document" | "thermal" = viewMode) => {
    setThermalPrintStatus(null);

    if (mode === "thermal") {
      const savedStationPrinter =
        typeof window !== "undefined"
          ? localStorage.getItem("aarna_user_receipt_printer") || ""
          : "";
      const targetPrinter =
        savedStationPrinter.trim() || printerConfig.windowsPrinterName.trim();

      const canDirectPrint =
        printerConfig.transport !== "windows"
          ? connectionState !== "disconnected"
          : Boolean(targetPrinter);

      if (canDirectPrint) {
        setIsThermalPrinting(true);
        const res = await printFormattedDocument(invoice, company, {
          label: `Invoice #${numericInvoiceId}`,
          overrideWindowsPrinterName: targetPrinter || undefined,
        });
        setIsThermalPrinting(false);

        if (res.success) {
          setThermalPrintStatus(
            `Printed #${numericInvoiceId} to ${res.printerUsed || "thermal printer"}.`
          );
          return;
        }
        console.info("Direct thermal print failed, falling back to browser print:", res.error);
      }
    }

    handleBrowserPrint(mode);
  };

  const amountInWords = `${numberToWords(Math.round(invoice.total))} ${currencyCode} Only`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* MODAL TOP TOOLBAR */}
        <div className="px-5 py-4 bg-zinc-900/90 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-600/20 border border-amber-500/30 flex items-center justify-center text-amber-500">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-white tracking-tight">
                  Invoice & Bill Document
                </h3>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  #{numericInvoiceId}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {invoice.invoiceStatus || "PAID"}
                </span>
                {invoice.isDeleted && !recoverySuccess && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 flex items-center gap-1">
                    <Trash2 className="w-2.5 h-2.5" />
                    DELETED
                  </span>
                )}
              </div>
              <p className="text-[11px] text-zinc-400">
                Official Computer-Generated Bill Record
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="bg-zinc-950 p-1 border border-zinc-800 rounded-xl flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("document")}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === "document"
                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">A4 Document</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("thermal")}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  viewMode === "thermal"
                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Thermal (80mm)</span>
              </button>
            </div>

            {/* View KOT History Button - Admin / Owner Only */}
            {canManage && (
              <a
                href={`/management/kots/${invoice.id}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-semibold rounded-xl text-xs border border-amber-500/30 transition-all cursor-pointer shadow-sm"
                title="View all chronological KOT history tickets"
              >
                <ChefHat className="w-4 h-4 text-amber-500" />
                <span className="hidden md:inline">KOTs ({invoice.kotsCount || invoice.kots?.length || 1})</span>
              </a>
            )}

            {/* Print Button */}
            <button
              type="button"
              onClick={() => void handlePrint(viewMode)}
              disabled={isThermalPrinting}
              className="flex items-center gap-2 px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold rounded-xl text-xs border border-zinc-700 transition-all cursor-pointer shadow-sm disabled:opacity-60"
              title={
                viewMode === "thermal"
                  ? "Print directly to configured thermal printer (or browser fallback)"
                  : "Print A4 Bill"
              }
            >
              {isThermalPrinting ? (
                <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
              ) : (
                <Printer className="w-4 h-4 text-amber-400" />
              )}
              <span>{isThermalPrinting ? "Printing..." : "Print"}</span>
            </button>

            {/* Download PDF Button */}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-orange-500/10 disabled:opacity-60"
            >
              {isDownloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download PDF</span>
            </button>

            {/* Download Excel Button */}
            <button
              type="button"
              onClick={() => {
                if (!invoice) return;
                exportInvoicesToExcel({
                  invoices: [invoice],
                  currencySymbol: company?.currencySymbol || "$",
                  filenamePrefix: `Invoice_${invoice.invoiceId}`,
                  branchName: invoice.branch?.name,
                  includeTrackId: canManage,
                });
              }}
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-md shadow-emerald-600/10"
              title="Download this bill in Excel format (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-100" />
              <span>Excel</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-xl transition-all cursor-pointer border border-transparent hover:border-zinc-700"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* DIRECT THERMAL PRINT FEEDBACK BANNER */}
        {thermalPrintStatus && (
          <div className="px-5 py-2 bg-emerald-950/60 border-b border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{thermalPrintStatus}</span>
            </div>
            <button
              type="button"
              onClick={() => setThermalPrintStatus(null)}
              className="text-emerald-400 hover:text-white p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* DELETED INVOICE ALERT & RECOVERY BANNER */}
        {invoice.isDeleted && !recoverySuccess && (
          <div className="bg-red-950/70 border-b border-red-500/30 px-5 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-red-500/20 text-red-400 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-red-300">Archived / Deleted Record</span>
                <p className="text-[11px] text-red-200/80">
                  This invoice is marked as deleted and excluded from live revenue and active operations.
                </p>
              </div>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={handleRecoverInvoice}
                disabled={isRecovering}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all cursor-pointer shadow-md disabled:opacity-50"
              >
                {isRecovering ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="w-3.5 h-3.5" />
                )}
                <span>Recover This Invoice</span>
              </button>
            )}
          </div>
        )}

        {recoverySuccess && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/30 px-5 py-3 flex items-center gap-2 text-xs font-semibold text-emerald-300 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Invoice has been successfully recovered and restored to active records!</span>
          </div>
        )}

        {recoveryError && (
          <div className="bg-red-950/80 border-b border-red-500/30 px-5 py-3 flex items-center gap-2 text-xs font-semibold text-red-300 shrink-0">
            <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
            <span>{recoveryError}</span>
          </div>
        )}

        {/* MODAL BODY (SCROLLABLE DOCUMENT CANVAS) */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-zinc-950/70 scrollbar-thin">
          {viewMode === "document" ? (
            /* ============================================================== */
            /* A4 DOCUMENT FORMAT PREVIEW                                     */
            /* ============================================================== */
            <div
              ref={documentRef}
              id="invoice-printable-document"
              className="relative w-full max-w-[780px] mx-auto bg-white text-zinc-900 border border-zinc-300 rounded-xl shadow-2xl overflow-hidden p-6 md:p-8 select-text"
            >
              {/* TOP COLOR STRIPES */}
              <div className="absolute top-0 left-0 right-0">
                <div className="h-3 w-full bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600" />
                <div className="h-1 w-full bg-amber-400" />
              </div>

              {/* BACKGROUND WATERMARK */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden z-0">
                <div className="relative w-72 h-72 opacity-[0.06] transform -rotate-12">
                  <Image
                    src="/aarna.png"
                    alt="Aarna Watermark"
                    fill
                    sizes="288px"
                    className="object-contain"
                  />
                </div>
              </div>

              {/* MAIN CONTENT LAYER */}
              <div className="relative z-10 space-y-6 pt-2">
                {/* 1. BRAND HEADER */}
                <div className="flex justify-between items-start border-b-2 border-orange-500/20 pb-5">
                  <div className="space-y-1.5 max-w-[70%]">
                    <h1 className="text-2xl font-black tracking-tight text-orange-600">
                      {company?.name || "AARNA INDIAN FOOD"}
                    </h1>
                    <p className="text-[11px] font-semibold text-zinc-700 uppercase tracking-wider">
                      Authentic Indian Cuisine, Tandoor & Curries
                    </p>
                    <div className="text-[10px] text-zinc-600 space-y-0.5 leading-relaxed pt-1">
                      <p>
                        <span className="font-bold text-zinc-800">Georgetown:</span>{" "}
                        Lot 51 Seaforth St, Campbellville, Georgetown, Guyana
                      </p>
                      <p>
                        <span className="font-bold text-zinc-800">Berbice:</span>{" "}
                        Lot 121, Public Road, No.2 Village, East Canje Berbice, Guyana
                      </p>
                      <p className="text-[9.5px] pt-0.5 text-zinc-500">
                        <span>Tel: {company?.phone || "+592 675-0093 / +592 759-3957"}</span>
                        <span className="mx-1.5 text-zinc-300">|</span>
                        <span>Email: {company?.email || "info@aarnaindianfood.com"}</span>
                        <span className="mx-1.5 text-zinc-300">|</span>
                        <span className="text-orange-600 font-bold">Web: aarnaindianfood.com</span>
                      </p>
                      {company?.VATNumber && (
                        <p className="text-[10px] font-bold text-zinc-800 pt-0.5">
                          VAT Registration No:{" "}
                          <span className="text-orange-700 font-mono">
                            {company.VATNumber}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Logo Right */}
                  <div className="relative w-20 h-20 shrink-0">
                    <Image
                      src="/aarna.png"
                      alt="Aarna Logo"
                      fill
                      sizes="80px"
                      className="object-contain"
                    />
                  </div>
                </div>

                {/* 2. DOCUMENT TITLE & STATUS BAR */}
                <div className="flex flex-wrap items-center justify-between bg-orange-50/90 border border-amber-300/80 px-4 py-2 rounded-lg shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-orange-600 uppercase tracking-widest">
                      TAX INVOICE & BILL
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {invoice.invoiceStatus || "PAID"}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-600 font-medium text-right">
                    <div>
                      Bill Date:{" "}
                      <span className="font-bold text-zinc-900">
                        {formattedDate} • {formattedTime}
                      </span>
                    </div>
                    {invoice.heldAt && (
                      <div className="text-[10px] text-zinc-500">
                        Hold Date:{" "}
                        <span className="font-semibold text-zinc-700">
                          {new Date(invoice.heldAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. INVOICE PARTICULARS & CUSTOMER DETAILS (2-Column Grid) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-zinc-50/90 border border-zinc-200 p-4 rounded-xl text-xs">
                  {/* Left Column: Bill & Branch Details */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-orange-600 uppercase tracking-wider border-b border-zinc-200 pb-1">
                      Billing Information
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Invoice No:</span>
                      <span className="col-span-2 font-mono font-bold text-zinc-900">
                        {numericInvoiceId}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Branch Outlet:</span>
                      <span className="col-span-2 font-semibold text-zinc-800">
                        {invoice.branch?.name || "Main Restaurant Branch"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Payment Mode:</span>
                      <span className="col-span-2 font-bold text-amber-700">
                        {invoice.paymentMode || "CASH"}
                      </span>
                    </div>
                    {canManage && (
                      <div className="grid grid-cols-3 gap-1 items-center">
                        <span className="text-zinc-500 font-medium">Kitchen KOTs:</span>
                        <div className="col-span-2 flex items-center gap-2">
                          <span className="font-bold text-zinc-900">
                            {invoice.kotsCount ?? invoice.kots?.length ?? 1} Printed
                          </span>
                          <a
                            href={`/management/kots/${invoice.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-bold text-orange-600 hover:text-orange-700 underline"
                          >
                            View Logs →
                          </a>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Customer & Service Details */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-orange-600 uppercase tracking-wider border-b border-zinc-200 pb-1">
                      Customer & Service
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Customer:</span>
                      <span className="col-span-2 font-bold text-zinc-900">
                        {invoice.clientName || "Walk-in Customer"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Phone No:</span>
                      <span className="col-span-2 text-zinc-700">
                        {invoice.clientPhone || "N/A"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Table / Order:</span>
                      <span className="col-span-2 font-semibold text-zinc-800">
                        {invoice.tableNo ? `Table #${invoice.tableNo}` : "Counter / Dine-In"}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <span className="text-zinc-500 font-medium">Billed By:</span>
                      <span className="col-span-2 text-zinc-800 font-medium">
                        {invoice.cashier || "Staff"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4. LINE ITEMS TABLE */}
                <div className="overflow-hidden border border-zinc-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-amber-100/70 border-b border-amber-200 text-zinc-800 font-extrabold uppercase text-[10.5px]">
                        <th className="py-2.5 px-3 w-10 text-center">#</th>
                        <th className="py-2.5 px-3">Item Description</th>
                        <th className="py-2.5 px-3 text-right">Unit Price</th>
                        <th className="py-2.5 px-3 text-center w-16">Qty</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/80">
                      {items.map((item, idx) => (
                        <tr
                          key={item.id || idx}
                          className={idx % 2 === 1 ? "bg-zinc-50/60" : "bg-white"}
                        >
                          <td className="py-2.5 px-3 text-center text-zinc-500 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-zinc-900">
                            <div className="flex items-center gap-2">
                              <span>{item.name}</span>
                              {item.category && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-700 text-[9px] font-bold uppercase tracking-wider">
                                  {item.category}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right text-zinc-600 font-mono">
                            {currencySymbol}
                            {Number(item.price).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-zinc-800 font-mono">
                            {item.quantity}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-zinc-900 font-mono">
                            {currencySymbol}
                            {Number(item.total).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 5. TOTALS & SUMMARY SECTION */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pt-2">
                  {/* Left: Amount in Words & Notes (7 cols) */}
                  <div className="md:col-span-7 space-y-3">
                    <div className="bg-zinc-50 p-3.5 rounded-xl border border-zinc-200 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
                        Amount in Words
                      </span>
                      <p className="text-xs font-semibold text-zinc-800 italic leading-snug">
                        {amountInWords}
                      </p>
                    </div>

                    {invoice.notes && (
                      <div className="bg-amber-50/60 p-3 rounded-xl border border-amber-200/80 text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block mb-0.5">
                          Special Instructions / Remarks
                        </span>
                        <p className="text-zinc-700">{invoice.notes}</p>
                      </div>
                    )}

                    <div className="text-[10px] text-zinc-500 space-y-1 pt-1">
                      <p className="font-semibold text-zinc-700">Notice:</p>
                      <p>
                        • All food items prepared fresh to order. Please preserve this invoice for verification.
                      </p>
                      <p>
                        • For catering, celebrations or feedback, call{" "}
                        <span className="font-semibold text-zinc-800">
                          {company?.phone || "+592 675-0093"}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Financial Breakdown Box (5 cols) */}
                  <div className="md:col-span-5 bg-zinc-50/90 border border-zinc-200 rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between text-zinc-600">
                      <span>Subtotal:</span>
                      <span className="font-mono font-semibold text-zinc-900">
                        {currencySymbol}
                        {Number(invoice.subtotal).toFixed(2)}
                      </span>
                    </div>

                    {invoice.discount > 0 && (
                      <div className="flex justify-between text-red-600 font-semibold">
                        <span>Discount Applied:</span>
                        <span className="font-mono">
                          -{currencySymbol}
                          {Number(invoice.discount).toFixed(2)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-zinc-600">
                      <span>
                        VAT {invoice.taxAmount > 0 ? "(14%)" : "(0%)"}:
                      </span>
                      <span className="font-mono font-semibold text-zinc-900">
                        {invoice.taxAmount > 0
                          ? `${currencySymbol}${Number(invoice.taxAmount).toFixed(2)}`
                          : "EXEMPT"}
                      </span>
                    </div>

                    {/* Grand Total Box */}
                    <div className="border-t-2 border-orange-500/30 pt-2.5 mt-2">
                      <div className="flex justify-between items-center bg-orange-50 border border-orange-300 p-2.5 rounded-lg">
                        <span className="text-xs font-black text-zinc-900 uppercase">
                          Grand Total:
                        </span>
                        <span className="text-base font-black text-orange-600 font-mono">
                          {currencySymbol}
                          {Number(invoice.total).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 6. SIGNATURE & AUTHENTICATION */}
                <div className="pt-6 border-t border-zinc-200 flex justify-between items-end text-center text-xs text-zinc-500">
                  <div className="w-48 space-y-1">
                    <div className="border-b border-zinc-300 pb-1" />
                    <span className="text-[10px] font-medium text-zinc-600 block">
                      Authorized Signatory (Aarna)
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-orange-600 tracking-wider">
                      THANK YOU FOR DINING WITH US!
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      Authentic Indian Hospitality • Please Visit Again
                    </p>
                  </div>

                  <div className="w-48 space-y-1">
                    <div className="border-b border-zinc-300 pb-1" />
                    <span className="text-[10px] font-medium text-zinc-600 block">
                      Customer Signature / Received By
                    </span>
                  </div>
                </div>

                {/* 7. FOOTER */}
                <div className="pt-4 border-t border-zinc-200 text-center text-[9px] text-zinc-400">
                  <p>
                    This is an authentic computer-generated official billing document issued by{" "}
                    {company?.name || "Aarna Indian Food"}. Valid proof of payment.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* ============================================================== */
            /* 80mm THERMAL RECEIPT PREVIEW                                   */
            /* ============================================================== */
            <div
              ref={thermalRef}
              id="invoice-printable-thermal"
              className="w-[80mm] max-w-[80mm] mx-auto bg-white text-black p-4 font-mono text-[11px] leading-relaxed shadow-xl border border-zinc-300 rounded-sm"
            >
              <div className="text-center space-y-1">
                <div className="font-extrabold text-sm uppercase">
                  {company?.name || "AARNA INDIAN FOOD"}
                </div>
                <div className="text-[10px]">
                  GEORGETOWN: +592 675-0093
                  <br />
                  BERBICE: +592 759-3957
                </div>
                {company?.VATNumber && (
                  <div className="text-[10px] font-bold">
                    VAT REG NO: {company.VATNumber}
                  </div>
                )}
                <div className="text-[10px] font-bold pt-1">
                  *** TAX INVOICE ***
                </div>
              </div>

              <div className="border-t border-b border-black border-dashed my-2 py-1 space-y-0.5 text-[10px]">
                <div className="flex justify-between">
                  <span>INV NO:</span>
                  <span className="font-bold">{numericInvoiceId}</span>
                </div>
                <div className="flex justify-between">
                  <span>DATE:</span>
                  <span>{formattedDate} {formattedTime}</span>
                </div>
                <div className="flex justify-between">
                  <span>CASHIER:</span>
                  <span>{invoice.cashier}</span>
                </div>
                <div className="flex justify-between">
                  <span>CUSTOMER:</span>
                  <span>{invoice.clientName || "WALK-IN"}</span>
                </div>
                {invoice.tableNo && (
                  <div className="flex justify-between">
                    <span>TABLE:</span>
                    <span>#{invoice.tableNo}</span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="space-y-1 py-1 text-[11px]">
                {items.map((item, i) => (
                  <div key={i} className="space-y-0.5">
                    <div className="font-bold flex items-center justify-between">
                      <span>{item.name}</span>
                      {item.category && (
                        <span className="text-[8.5px] font-normal text-zinc-600">[{item.category}]</span>
                      )}
                    </div>
                    <div className="flex justify-between text-[10px]">
                      <span>
                        {item.quantity} x {currencySymbol}{Number(item.price).toFixed(2)}
                      </span>
                      <span className="font-bold">
                        {currencySymbol}{Number(item.total).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="border-t border-black border-dashed my-2 pt-1 space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span>SUBTOTAL:</span>
                  <span>{currencySymbol}{Number(invoice.subtotal).toFixed(2)}</span>
                </div>
                {invoice.discount > 0 && (
                  <div className="flex justify-between">
                    <span>DISCOUNT:</span>
                    <span>-{currencySymbol}{Number(invoice.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>VAT (14%):</span>
                  <span>{currencySymbol}{Number(invoice.taxAmount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs font-black border-t border-black pt-1">
                  <span>TOTAL:</span>
                  <span>{currencySymbol}{Number(invoice.total).toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>PAYMENT:</span>
                  <span className="font-bold">{invoice.paymentMode}</span>
                </div>
              </div>

              <div className="text-center pt-3 space-y-1 text-[9.5px]">
                <div className="font-bold">THANK YOU FOR YOUR BUSINESS!</div>
                <div>PLEASE VISIT AGAIN</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
