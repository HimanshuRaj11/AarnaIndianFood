import moment from "moment";
import {
  createEncoder,
  DEFAULT_PRINT_OPTIONS,
  resolveColumnCount,
  type PrintControlOptions,
} from "@/lib/escpos";

export interface PrintableLineItem {
  name?: string;
  quantity?: number;
  rate?: number;
  price?: number;
  amount?: number;
  total?: number;
  specification?: string;
  Specification?: string;
  notes?: string | null;
  kot_completed?: boolean;
}

export interface PrintableTaxItem {
  taxName?: string;
  percentage?: number;
  amount?: number;
}

export interface PrintableDocumentInput {
  id?: string;
  invoiceId?: string;
  invoiceNo?: string;
  kotNo?: string;
  BillType?: string;
  billType?: string;
  isUpdate?: boolean;
  createdAt?: string | Date;
  issueDate?: string | Date;
  currency?: string;
  items?: PrintableLineItem[];
  products?: PrintableLineItem[];
  branchName?: string;
  branchAddress?: string;
  branch?: {
    name?: string;
    street?: string;
    city?: string;
    phone?: string;
  } | null;
  companyName?: string;
  companyAddress?: string;
  VATNumber?: string;
  vatId?: string;
  tableNo?: string | null;
  cashier?: string;
  billedBy?: { name?: string | null } | null;
  notes?: string | null;
  kotNotes?: string | null;
  clientName?: string | null;
  clientPhone?: string | null;
  subtotal?: number;
  subTotal?: number;
  appliedTaxes?: PrintableTaxItem[];
  taxAmount?: number;
  isExempted?: boolean;
  discountType?: string;
  discount?: number;
  discountValue?: number;
  ProductDiscountValue?: number;
  total?: number;
  grandTotal?: number;
  paymentMode?: string;
}

export interface PrintableCompanyInput {
  name?: string;
  currencySymbol?: string;
  VATNumber?: string | null;
  vatId?: string | null;
  street?: string | null;
  city?: string | null;
}

