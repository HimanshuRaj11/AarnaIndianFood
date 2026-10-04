"use client";

import React, { useState, useEffect } from "react";
import { Receipt, FileText, Landmark, Award, Eye } from "lucide-react";
import {
  CompanyInfo,
  PayslipData,
  OfferLetterData,
  BankReferenceData,
  ExperienceLetterData,
} from "./types";
import { generatePayslipPDF } from "./pdf/generatePayslipPdf";
import { generateOfferPDF } from "./pdf/generateOfferPdf";
import { generateBankReferencePDF } from "./pdf/generateBankReferencePdf";
import { generateExperiencePDF } from "./pdf/generateExperiencePdf";
import PayslipForm from "./forms/PayslipForm";
import OfferLetterForm from "./forms/OfferLetterForm";
import BankReferenceForm from "./forms/BankReferenceForm";
import ExperienceLetterForm from "./forms/ExperienceLetterForm";
import PayslipPreview from "./preview/PayslipPreview";
import OfferLetterPreview from "./preview/OfferLetterPreview";
import BankReferencePreview from "./preview/BankReferencePreview";
import ExperienceLetterPreview from "./preview/ExperienceLetterPreview";

interface DocumentManagerProps {
  company: CompanyInfo | null;
}

export default function DocumentManager({ company }: DocumentManagerProps) {
  const [activeTab, setActiveTab] = useState<"payslip" | "offer" | "bank-ref" | "experience">(
    "payslip"
  );
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Load logo as base64 for jsPDF export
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
        console.error("Failed to load /aarna.png for PDF generation.", err);
      }
    };
    loadLogo();
  }, []);

  // --- PAYSLIP FORM STATE ---
  const [payslipData, setPayslipData] = useState<PayslipData>({
    employeeName: "John Doe",
    employeeId: "EMP-2026-0045",
    designation: "Sous Chef",
    department: "Kitchen Operations",
    paymentMode: "Bank Transfer",
    bankName: "National Bank of Guyana",
    accountNumber: "1009847253",
    payPeriod: "August 2026",
    workedDays: "30",
    lopDays: "0",
    basic: 160000,
    hra: 35000,
    conveyance: 15000,
    special: 20000,
    providentFund: 12000,
    incomeTax: 18000,
    professionalTax: 2000,
    otherDeductions: 0,
  });

  // --- OFFER LETTER FORM STATE ---
  const [offerData, setOfferData] = useState<OfferLetterData>({
    candidateName: "Jane Smith",
    candidateAddress: "45 Main Street, Georgetown, Guyana",
    candidateEmail: "janesmith@example.com",
    candidatePhone: "+592-622-1234",
    designation: "Restaurant Operations Manager",
    department: "Management",
    paymentMode: "Bank Transfer",
    monthlySalary: 250000,
    joiningDate: "2026-09-01",
    reportingManager: "General Manager",
    probationPeriod: "3 Months",
    deadlineDate: "2026-08-15",
  });

  // --- BANK REFERENCE LETTER FORM STATE ---
  const [bankRefData, setBankRefData] = useState<BankReferenceData>({
    employeeSalutation: "Mr.",
    employeeName: "John Doe",
    designation: "Sous Chef",
    department: "Kitchen Operations",
    employeeId: "EMP-2026-0045",
    bankName: "Republic Bank (Guyana) Limited",
    bankBranchAddress: "Water Street Branch, Georgetown, Guyana",
    letterDate: new Date().toISOString().split("T")[0],
    signatoryName: "Authorized Signatory",
    signatoryDesignation: "Managing Director / Operations Head",
    signatoryPhone: company?.phone || "+592 675-0093 / +592 759-3957",
    signatoryEmail: company?.email || "info@aarnaindianfood.com",
  });

  // --- EXPERIENCE CERTIFICATE FORM STATE ---
  const [expData, setExpData] = useState<ExperienceLetterData>({
    employeeSalutation: "Mr.",
    employeeName: "Vikram Sharma",
    designation: "Sous Chef",
    department: "Kitchen Operations & Culinary Production",
    employeeId: "EMP-2024-0018",
    employmentType: "Full-Time",
    startDate: "2024-02-15",
    endDate: "2026-09-30",
    letterDate: new Date().toISOString().split("T")[0],
    responsibilitiesSummary:
      "Responsible for overseeing hot kitchen production, food preparation standards, culinary inventory management, authentic Indian recipe consistency, and maintaining stringent health and food safety standards.",
    conductRemarks:
      "During their tenure with us, they performed their responsibilities with sincere dedication, professional integrity, and leadership. Their character and conduct were found to be exemplary throughout their service.",
    signatoryName: "Authorized Signatory",
    signatoryDesignation: "Managing Director / Head of Operations",
    signatoryPhone: company?.phone || "+592 675-0093 / +592 759-3957",
    signatoryEmail: company?.email || "info@aarnaindianfood.com",
  });

  const currencySymbol = company?.currencySymbol || "$";
  const currencyCode = company?.currencyCode || "GYD";

  // Calculations for Payslip
  const grossEarnings =
    Number(payslipData.basic) +
    Number(payslipData.hra) +
    Number(payslipData.conveyance) +
    Number(payslipData.special);

  const totalDeductions =
    Number(payslipData.providentFund) +
    Number(payslipData.incomeTax) +
    Number(payslipData.professionalTax) +
    Number(payslipData.otherDeductions);

  const netPay = Math.max(0, grossEarnings - totalDeductions);

  const handleGeneratePayslip = () => {
    setIsGenerating(true);
    try {
      generatePayslipPDF(payslipData, company, logoBase64);
    } catch (err) {
      console.error("Failed to generate payslip PDF:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateOffer = () => {
    setIsGenerating(true);
    try {
      generateOfferPDF(offerData, company, logoBase64);
    } catch (err) {
      console.error("Failed to generate offer letter PDF:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateBankRef = () => {
    setIsGenerating(true);
    try {
      generateBankReferencePDF(bankRefData, company, logoBase64);
    } catch (err) {
      console.error("Failed to generate bank reference letter PDF:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateExperience = () => {
    setIsGenerating(true);
    try {
      generateExperiencePDF(expData, company, logoBase64);
    } catch (err) {
      console.error("Failed to generate experience certificate PDF:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* LEFT COLUMN: Forms Workspace */}
      <div className="lg:col-span-6 space-y-6">
        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 bg-zinc-900 border border-zinc-800 p-1.5 rounded-xl gap-1">
          <button
            onClick={() => setActiveTab("payslip")}
            className={`py-3 px-2 rounded-lg flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "payslip"
                ? "bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/40"
            }`}
          >
            <Receipt className="w-4 h-4 shrink-0" />
            <span className="truncate">Pay Slip</span>
          </button>

          <button
            onClick={() => setActiveTab("offer")}
            className={`py-3 px-2 rounded-lg flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "offer"
                ? "bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/40"
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span className="truncate">Offer</span>
          </button>

          <button
            onClick={() => setActiveTab("bank-ref")}
            className={`py-3 px-2 rounded-lg flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "bank-ref"
                ? "bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/40"
            }`}
          >
            <Landmark className="w-4 h-4 shrink-0" />
            <span className="truncate">Bank Ref</span>
          </button>

          <button
            onClick={() => setActiveTab("experience")}
            className={`py-3 px-2 rounded-lg flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === "experience"
                ? "bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-md shadow-orange-500/20"
                : "text-zinc-400 hover:text-white hover:bg-zinc-800/40"
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span className="truncate">Experience</span>
          </button>
        </div>

        {/* Active Tab Form */}
        {activeTab === "payslip" && (
          <PayslipForm
            payslipData={payslipData}
            setPayslipData={setPayslipData}
            currencyCode={currencyCode}
            isGenerating={isGenerating}
            onGenerate={handleGeneratePayslip}
          />
        )}

        {activeTab === "offer" && (
          <OfferLetterForm
            offerData={offerData}
            setOfferData={setOfferData}
            currencyCode={currencyCode}
            isGenerating={isGenerating}
            onGenerate={handleGenerateOffer}
          />
        )}

        {activeTab === "bank-ref" && (
          <BankReferenceForm
            bankRefData={bankRefData}
            setBankRefData={setBankRefData}
            isGenerating={isGenerating}
            onGenerate={handleGenerateBankRef}
            defaultPhone={company?.phone || undefined}
            defaultEmail={company?.email || undefined}
          />
        )}

        {activeTab === "experience" && (
          <ExperienceLetterForm
            expData={expData}
            setExpData={setExpData}
            isGenerating={isGenerating}
            onGenerate={handleGenerateExperience}
            defaultPhone={company?.phone || undefined}
            defaultEmail={company?.email || undefined}
          />
        )}
      </div>

      {/* RIGHT COLUMN: Live Document Preview */}
      <div className="lg:col-span-6 sticky top-8">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 md:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-orange-500" />
                <span>Document Live Preview</span>
              </h3>
              <p className="text-zinc-500 text-[10px] mt-0.5">
                Authentic simulation of official document (A4 scale with central watermark)
              </p>
            </div>
            <span className="px-2 py-0.5 bg-orange-500/10 border border-orange-500/30 rounded-full text-[9px] font-bold text-orange-400 uppercase tracking-wider">
              {activeTab === "payslip"
                ? "Official Payslip"
                : activeTab === "offer"
                ? "Offer Letter"
                : activeTab === "bank-ref"
                ? "Bank Reference"
                : "Experience Certificate"}
            </span>
          </div>

          {/* Simulated A4 Paper */}
          {activeTab === "payslip" && (
            <PayslipPreview
              payslipData={payslipData}
              company={company}
              grossEarnings={grossEarnings}
              totalDeductions={totalDeductions}
              netPay={netPay}
              currencySymbol={currencySymbol}
              currencyCode={currencyCode}
            />
          )}

          {activeTab === "offer" && (
            <OfferLetterPreview
              offerData={offerData}
              company={company}
              currencySymbol={currencySymbol}
              currencyCode={currencyCode}
            />
          )}

          {activeTab === "bank-ref" && (
            <BankReferencePreview
              bankRefData={bankRefData}
              company={company}
            />
          )}

          {activeTab === "experience" && (
            <ExperienceLetterPreview
              expData={expData}
              company={company}
            />
          )}
        </div>
      </div>
    </div>
  );
}


