import ReceiptPrinterEncoder, {
  type Language,
  type TableColumn,
  type TableRow,
} from "@point-of-sale/receipt-printer-encoder";

export type PaperWidth = "80mm" | "58mm";
export type CutMode = "partial" | "full" | "none";
export type PrinterLanguage = Language;

export interface BillItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

export interface BillData {
  shopName: string;
  tagline: string;
  address: string;
  phone: string;
  vatNumber: string;
  billNo: string;
  dateTime: string;
  cashier: string;
  paymentMethod: string;
  taxRate: number;
  discount: number;
  qrPayload: string;
  footerNote: string;
  items: BillItem[];
}

export interface PrintControlOptions {
  paperWidth: PaperWidth;
  columns?: number;
  language: PrinterLanguage;
  cutMode: CutMode;
  openDrawer: boolean;
  includeQr: boolean;
  codepageMapping?: "epson" | "xprinter" | "bixolon" | "citizen" | "star";
}

export const DEFAULT_PRINT_OPTIONS: PrintControlOptions = {
  paperWidth: "80mm",
  columns: 48,
  language: "esc-pos",
  cutMode: "partial",
  openDrawer: false,
  includeQr: true,
  codepageMapping: "epson",
};

export function calculateBillTotals(bill: BillData) {
  const subtotal = bill.items.reduce(
    (sum, item) => sum + item.qty * item.price,
    0
  );
  const taxAmount = (subtotal * bill.taxRate) / 100;
  const grandTotal = Math.max(0, subtotal + taxAmount - bill.discount);
  const totalQty = bill.items.reduce((sum, item) => sum + item.qty, 0);

  return {
    subtotal,
    taxAmount,
    grandTotal,
    totalQty,
  };
}

export function resolveColumnCount(
  options: Pick<PrintControlOptions, "paperWidth" | "columns">
): number {
  if (options.columns && options.columns >= 24 && options.columns <= 64) {
    return options.columns;
  }
  return options.paperWidth === "58mm" ? 32 : 48;
}

export function normalizeEncoderColumns(
  cols: number
): 32 | 35 | 42 | 44 | 48 {
  if (cols <= 33) return 32;
  if (cols <= 38) return 35;
  if (cols <= 42) return 42;
  if (cols <= 45) return 44;
  return 48;
}

export function createEncoder(
  options: Pick<
    PrintControlOptions,
    "paperWidth" | "columns" | "language" | "codepageMapping"
  >
) {
  const columns = normalizeEncoderColumns(resolveColumnCount(options));
  const defaultCodepage =
    options.language === "esc-pos" ? "epson" : "star";
  return new ReceiptPrinterEncoder({
    language: options.language,
    columns,
    codepageMapping: options.codepageMapping ?? defaultCodepage,
  });
}

/**
 * Encodes a formatted thermal receipt with ESC/POS or StarPRNT commands,
 * including table columns, QR code, cash drawer pulse, and paper cut.
 */
