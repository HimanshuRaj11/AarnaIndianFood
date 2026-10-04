import * as XLSX from "xlsx";
import { Invoice } from "@/app/(dashboard)/management/invoices/types";
import { formatNumericInvoiceId } from "@/lib/formatInvoice";

export interface ExportExcelOptions {
  invoices: Invoice[];
  currencySymbol?: string;
  filenamePrefix?: string;
  branchName?: string;
  startDate?: string;
  endDate?: string;
  includeTrackId?: boolean; // Kept optional for backward compatibility
}

/**
 * Exports invoice list to an Excel spreadsheet (.xlsx).
 * All ordered products/items are neatly formatted in a single cell per invoice.
 * Excludes KOT details and Track IDs per requirements.
 */
export function exportInvoicesToExcel({
  invoices,
  currencySymbol = "$",
  filenamePrefix = "Invoices",
  branchName,
  startDate,
  endDate,
}: ExportExcelOptions) {
  if (!invoices || invoices.length === 0) {
    alert("No invoices available to export matching the current criteria.");
    return false;
  }

  // Format products inside a single cell:
  // "Butter Chicken (x1) - $14.99\nGarlic Naan (x2) - $7.98"
  const rows = invoices.map((inv) => {
    const invDate = new Date(inv.createdAt);
    const dateStr = invDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const timeStr = invDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    let productsCell = "";
    if (inv.items && inv.items.length > 0) {
      productsCell = inv.items
        .map((it) => {
          const qty = it.quantity || 1;
          const price = it.price ? `${currencySymbol}${it.price.toFixed(2)}` : "";
          const total = it.total ? `${currencySymbol}${it.total.toFixed(2)}` : price;
          return `${it.name} (x${qty}) - ${total}`;
        })
        .join("\n");
    } else {
      productsCell = `${inv.itemsCount || 0} unit(s)`;
    }

    const rowData: Record<string, any> = {
      "Invoice ID": formatNumericInvoiceId(inv.invoiceId),
      "Date": dateStr,
      "Time": timeStr,
      "Branch": inv.branch?.name || branchName || "Global",
      "Customer Name": inv.clientName || "Walk-in Guest",
      "Customer Phone": inv.clientPhone || "N/A",
      "Cashier": inv.cashier || "N/A",
      "Products & Items": productsCell, // Products kept in one cell
      "Total Units": inv.itemsCount || 0,
      "Payment Mode": inv.paymentMode || "CASH",
      "Subtotal": inv.subtotal ? Number(inv.subtotal.toFixed(2)) : 0,
      "Discount": inv.discount ? Number(inv.discount.toFixed(2)) : 0,
      "Tax": inv.taxAmount ? Number(inv.taxAmount.toFixed(2)) : 0,
      "Total Amount": inv.total ? Number(inv.total.toFixed(2)) : 0,
      "Status": inv.invoiceStatus || "Done",
      "Table No":
        inv.tableNo ||
        (inv.notes?.startsWith("Table:") ? inv.notes.replace("Table:", "").trim() : "N/A"),
      "Notes": inv.notes || "",
    };

    return rowData;
  });

  // Create worksheet from data rows
  const ws = XLSX.utils.json_to_sheet(rows);

  // Set optimized column widths (Track ID and KOT Tickets excluded)
  ws["!cols"] = [
    { wch: 14 }, // Invoice ID
    { wch: 14 }, // Date
    { wch: 12 }, // Time
    { wch: 22 }, // Branch
    { wch: 20 }, // Customer Name
    { wch: 16 }, // Customer Phone
    { wch: 18 }, // Cashier
    { wch: 45 }, // Products & Items (in one cell)
    { wch: 12 }, // Total Units
    { wch: 16 }, // Payment Mode
    { wch: 12 }, // Subtotal
    { wch: 12 }, // Discount
    { wch: 12 }, // Tax
    { wch: 14 }, // Total Amount
    { wch: 12 }, // Status
    { wch: 12 }, // Table No
    { wch: 25 }, // Notes
  ];

  // Create workbook and append sheet
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Invoices");

  // Determine descriptive file name
  let datePart = "";
  if (startDate && endDate) {
    datePart = `_${startDate}_to_${endDate}`;
  } else if (startDate) {
    datePart = `_from_${startDate}`;
  } else if (endDate) {
    datePart = `_until_${endDate}`;
  } else {
    datePart = `_${new Date().toISOString().split("T")[0]}`;
  }

  const safeBranch = (branchName || "AllBranches").replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${filenamePrefix}_${safeBranch}${datePart}.xlsx`;

  // Write and trigger download in browser
  const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return true;
}
