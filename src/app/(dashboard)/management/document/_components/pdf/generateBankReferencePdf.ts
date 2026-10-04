import { jsPDF } from "jspdf";
import { CompanyInfo, BankReferenceData } from "../types";
import { PDF_COLORS, drawPdfHeader, drawPdfFooter, drawPdfWatermark } from "./pdfStyles";

export function generateBankReferencePDF(
  bankRefData: BankReferenceData,
  company: CompanyInfo | null,
  logoBase64: string | null
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const companyName = company?.name || "AARNA INDIAN FOOD";

  // Format date as DD/MM/YYYY
  const parts = (bankRefData.letterDate || "").split("-");
  const formattedDate =
    parts.length === 3
      ? `${parts[2]}/${parts[1]}/${parts[0]}`
      : new Date().toLocaleDateString("en-GB"); // DD/MM/YYYY

  // 1. Draw Centered Watermark
  drawPdfWatermark(doc, logoBase64);

  // 2. Draw Orange Header
  let currentY = drawPdfHeader(
    doc,
    "BANK REFERENCE LETTER",
    `Date: ${formattedDate}`,
    company,
    logoBase64
  );

  // 3. Reference No. & Date Block
  currentY += 7;
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(
    `Ref: AIF/HR/BANK/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
    15,
    currentY
  );

  // Date on the right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Date: ${formattedDate}`, 195, currentY, { align: "right" });

  // 4. Recipient Bank Details
  currentY += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("To:", 15, currentY);

  currentY += 5;
  doc.text("The Branch Manager", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(bankRefData.bankName || "[BANK NAME]", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.textDark);
  const branchLines = doc.splitTextToSize(
    bankRefData.bankBranchAddress || "[Branch Name / Address]",
    100
  );
  doc.text(branchLines, 15, currentY);
  currentY += branchLines.length * 4 + 2;

  // 5. Subject Line Box
  currentY += 4;
  doc.setFillColor(...PDF_COLORS.lightOrangeBg);
  doc.rect(15, currentY - 1, 180, 7.5, "F");
  doc.setDrawColor(...PDF_COLORS.accentAmber);
  doc.setLineWidth(0.35);
  doc.rect(15, currentY - 1, 180, 7.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(
    "SUBJECT: LETTER OF INTRODUCTION FOR BANK ACCOUNT OPENING",
    18,
    currentY + 4.2
  );

  // 6. Salutation
  currentY += 13;
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Dear Sir/Madam,", 15, currentY);

  // 7. Paragraph 1: Certification of Employment
  currentY += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  const empTitle = `${bankRefData.employeeSalutation} ${bankRefData.employeeName}`;
  const empIdText = bankRefData.employeeId ? ` (Staff ID: ${bankRefData.employeeId})` : "";
  const deptText = bankRefData.department ? ` in the ${bankRefData.department} department` : "";

  const p1Text = `This is to certify that ${empTitle}${empIdText} is employed with ${companyName} as a ${bankRefData.designation}${deptText}.`;
  const p1Lines = doc.splitTextToSize(p1Text, 180);
  doc.text(p1Lines, 15, currentY);

  // 8. Paragraph 2: Request for Bank Account Opening & Purpose
  currentY += p1Lines.length * 4.8 + 3.5;
  const p2Text =
    "We kindly request you to assist him/her in opening a bank account with your bank. This account will be used for receiving his/her salary and other employment-related payments.";
  const p2Lines = doc.splitTextToSize(p2Text, 180);
  doc.text(p2Lines, 15, currentY);

  // 9. Paragraph 3: Confirmation of Active Employment
  currentY += p2Lines.length * 4.8 + 3.5;
  const p3Text =
    "We confirm that the above-mentioned employee is currently employed with our company.";
  const p3Lines = doc.splitTextToSize(p3Text, 180);
  doc.text(p3Lines, 15, currentY);

  // 10. Paragraph 4: Verification Offer
  currentY += p3Lines.length * 4.8 + 3.5;
  const p4Text =
    "Should you require any further information or verification, please feel free to contact us.";
  const p4Lines = doc.splitTextToSize(p4Text, 180);
  doc.text(p4Lines, 15, currentY);

  // 11. Sign-off & Signatory Block
  currentY += p4Lines.length * 4.8 + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Yours faithfully,", 15, currentY);

  // Signature line
  currentY += 18;
  doc.setDrawColor(...PDF_COLORS.borderLight);
  doc.setLineWidth(0.4);
  doc.line(15, currentY, 80, currentY);

  currentY += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text(bankRefData.signatoryName || "Authorized Signatory", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text(bankRefData.signatoryDesignation || "Director / Operations Head", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(companyName, 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PDF_COLORS.textMuted);
  doc.text(
    `Contact: ${bankRefData.signatoryPhone || company?.phone || "+592 675-0093 / +592 759-3957"}`,
    15,
    currentY
  );

  currentY += 4;
  doc.text(
    `Email: ${bankRefData.signatoryEmail || company?.email || "info@aarnaindianfood.com"}`,
    15,
    currentY
  );

  // 12. Company Stamp / Seal Box (Right aligned)
  const sealBoxX = 145;
  const sealBoxY = currentY - 32;
  const sealBoxW = 45;
  const sealBoxH = 34;

  doc.setDrawColor(...PDF_COLORS.accentAmber);
  doc.setLineWidth(0.5);
  // Set dashed line style for official stamp box
  doc.setLineDashPattern([2, 2], 0);
  doc.setFillColor(...PDF_COLORS.lightOrangeBg);
  doc.rect(sealBoxX, sealBoxY, sealBoxW, sealBoxH, "FD");
  doc.setLineDashPattern([], 0); // reset dash pattern

  // Circle inside stamp box
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.3);
  doc.circle(sealBoxX + sealBoxW / 2, sealBoxY + 14, 10, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(217, 119, 6);
  doc.text("SEAL", sealBoxX + sealBoxW / 2, sealBoxY + 15, { align: "center" });

  doc.setFontSize(7);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("Company Stamp / Seal", sealBoxX + sealBoxW / 2, sealBoxY + 28, { align: "center" });

  // 13. Draw Orange Branded Footer
  drawPdfFooter(doc, company);

  // 14. Save PDF
  const filename = `Bank_Reference_Letter_${(bankRefData.employeeName || "Employee").replace(/\s+/g, "_")}.pdf`;
  doc.save(filename);
}
