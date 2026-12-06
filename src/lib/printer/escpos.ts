export interface PrinterStationRecord {
  name: string;
  printerName: string;
  type: string;
  isDefault: boolean;
}

export interface BranchPrinterRecord {
  id?: string;
  _id?: string;
  printerName?: string | null;
  printers?: PrinterStationRecord[];
}

export interface PrintCompanyContext {
  userKotPrinter?: string | null;
  userReceiptPrinter?: string | null;
  branches?: BranchPrinterRecord[];
  branch?: BranchPrinterRecord[];
}

export interface PrintableDocumentContext {
  selectedPrinter?: string | null;
  printerName?: string | null;
  BillType?: string;
  billType?: string;
  invoiceId?: string | null;
  invoiceNo?: string | null;
  kotNo?: string | null;
  branchId?: string | { id?: string; _id?: string } | null;
  branch?: string | { id?: string; _id?: string } | null;
}

export interface PrintResult {
  success: boolean;
  error?: string;
  printerUsed?: string;
}

/**
 * Resolves the appropriate thermal printer name for an invoice or KOT:
 * 1. Explicit printer specified on job (e.g. from user's current session or override)
 * 2. User-specific selected station printer (Receipt vs KOT)
 * 3. Branch designated default printer for the role (RECEIPT or KOT)
 * 4. Any printer matching the role in that branch
 * 5. Branch legacy printerName attribute
 * 6. Local PC configured Windows printer in PrinterContext
 */
export function resolvePrinterName(
  invoice: PrintableDocumentContext | null | undefined,
  Company: PrintCompanyContext | null | undefined
): string | undefined {
  // 1. Direct explicit override
  if (invoice?.selectedPrinter && typeof invoice.selectedPrinter === "string" && invoice.selectedPrinter.trim() !== "") {
    return invoice.selectedPrinter.trim();
  }
  if (invoice?.printerName && typeof invoice.printerName === "string" && invoice.printerName.trim() !== "") {
    return invoice.printerName.trim();
  }

  const isKOT =
    invoice?.BillType === "KOT" ||
    invoice?.billType === "KOT" ||
    (!invoice?.invoiceId && !invoice?.invoiceNo && !!invoice?.kotNo);

  // 2. User-specific preference if provided in Company/context
  if (isKOT && Company?.userKotPrinter && typeof Company.userKotPrinter === "string" && Company.userKotPrinter.trim() !== "") {
    return Company.userKotPrinter.trim();
  }
  if (!isKOT && Company?.userReceiptPrinter && typeof Company.userReceiptPrinter === "string" && Company.userReceiptPrinter.trim() !== "") {
    return Company.userReceiptPrinter.trim();
  }

  // 3. Look up within matched branch
  const branches = Company?.branches || Company?.branch || [];
  const rawBranch = invoice?.branchId ?? invoice?.branch;
  const invoiceBranchId =
    typeof rawBranch === "string"
      ? rawBranch
      : (rawBranch?.id || rawBranch?._id)?.toString();

  if (Array.isArray(branches) && invoiceBranchId) {
    const matchedBranch = branches.find((b) => {
      const bId = (b?.id || b?._id)?.toString();
      return bId === invoiceBranchId;
    });

    if (matchedBranch) {
      const printers = matchedBranch.printers || [];

      if (printers.length > 0) {
        if (isKOT) {
          // Check for default KOT printer in branch
          const defaultKot = printers.find((p) => (p.type === "KOT" || p.type === "BOTH") && p.isDefault);
          if (defaultKot?.printerName) return defaultKot.printerName.trim();

          // Any KOT printer in branch
          const anyKot = printers.find((p) => p.type === "KOT" || p.type === "BOTH");
          if (anyKot?.printerName) return anyKot.printerName.trim();
        } else {
          // Check for default Receipt printer in branch
          const defaultReceipt = printers.find((p) => (p.type === "RECEIPT" || p.type === "BOTH") && p.isDefault);
          if (defaultReceipt?.printerName) return defaultReceipt.printerName.trim();

          // Any Receipt printer in branch
          const anyReceipt = printers.find((p) => p.type === "RECEIPT" || p.type === "BOTH");
          if (anyReceipt?.printerName) return anyReceipt.printerName.trim();
        }
      }

      // Legacy fallback
      if (matchedBranch.printerName && matchedBranch.printerName.trim() !== "") {
        return matchedBranch.printerName.trim();
      }
    }
  }

  return undefined;
}

export { generateInvoice } from "./invoice";