export function buildEscPosReceipt(
  bill: BillData,
  options: PrintControlOptions
): Uint8Array {
  const encoder = createEncoder(options);
  const cols = resolveColumnCount(options);
  const { subtotal, taxAmount, grandTotal, totalQty } =
    calculateBillTotals(bill);

  const qtyW = cols <= 34 ? 4 : 5;
  const rateW = cols <= 34 ? 7 : 9;
  const amtW = cols <= 34 ? 8 : 10;
  const nameW = Math.max(8, cols - qtyW - rateW - amtW);

  const itemCols: TableColumn[] = [
    { width: nameW, align: "left" },
    { width: qtyW, align: "right" },
    { width: rateW, align: "right" },
    { width: amtW, align: "right" },
  ];

  const itemRows: TableRow[] = [
    ["Item", "Qty", "Rate", "Amt"],
    { rule: true },
    ...bill.items.map((item) => [
      item.name,
      String(item.qty),
      item.price.toFixed(2),
      (item.qty * item.price).toFixed(2),
    ]),
  ];

  const halfLeft = Math.floor(cols / 2);
  const halfRight = cols - halfLeft;

  encoder
    .initialize()
    .align("center")
    .bold(true)
    .height(2)
    .line(bill.shopName)
    .height(1)
    .bold(false);

  if (bill.tagline) encoder.line(bill.tagline);
  if (bill.address) encoder.line(bill.address);
  if (bill.phone) encoder.line(`Tel: ${bill.phone}`);
  if (bill.vatNumber) encoder.line(bill.vatNumber);

  encoder
    .align("left")
    .rule({ style: "single" })
    .table(
      [
        { width: halfLeft, align: "left" },
        { width: halfRight, align: "right" },
      ],
      [[`Bill: ${bill.billNo}`, `Cashier: ${bill.cashier}`]]
    )
    .line(`Date: ${bill.dateTime}`)
    .rule({ style: "single" })
    .table(itemCols, itemRows, { border: "none", rules: "none" })
    .rule({ style: "single" })
    .table(
      [
        { width: Math.ceil(cols * 0.6), align: "left" },
        { width: Math.floor(cols * 0.4), align: "right" },
      ],
      [
        [
          `Items: ${bill.items.length} (Qty: ${totalQty})`,
          `Sub: ${subtotal.toFixed(2)}`,
        ],
        [`Tax (${bill.taxRate}%)`, taxAmount.toFixed(2)],
        ...(bill.discount > 0
          ? [[`Discount`, `-${bill.discount.toFixed(2)}`]]
          : []),
      ]
    )
    .rule({ style: "double" })
    .bold(true)
    .height(2)
    .table(
      [
        { width: halfLeft, align: "left" },
        { width: halfRight, align: "right" },
      ],
      [["TOTAL", `$${grandTotal.toFixed(2)}`]]
    )
    .height(1)
    .bold(false)
    .table(
      [
        { width: halfLeft, align: "left" },
        { width: halfRight, align: "right" },
      ],
      [["Paid Via", bill.paymentMethod]]
    )
    .rule({ style: "single" })
    .align("center");

  if (options.includeQr && bill.qrPayload.trim()) {
    encoder
      .newline()
      .qrcode(bill.qrPayload.trim(), {
        model: 2,
        size: options.paperWidth === "58mm" ? 5 : 6,
        errorlevel: "m",
      })
      .newline();
  }

  if (bill.footerNote) {
    encoder.line(bill.footerNote);
  }

  const trailingFeedLines = options.cutMode === "none" ? 9 : 6;
  encoder.bold(true).line("*** THANK YOU ***").bold(false).newline(trailingFeedLines);

  if (options.openDrawer) {
    encoder.pulse(0, 100, 100);
  }

  if (options.cutMode !== "none") {
    encoder.cut(options.cutMode);
  }

  return encoder.encode() as Uint8Array;
}

/**
 * Generates raw bytes to feed paper and trigger the hardware cutter.
 */
export function buildCutTestBytes(
  language: PrinterLanguage,
  cutMode: Exclude<CutMode, "none">
): Uint8Array {
  return new ReceiptPrinterEncoder({ language })
    .initialize()
    .align("center")
    .line(`--- ${cutMode.toUpperCase()} CUT TEST ---`)
    .newline(6)
    .cut(cutMode)
    .encode() as Uint8Array;
}

/**
 * Generates raw bytes to kick the RJ11 cash drawer connected to the printer.
 */
export function buildDrawerTestBytes(language: PrinterLanguage): Uint8Array {
  return new ReceiptPrinterEncoder({ language })
    .initialize()
    .pulse(0, 100, 100)
    .encode() as Uint8Array;
}

/**
 * Generates a short alignment/configuration test slip for verifying a station printer.
 */
export function buildTestSlipBytes(
  options: PrintControlOptions,
  stationName: string
): Uint8Array {
  const encoder = createEncoder(options);
  const cols = resolveColumnCount(options);

  encoder
    .initialize()
    .align("center")
    .bold(true)
    .line("PRINTER CONNECTION TEST")
    .bold(false)
    .rule({ style: "single" })
    .align("left")
    .line(`Station : ${stationName}`)
    .line(`Mode    : ${options.language}`)
    .line(`Columns : ${cols} chars (${options.paperWidth})`)
    .line(`Cutter  : ${options.cutMode}`)
    .rule({ style: "single" })
    .align("center")
    .line("1234567890".repeat(Math.floor(cols / 10)))
    .newline(options.cutMode === "none" ? 9 : 6);

  if (options.cutMode !== "none") {
    encoder.cut(options.cutMode);
  }

  return encoder.encode() as Uint8Array;
}

/**
 * Formats ESC/POS bytes into a readable preview of text lines.
 */
export function previewEscPosText(bytes: Uint8Array): string {
  const decoder = new TextDecoder("ascii", { fatal: false });
  return decoder
    .decode(bytes)
    .replace(/[\x00-\x09\x0B-\x1F\x7F]/g, "");
}