export function generateInvoice(
  invoice: PrintableDocumentInput,
  companyFromRedux?: PrintableCompanyInput | null,
  printOptions?: Partial<PrintControlOptions>
): Uint8Array {
  const options: PrintControlOptions = {
    ...DEFAULT_PRINT_OPTIONS,
    ...printOptions,
  };

  const encoder = createEncoder(options);
  encoder.initialize().codepage("cp437"); // Standard thermal codepage

  // Preserve the exact existing 40-char layout on 80mm printers, and adapt to 32-char on 58mm
  const resolvedCols = resolveColumnCount(options);
  const LINE_WIDTH = resolvedCols <= 35 ? resolvedCols : 40;

  // Helper function to manually center text for LINE_WIDTH
  const centerText = (text: string) => {
    const cleanText = (text || "").trim().toUpperCase();
    if (cleanText.length >= LINE_WIDTH) return cleanText.substring(0, LINE_WIDTH);
    const spaces = Math.floor((LINE_WIDTH - cleanText.length) / 2);
    return " ".repeat(spaces) + cleanText;
  };

  const wrapCenteredLines = (text: string): string[] => {
    const words = (text || "").trim().toUpperCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= LINE_WIDTH) {
        current += ` ${word}`;
      } else {
        lines.push(centerText(current));
        current = word;
      }
    }
    if (current) {
      lines.push(centerText(current));
    }
    return lines;
  };

  const trailingFeedLines = options.cutMode === "none" ? 9 : 6;

  // Helper to safely format left-aligned text with a 1-space margin to prevent physical margin clipping
  const leftText = (text: string) => {
    return " " + (text || "").toUpperCase();
  };

  // Helper to build a perfect two-column row (Left text, Right text) fitting exactly LINE_WIDTH chars
  const formatRow = (left: string, right: string) => {
    const leftStr = " " + (left || "").toUpperCase(); // 1 space left margin
    const rightStr = (right || "").toUpperCase() + " "; // 1 space right margin
    const spaceLeft = LINE_WIDTH - leftStr.length - rightStr.length;

    if (spaceLeft > 0) {
      return leftStr + " ".repeat(spaceLeft) + rightStr;
    }
    return leftStr + "\n" + " ".repeat(Math.max(0, LINE_WIDTH - rightStr.length)) + rightStr;
  };

  const isKOT =
    invoice?.BillType === "KOT" ||
    invoice?.billType === "KOT" ||
    (!invoice?.invoiceId && !invoice?.invoiceNo && !!invoice?.kotNo);

  const rawDate = invoice?.createdAt || invoice?.issueDate || new Date();
  const formattedDate = moment(rawDate).format("DD/MM/YYYY hh:mm A");
  const currency = invoice?.currency || companyFromRedux?.currencySymbol || "$";

  // Normalize products / items collection
  const items = invoice?.items || invoice?.products || [];

  // =========================================================================
  // 1. KITCHEN ORDER TICKET (KOT) FORMAT
  // =========================================================================
  if (isKOT) {
    encoder.align("left");

    // Header Title
    const kotTitle = invoice?.isUpdate
      ? "*** UPDATED KITCHEN TICKET ***"
      : "KITCHEN ORDER TICKET (KOT)";
    encoder.bold(true).line(centerText(kotTitle)).bold(false);

    // Branch Name
    const branchName =
      invoice?.branchName ||
      invoice?.branch?.name ||
      companyFromRedux?.name ||
      "AARNA INDIAN FOODS";
    encoder.bold(true).line(centerText(branchName)).bold(false);
    encoder.line("-".repeat(LINE_WIDTH));

    // KOT Meta Details
    const kotNumber = invoice?.kotNo || invoice?.invoiceId || invoice?.id || "N/A";
    const tableNumber = invoice?.tableNo || "DIRECT CHECKOUT";
    encoder.bold(true).line(formatRow(`KOT: #${kotNumber}`, `TABLE: ${tableNumber}`));

    const serverName = invoice?.cashier || invoice?.billedBy?.name || "STAFF";
    encoder.bold(false).line(formatRow(`SERVER: ${serverName}`, `TIME: ${moment(rawDate).format("hh:mm A")}`));
    encoder.line(formatRow(`DATE: ${moment(rawDate).format("DD/MM/YYYY")}`, ""));
    encoder.line("-".repeat(LINE_WIDTH));

    // Items List
    items.forEach((item) => {
      // Skip completed items if marked
      if (item.kot_completed) {
        return;
      }

      let nameLine = item.name || "";
      const spec = item.specification || item.Specification || item.notes;
      if (spec && !nameLine.toLowerCase().includes(spec.toLowerCase())) {
        nameLine += ` (${spec})`;
      }

      encoder.bold(true).line(leftText(nameLine)).bold(false);
      encoder.line(formatRow("", `QTY: ${item.quantity}`));

      // If additional notes exist
      if (item.notes && item.notes !== spec) {
        encoder.line(leftText(`  -> ${item.notes}`));
      }
    });

    encoder.line("-".repeat(LINE_WIDTH));

    // Special Kitchen Instructions / Notes
    const specialNotes = invoice?.notes || invoice?.kotNotes;
    if (specialNotes && typeof specialNotes === "string" && !specialNotes.startsWith("Table:")) {
      encoder.bold(true).line(leftText("SPECIAL INSTRUCTIONS:"));
      encoder.bold(false).line(leftText(specialNotes));
      encoder.line("-".repeat(LINE_WIDTH));
    }

    // End of KOT footer
    encoder.bold(true).line(centerText(`*** END OF KOT #${kotNumber} ***`)).bold(false);

    // Feed past tear bar / cutter blade and cut execution
    encoder.newline(trailingFeedLines);
    if (options.cutMode !== "none") {
      encoder.cut(options.cutMode);
    }

    return encoder.encode() as Uint8Array;
  }

  // =========================================================================
  // 2. TAX INVOICE FORMAT
  // =========================================================================
  encoder.align("left");

  // Company / Restaurant Header
  const companyTitle =
    invoice?.companyName ||
    companyFromRedux?.name ||
    "AARNA INDIAN FOODS";
  encoder.bold(true).line(centerText(companyTitle));

  // VAT Registration Number
  const vatNumber =
    companyFromRedux?.VATNumber ||
    companyFromRedux?.vatId ||
    invoice?.VATNumber ||
    invoice?.vatId;
  if (vatNumber) {
    encoder.line(centerText(`VAT REG NO: ${vatNumber}`));
  }

  // Branch Address
  const branchAddress =
    invoice?.branchAddress ||
    (invoice?.branch ? `${invoice.branch.street}, ${invoice.branch.city}` : "") ||
    (companyFromRedux?.street ? `${companyFromRedux.street}, ${companyFromRedux.city}` : "") ||
    invoice?.companyAddress;
  if (branchAddress) {
    encoder.bold(false).line(centerText(branchAddress));
  }

  // Guyana Restaurant Telephone lines
  encoder.line(centerText("TEL: GEORGETOWN:- +592 6750093"));
  encoder.line(centerText("TEL: BERBICE:- +592 7593957"));
  encoder.line("");

  // Tax Invoice Metadata
  const rawInvoiceId = String(invoice?.invoiceId || invoice?.invoiceNo || invoice?.id || "");
  const matchDigits = rawInvoiceId.match(/(\d+)$/);
  const invoiceNumber = matchDigits ? matchDigits[1] : (rawInvoiceId.replace(/\D/g, "") || rawInvoiceId || "1001");
  encoder.bold(true).line(centerText(`TAX INVOICE: ${invoiceNumber}`));
  encoder.bold(false).line(centerText(`DATE: ${formattedDate}`));

  if (invoice?.cashier) {
    encoder.line(centerText(`CASHIER: ${invoice.cashier}`));
  }
  if (invoice?.tableNo) {
    encoder.line(centerText(`TABLE NO: ${invoice.tableNo}`));
  }
  encoder.line("");

  // Customer Profile
  encoder.line("-".repeat(LINE_WIDTH));
  encoder.bold(true).line(leftText(`CUSTOMER: ${invoice?.clientName || "WALK-IN CUSTOMER"}`));
  encoder.bold(false).line(leftText(`PHONE: ${invoice?.clientPhone || "N/A"}`));
  encoder.line("-".repeat(LINE_WIDTH));

  // Items Table
  items.forEach((item) => {
    let nameLine = item.name || "";
    const spec = item.Specification || item.specification || item.notes;
    if (spec && !nameLine.toLowerCase().includes(spec.toLowerCase())) {
      nameLine += ` (${spec})`;
    }

    // Print item name
    encoder.bold(true).line(leftText(nameLine)).bold(false);

    // Compute prices
    const rate = Number(item.rate ?? item.price ?? 0);
    const qty = Number(item.quantity || 1);
    const amount = Number(item.amount ?? item.total ?? rate * qty);

    const qtyXRate = `${qty} x ${currency}${rate.toFixed(2)}`;
    const totalAmount = `${currency}${amount.toFixed(2)}`;

    encoder.line(formatRow(qtyXRate, totalAmount));
  });

  encoder.line("-".repeat(LINE_WIDTH));

  // Financial Calculations & Totals
  const subtotal = Number(
    invoice?.subtotal ??
    invoice?.subTotal ??
    items.reduce((sum: number, it) => sum + Number(it.price ?? it.rate ?? 0) * Number(it.quantity || 1), 0)
  );

  encoder.line(formatRow("SUBTOTAL:", `${currency}${subtotal.toFixed(2)}`));

  // Applied Taxes or 14% VAT
  if (Array.isArray(invoice?.appliedTaxes) && invoice.appliedTaxes.length > 0) {
    invoice.appliedTaxes.forEach((tax) => {
      encoder.line(
        formatRow(
          `${tax.taxName || "TAX"} (${tax.percentage || 14}%):`,
          `${currency}${Number(tax.amount || 0).toFixed(2)}`
        )
      );
    });
  } else if (invoice?.taxAmount !== undefined && Number(invoice.taxAmount) > 0) {
    encoder.line(formatRow("VAT (14%):", `${currency}${Number(invoice.taxAmount).toFixed(2)}`));
  }

  // Exempted VAT
  if (invoice?.isExempted || invoice?.discountType === "EXEMPTED") {
    encoder.line(formatRow("VAT (0%):", "EXEMPTED"));
  }

  // Discounts
  const discountVal = Number(invoice?.discount ?? invoice?.discountValue ?? 0);
  if (discountVal > 0) {
    encoder.line(formatRow("DISCOUNT:", `-${currency}${discountVal.toFixed(2)}`));
  }

  if (Number(invoice?.ProductDiscountValue) > 0) {
    encoder.line(formatRow("DISCOUNT (FREE):", `${currency}${Number(invoice.ProductDiscountValue).toFixed(2)}`));
  }

  // Grand Total
  const grandTotal = Number(
    invoice?.total ??
    invoice?.grandTotal ??
    subtotal - discountVal + Number(invoice?.taxAmount || 0)
  );
  encoder.bold(true).line(formatRow("TOTAL:", `${currency}${grandTotal.toFixed(2)}`)).bold(false);
  encoder.line("-".repeat(LINE_WIDTH));

  // Payment Mode
  encoder.bold(true).line(leftText(`PAYMENT: ${invoice?.paymentMode || "CASH"}`)).bold(false);
  encoder.line("");

  // Receipt Footer
  for (const line of wrapCenteredLines("SAVE OUR NUMBER FOR OFFERS & MENU UPDATES")) {
    encoder.line(line);
  }
  for (const line of wrapCenteredLines("THANK YOU, FOR YOUR BUSINESS!")) {
    encoder.bold(true).line(line).bold(false);
  }

  // Feed past tear bar / cutter blade, optional cash drawer pulse, and cut execution
  encoder.newline(trailingFeedLines);

  if (options.openDrawer) {
    encoder.pulse(0, 100, 100);
  }

  if (options.cutMode !== "none") {
    encoder.cut(options.cutMode);
  }

  return encoder.encode() as Uint8Array;
}
