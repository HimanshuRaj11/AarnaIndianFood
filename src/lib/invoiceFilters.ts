export type DatePreset = "ALL" | "TODAY" | "YESTERDAY" | "LAST_WEEK" | "THIS_MONTH" | "LAST_MONTH" | "CUSTOM";

export interface DateFilterRange {
  startDate: string; // YYYY-MM-DD in local time
  endDate: string;   // YYYY-MM-DD in local time
}

/**
 * Returns the start and end dates (YYYY-MM-DD) for a given date preset
 */
export function getPresetDateRange(preset: DatePreset): DateFilterRange {
  const now = new Date();
  
  const formatDate = (d: Date): string => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  if (preset === "TODAY") {
    const todayStr = formatDate(now);
    return { startDate: todayStr, endDate: todayStr };
  }

  if (preset === "YESTERDAY") {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatDate(yesterday);
    return { startDate: yesterdayStr, endDate: yesterdayStr };
  }

  if (preset === "LAST_WEEK") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return { startDate: formatDate(start), endDate: formatDate(now) };
  }

  if (preset === "THIS_MONTH") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: formatDate(start), endDate: formatDate(now) };
  }

  if (preset === "LAST_MONTH") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0); // Last day of previous month
    return { startDate: formatDate(start), endDate: formatDate(end) };
  }

  return { startDate: "", endDate: "" };
}

/**
 * Checks whether an invoice timestamp falls between startDate and endDate
 */
export function isInvoiceDateInRange(createdAt: string, startDate?: string, endDate?: string): boolean {
  if (!startDate && !endDate) return true;
  const invDate = new Date(createdAt);
  
  if (startDate) {
    const [sYear, sMonth, sDay] = startDate.split("-").map(Number);
    const startObj = new Date(sYear, sMonth - 1, sDay, 0, 0, 0, 0);
    if (invDate < startObj) return false;
  }
  
  if (endDate) {
    const [eYear, eMonth, eDay] = endDate.split("-").map(Number);
    const endObj = new Date(eYear, eMonth - 1, eDay, 23, 59, 59, 999);
    if (invDate > endObj) return false;
  }
  
  return true;
}

/**
 * Checks whether an invoice's payment mode matches the active filter
 */
export function isPaymentModeMatch(invoicePaymentMode: string | undefined, filterMode: string): boolean {
  if (!filterMode || filterMode === "ALL") return true;
  const invMode = (invoicePaymentMode || "").toUpperCase().trim();
  const filter = filterMode.toUpperCase().trim();
  
  if (filter === "BANK_TRANSFER" || filter === "NET_BANKING" || filter === "BANK TRANSFER") {
    return invMode === "NET_BANKING" || invMode === "BANK TRANSFER" || invMode === "BANK_TRANSFER";
  }
  
  return invMode === filter;
}

export const PAYMENT_MODES = [
  { id: "ALL", label: "All Payment Modes" },
  { id: "CASH", label: "Cash" },
  { id: "CARD", label: "Card" },
  { id: "UPI", label: "UPI" },
  { id: "NET_BANKING", label: "Bank Transfer / Net Banking" },
  { id: "CHEQUE", label: "Cheque" },
] as const;

export const DATE_PRESETS: { id: DatePreset; label: string }[] = [
  { id: "ALL", label: "All Time" },
  { id: "TODAY", label: "Today" },
  { id: "YESTERDAY", label: "Yesterday" },
  { id: "LAST_WEEK", label: "Last Week" },
  { id: "THIS_MONTH", label: "This Month" },
  { id: "LAST_MONTH", label: "Last Month" },
  { id: "CUSTOM", label: "Custom Range" },
];
