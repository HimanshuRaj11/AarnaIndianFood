import { jsPDF } from "jspdf";
import { CompanyInfo, ExperienceLetterData } from "../types";
import { PDF_COLORS, drawPdfHeader, drawPdfFooter, drawPdfWatermark } from "./pdfStyles";

export function generateExperiencePDF(
  expData: ExperienceLetterData,
  company: CompanyInfo | null,
  logoBase64: string | null
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const companyName = company?.name || "AARNA INDIAN FOOD";

  // Format date helper DD/MM/YYYY
  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      return `${day}/${month}/${d.getFullYear()}`;
    }
    return dateStr;
  };

  const formattedDate = formatDisplayDate(expData.letterDate) || new Date().toLocaleDateString("en-GB");
  const formattedStartDate = formatDisplayDate(expData.startDate);
  const formattedEndDate = formatDisplayDate(expData.endDate);

  // 1. Draw Centered Watermark
  drawPdfWatermark(doc, logoBase64);

  // 2. Draw Orange Header
  let currentY = drawPdfHeader(
    doc,
    "EXPERIENCE CERTIFICATE",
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
    `Ref: AIF/HR/EXP/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
    15,
    currentY
  );

  // Date on the right
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Date: ${formattedDate}`, 195, currentY, { align: "right" });

  // 4. "TO WHOM IT MAY CONCERN" Recipient Header
  currentY += 8;
  doc.setFillColor(244, 244, 245); // light zinc
  doc.rect(15, currentY - 1, 65, 7, "F");
  doc.setDrawColor(...PDF_COLORS.borderLight);
  doc.setLineWidth(0.3);
  doc.rect(15, currentY - 1, 65, 7);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text("TO WHOM IT MAY CONCERN", 18, currentY + 3.8);

  // 5. Subject Line Box
  currentY += 11;
  doc.setFillColor(...PDF_COLORS.lightOrangeBg);
  doc.rect(15, currentY - 1, 180, 7.5, "F");
  doc.setDrawColor(...PDF_COLORS.accentAmber);
  doc.setLineWidth(0.35);
  doc.rect(15, currentY - 1, 180, 7.5);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(
    `SUBJECT: WORK EXPERIENCE & RELIEVING CERTIFICATE - ${expData.employeeName.toUpperCase()}`,
    18,
    currentY + 4.2
  );

  // 6. Certification Paragraph 1
  currentY += 13;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.textDark);

  const empTitle = `${expData.employeeSalutation} ${expData.employeeName}`;
  const empIdText = expData.employeeId ? ` (Staff ID: ${expData.employeeId})` : "";
  const deptText = expData.department ? ` in the ${expData.department} department` : "";

  const p1Text = `This is to certify that ${empTitle}${empIdText} was employed with ${companyName} as a ${expData.designation}${deptText} on a ${expData.employmentType} basis from ${formattedStartDate} to ${formattedEndDate}.`;
  const p1Lines = doc.splitTextToSize(p1Text, 180);
  doc.text(p1Lines, 15, currentY);

  // 7. Responsibilities Summary Box (if present)
  currentY += p1Lines.length * 4.8 + 4;
  if (expData.responsibilitiesSummary) {
    const respIntro = "Key Roles & Responsibilities Handled:";
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...PDF_COLORS.primaryOrange);
    doc.text(respIntro, 15, currentY);

    currentY += 3.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const respLines = doc.splitTextToSize(expData.responsibilitiesSummary, 172);
    const boxHeight = respLines.length * 4.2 + 5;

    doc.setFillColor(...PDF_COLORS.lightOrangeBg);
    doc.rect(15, currentY, 180, boxHeight, "F");
    doc.setDrawColor(...PDF_COLORS.accentAmber);
    doc.setLineWidth(0.3);
    doc.rect(15, currentY, 180, boxHeight);

    doc.setTextColor(...PDF_COLORS.textDark);
    doc.text(respLines, 19, currentY + 4.5);
    currentY += boxHeight + 4;
  }

  // 8. Conduct & Performance Paragraph
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...PDF_COLORS.textDark);
  const conductText =
    expData.conductRemarks ||
    "During their tenure with us, they performed their responsibilities with sincere dedication, professional integrity, and leadership. Their character and conduct were found to be exemplary throughout their service.";
  const conductLines = doc.splitTextToSize(conductText, 180);
  doc.text(conductLines, 15, currentY);

  // 9. Good Wishes Paragraph
  currentY += conductLines.length * 4.8 + 3.5;
  const wishText = `We sincerely appreciate their service and valuable contribution to ${companyName}, and we wish them all the best and continued success in their future career endeavors.`;
  const wishLines = doc.splitTextToSize(wishText, 180);
  doc.text(wishLines, 15, currentY);

  // 10. Sign-off & Signatory Block
  currentY += wishLines.length * 4.8 + 7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(`For ${companyName},`, 15, currentY);

  // Signature line
  currentY += 17;
  doc.setDrawColor(...PDF_COLORS.borderLight);
  doc.setLineWidth(0.4);
  doc.line(15, currentY, 80, currentY);

  currentY += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...PDF_COLORS.textDark);
  doc.text(expData.signatoryName || "Authorized Signatory", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(expData.signatoryDesignation || "Managing Director / HR Head", 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.primaryOrange);
  doc.text(companyName, 15, currentY);

  currentY += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...PDF_COLORS.textMuted);
  doc.text(
    `Contact: ${expData.signatoryPhone || company?.phone || "+592 675-0093 / +592 759-3957"}`,
    15,
    currentY
  );

  currentY += 4;
  doc.text(
    `Email: ${expData.signatoryEmail || company?.email || "info@aarnaindianfood.com"}`,
    15,
    currentY
  );

  // 11. Company Stamp / Seal Box (Right aligned)
  const sealBoxX = 145;
  const sealBoxY = currentY - 32;
  const sealBoxW = 45;
  const sealBoxH = 34;

  doc.setDrawColor(...PDF_COLORS.accentAmber);
  doc.setLineWidth(0.5);
  doc.setLineDashPattern([2, 2], 0);
  doc.setFillColor(...PDF_COLORS.lightOrangeBg);
  doc.rect(sealBoxX, sealBoxY, sealBoxW, sealBoxH, "FD");
  doc.setLineDashPattern([], 0);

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

  // 12. Draw Orange Branded Footer
  drawPdfFooter(doc, company);

  // 13. Save PDF
  const filename = `Experience_Certificate_${(expData.employeeName || "Employee").replace(/\s+/g, "_")}.pdf`;
  doc.save(filename);
}
