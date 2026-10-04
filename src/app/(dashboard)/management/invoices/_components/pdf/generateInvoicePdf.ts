import { jsPDF } from "jspdf";
import { Invoice, CompanyInfo } from "../../types";
import { PDF_COLORS, drawPdfWatermark, drawPdfFooter } from "@/app/(dashboard)/management/document/_components/pdf/pdfStyles";
import { numberToWords } from "@/app/(dashboard)/management/document/_components/utils/numberToWords";
import { formatNumericInvoiceId } from "@/lib/formatInvoice";

export function generateInvoicePDF(
  invoice: Invoice,
  company: CompanyInfo | null,
  logoBase64: string | null
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const currencySymbol = company?.currencySymbol || "$";
  const currencyCode = company?.currencyCode || "GYD";
  const numericInvoiceId = formatNumericInvoiceId(invoice.invoiceId);

  const dateObj = new Date(invoice.createdAt);
  const formattedDate = dateObj.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const formattedTime = dateObj.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // 1. Watermark in background
  drawPdfWatermark(doc, logoBase64);

  // 2. Top Header Bar
  // Primary Orange Top Bar
  doc.setFillColor(...PDF_COLORS.primaryOrange);
  doc.rect(0, 0, 210, 10, "F");

  // Secondary Amber Accent Stripe
  doc.setFillColor(...PDF_COLORS.accentAmber);
  doc.rect(0, 10, 210, 2, "F");

  // Logo on the right side
  if (logoBase64) {
    try {
      doc.addImage(logoBase64, "PNG", 170, 14, 25, 25);
    } catch (e) {
      console.warn("Could not render logo in PDF", e);
    }
  }

  // Restaurant details on left
  let currentY = 19;
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(company?.name || "AARNA INDIAN FOOD", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Authentic Indian Cuisine, Tandoor & Curries", 15, currentY);

  currentY += 4.5;
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.textMuted);
  doc.text(
    "Georgetown: Lot 51 Seaforth St, Campbellville  |  Berbice: Lot 121 Public Rd, East Canje",
    15,
    currentY
  );

  currentY += 4;
  const phoneStr = company?.phone || "+592 675-0093 / +592 759-3957";
  const emailStr = company?.email || "info@aarnaindianfood.com";
  doc.text(`Tel: ${phoneStr}   |   Email: ${emailStr}   |   Web: aarnaindianfood.com`, 15, currentY);

  if (company?.VATNumber) {
    currentY += 4;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.textDark);
    doc.text(`VAT Registration No: ${company.VATNumber}`, 15, currentY);
  }

  // 3. Document Title Badge
  currentY += 8;
  const badgeY = currentY;
  doc.setFillColor(...PDF_COLORS.lightOrangeBg);
  doc.rect(15, badgeY, 180, 8, "F");
  doc.setDrawColor(...PDF_COLORS.accentAmber);
  doc.setLineWidth(0.4);
  doc.rect(15, badgeY, 180, 8);

  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("TAX INVOICE & BILL", 19, badgeY + 5.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(16, 185, 129); // Emerald green for status
  const statusStr = (invoice.invoiceStatus || "PAID").toUpperCase();
  doc.text(`[ STATUS: ${statusStr} ]`, 140, badgeY + 5.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text(`${formattedDate} ${formattedTime}`, 190, badgeY + 5.5, { align: "right" });

  // 4. Metadata Details Box (2 Columns) - Strictly No Tracking Ref
  currentY = badgeY + 11;
  const metaBoxY = currentY;
  const metaBoxHeight = 25;

  doc.setFillColor(250, 250, 250);
  doc.rect(15, metaBoxY, 180, metaBoxHeight, "F");
  doc.setDrawColor(...PDF_COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.rect(15, metaBoxY, 180, metaBoxHeight);

  // Column 1 (Left: Invoice & Order info)
  let col1Y = metaBoxY + 5.5;
  doc.setFontSize(8.5);

  // Pure Numeric Invoice ID (e.g. 1523)
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Invoice Number:", 18, col1Y);
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(numericInvoiceId, 50, col1Y);

  col1Y += 6;
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Branch Outlet:", 18, col1Y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text(invoice.branch?.name || "Main Restaurant Branch", 50, col1Y);

  col1Y += 6;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Payment Mode:", 18, col1Y);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(invoice.paymentMode || "CASH", 50, col1Y);

  // Column 2 (Right: Customer & Service info)
  let col2Y = metaBoxY + 5.5;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Customer Name:", 105, col2Y);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.clientName || "Walk-in Customer", 138, col2Y);

  col2Y += 5;
  doc.setFont("helvetica", "bold");
  doc.text("Contact Phone:", 105, col2Y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PDF_COLORS.textMuted);
  doc.text(invoice.clientPhone || "N/A", 138, col2Y);

  col2Y += 5;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Table / Order:", 105, col2Y);
  doc.setFont("helvetica", "normal");
  const tableText = invoice.tableNo ? `Table #${invoice.tableNo}` : "Counter / Dine-In";
  doc.text(tableText, 138, col2Y);

  col2Y += 5;
  doc.setFont("helvetica", "bold");
  doc.text("Billed By / Cashier:", 105, col2Y);
  doc.setFont("helvetica", "normal");
  doc.text(invoice.cashier || "Staff", 138, col2Y);

  // 5. Line Items Table
  currentY = metaBoxY + metaBoxHeight + 6;

  // Table Header
  const thY = currentY;
  const thHeight = 7;
  doc.setFillColor(...PDF_COLORS.tableHeaderBg);
  doc.rect(15, thY, 180, thHeight, "F");
  doc.setDrawColor(...PDF_COLORS.accentAmber);
  doc.setLineWidth(0.3);
  doc.rect(15, thY, 180, thHeight);

  doc.setTextColor(...PDF_COLORS.textDark);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);

  // Columns: # (10mm), Description (85mm), Price (25mm), Qty (20mm), Total (40mm)
  doc.text("#", 18, thY + 4.8);
  doc.text("ITEM DESCRIPTION", 28, thY + 4.8);
  doc.text(`PRICE (${currencySymbol})`, 125, thY + 4.8, { align: "right" });
  doc.text("QTY", 145, thY + 4.8, { align: "center" });
  doc.text(`AMOUNT (${currencySymbol})`, 190, thY + 4.8, { align: "right" });

  // Table Rows
  currentY = thY + thHeight;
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

  const rowHeight = 7;
  items.forEach((item, index) => {
    // Alternating background
    if (index % 2 === 1) {
      doc.setFillColor(252, 252, 252);
      doc.rect(15, currentY, 180, rowHeight, "F");
    }

    // Row border bottom
    doc.setDrawColor(...PDF_COLORS.borderLight);
    doc.setLineWidth(0.2);
    doc.line(15, currentY + rowHeight, 195, currentY + rowHeight);

    // Text content
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text(String(index + 1), 18, currentY + 4.8);

    doc.setTextColor(...PDF_COLORS.textDark);
    doc.setFont("helvetica", "medium" in doc ? "medium" : "normal");
    // Truncate item name if too long
    const cleanName = item.name.length > 48 ? item.name.substring(0, 46) + "..." : item.name;
    doc.text(cleanName, 28, currentY + 4.8);

    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text(Number(item.price).toFixed(2), 125, currentY + 4.8, { align: "right" });

    doc.setTextColor(...PDF_COLORS.textDark);
    doc.text(String(item.quantity), 145, currentY + 4.8, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.text(Number(item.total).toFixed(2), 190, currentY + 4.8, { align: "right" });

    currentY += rowHeight;
  });

  // Outer border around items table
  doc.setDrawColor(...PDF_COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.rect(15, thY, 180, currentY - thY);

  // 6. Summary Totals Box
  currentY += 4;
  const totalsStartY = currentY;
  const totalsBoxX = 110;
  const totalsBoxWidth = 85;

  // Subtotal
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Subtotal:", totalsBoxX + 5, currentY + 4);
  doc.text(`${currencySymbol} ${Number(invoice.subtotal).toFixed(2)}`, 190, currentY + 4, {
    align: "right",
  });
  currentY += 6;

  // Discount (if any)
  if (invoice.discount > 0) {
    doc.setTextColor(220, 38, 38); // Red
    doc.text("Discount Applied:", totalsBoxX + 5, currentY + 4);
    doc.text(`-${currencySymbol} ${Number(invoice.discount).toFixed(2)}`, 190, currentY + 4, {
      align: "right",
    });
    currentY += 6;
  }

  // Tax Amount / VAT
  if (invoice.taxAmount > 0) {
    doc.setTextColor(...PDF_COLORS.textDark);
    doc.text("VAT / GST (14%):", totalsBoxX + 5, currentY + 4);
    doc.text(`${currencySymbol} ${Number(invoice.taxAmount).toFixed(2)}`, 190, currentY + 4, {
      align: "right",
    });
    currentY += 6;
  } else {
    doc.setTextColor(...PDF_COLORS.textMuted);
    doc.text("VAT (0%):", totalsBoxX + 5, currentY + 4);
    doc.text("EXEMPT", 190, currentY + 4, { align: "right" });
    currentY += 6;
  }

  // Grand Total Box
  currentY += 2;
  const grandTotalBoxY = currentY;
  doc.setFillColor(...PDF_COLORS.lightOrangeBg);
  doc.rect(totalsBoxX, grandTotalBoxY, totalsBoxWidth, 11, "F");
  doc.setDrawColor(...PDF_COLORS.primaryOrange);
  doc.setLineWidth(0.6);
  doc.rect(totalsBoxX, grandTotalBoxY, totalsBoxWidth, 11);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("GRAND TOTAL:", totalsBoxX + 5, grandTotalBoxY + 7);

  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(`${currencySymbol} ${Number(invoice.total).toFixed(2)}`, 190, grandTotalBoxY + 7, {
    align: "right",
  });

  // Left side of Totals area: Amount in words & Notes
  let leftInfoY = totalsStartY + 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Amount in Words:", 15, leftInfoY);

  leftInfoY += 4.5;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.textMuted);
  const wordsText = `${numberToWords(Math.round(invoice.total))} ${currencyCode} Only`;
  const splitWords = doc.splitTextToSize(wordsText, 85);
  doc.text(splitWords, 15, leftInfoY);

  if (invoice.notes) {
    leftInfoY += splitWords.length * 4 + 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.textDark);
    doc.text("Special Instructions / Notes:", 15, leftInfoY);
    leftInfoY += 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.textMuted);
    const splitNotes = doc.splitTextToSize(invoice.notes, 85);
    doc.text(splitNotes, 15, leftInfoY);
  }

  // 7. Signature & Verification lines
  currentY = Math.max(grandTotalBoxY + 16, leftInfoY + 12);
  currentY = Math.min(currentY, 260); // Ensure fits nicely above footer

  doc.setDrawColor(...PDF_COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.line(15, currentY + 12, 70, currentY + 12);
  doc.line(140, currentY + 12, 195, currentY + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_COLORS.textMuted);
  doc.text("Authorized Restaurant Signatory", 42.5, currentY + 16, { align: "center" });
  doc.text("Customer / Guest Signature", 167.5, currentY + 16, { align: "center" });

  // Thank You Greeting
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text("Thank you for dining with Aarna Indian Food!", 105, currentY + 12, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...PDF_COLORS.textMuted);
  doc.text("Authentic Taste • Royal Hospitality • Please visit again", 105, currentY + 16, {
    align: "center",
  });

  // 8. Footer Bar
  drawPdfFooter(doc, company);

  // 9. Save PDF file
  const filename = `Invoice_${numericInvoiceId || "Bill"}.pdf`;
  doc.save(filename);
}
