"use client";

import React from "react";
import Image from "next/image";
import { CompanyInfo, ExperienceLetterData } from "../types";
import DocumentWatermark from "./DocumentWatermark";

interface ExperienceLetterPreviewProps {
  expData: ExperienceLetterData;
  company: CompanyInfo | null;
}

export default function ExperienceLetterPreview({
  expData,
  company,
}: ExperienceLetterPreviewProps) {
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

  const formattedDate = formatDisplayDate(expData.letterDate);
  const formattedStartDate = formatDisplayDate(expData.startDate);
  const formattedEndDate = formatDisplayDate(expData.endDate);

  return (
    <div className="relative w-full aspect-[1/1.414] bg-white text-zinc-900 border border-zinc-300 rounded-lg shadow-2xl overflow-hidden flex flex-col justify-between select-none">
      {/* 1. TOP ORANGE ACCENT HEADER BAR */}
      <div className="w-full">
        <div className="h-4 w-full bg-gradient-to-r from-orange-600 to-amber-500" />
        <div className="h-1 w-full bg-amber-400" />
      </div>

      {/* 2. CENTRAL WATERMARK */}
      <DocumentWatermark companyName={companyName} hasLogo={true} />

      {/* 3. MAIN DOCUMENT BODY */}
      <div className="relative z-10 px-7 py-4 space-y-3 text-[8.2px] leading-relaxed flex-1 overflow-y-auto scrollbar-thin">
        {/* Brand Header */}
        <div className="flex justify-between items-center border-b border-amber-500/30 pb-2.5">
          {/* Left: Company Details & Branches */}
          <div className="space-y-0.5 max-w-[72%]">
            <h4 className="text-[12px] font-black text-orange-600 tracking-wider">
              {companyName}
            </h4>
            <div className="text-[7px] text-zinc-600 leading-tight space-y-0.5">
              <p>
                <span className="font-bold text-zinc-800">Georgetown:</span> Lot 51 Seaforth St, Campbellville, Georgetown, Guyana
              </p>
              <p>
                <span className="font-bold text-zinc-800">Berbice:</span> Lot 121, Public Road, No.2 Village, East Canje Berbice, Guyana
              </p>
            </div>
            <p className="text-[6.8px] text-zinc-500 pt-0.5">
              <span>Tel: {company?.phone || "+592 675-0093 / +592 759-3957"}</span>
              <span className="mx-1 text-zinc-300">|</span>
              <span>Email: {company?.email || "info@aarnaindianfood.com"}</span>
              <span className="mx-1 text-zinc-300">|</span>
              <span className="text-orange-600 font-bold">Web: aarnaindianfood.com</span>
            </p>
          </div>

          {/* Right: Logo */}
          <div className="relative w-[60px] h-[60px] shrink-0">
            <Image
              src="/aarna.png"
              alt="Aarna Logo"
              fill
              sizes="60px"
              className="object-contain"
            />
          </div>
        </div>

        {/* Document Title Bar */}
        <div className="flex justify-between items-center bg-orange-50/90 border border-amber-300/80 px-3 py-1.5 rounded shadow-xs">
          <h3 className="text-[9.5px] font-black text-orange-600 tracking-wider uppercase leading-tight">
            Work Experience Certificate
          </h3>
          <p className="text-[7.5px] text-zinc-600 font-medium">
            Date: <span className="font-bold text-zinc-900">{formattedDate}</span>
          </p>
        </div>

        {/* Reference & Addressed to */}
        <div className="flex justify-between items-center pt-0.5">
          <p className="text-[7.5px] text-zinc-600 font-bold">
            Ref: AIF/HR/EXP/{new Date().getFullYear()}/0482
          </p>
          <div className="bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded text-[7.5px] font-extrabold text-zinc-800 uppercase tracking-wider">
            To Whom It May Concern
          </div>
        </div>

        {/* Subject Line */}
        <div className="bg-orange-50/80 border-l-2 border-orange-600 px-2.5 py-1 text-[8px] font-black text-orange-800 tracking-wide uppercase">
          Subject: Experience & Relieving Certificate - {expData.employeeName}
        </div>

        {/* Letter Body */}
        <div className="space-y-2 text-[8px] text-zinc-700">
          <p>
            This is to certify that{" "}
            <span className="font-bold text-zinc-900">
              {expData.employeeSalutation} {expData.employeeName || "[EMPLOYEE FULL NAME]"}
            </span>{" "}
            {expData.employeeId ? `(Staff ID: ${expData.employeeId}) ` : ""}
            was employed with{" "}
            <span className="font-bold text-orange-700">{companyName}</span> as a{" "}
            <span className="font-bold text-zinc-900">{expData.designation || "[JOB TITLE]"}</span>
            {expData.department ? ` in the ${expData.department} department` : ""} on a{" "}
            <span className="font-semibold text-zinc-800">{expData.employmentType}</span> basis from{" "}
            <span className="font-bold text-zinc-900">{formattedStartDate || "[START DATE]"}</span> to{" "}
            <span className="font-bold text-zinc-900">{formattedEndDate || "[END DATE]"}</span>.
          </p>

          {/* Key Responsibilities Box */}
          {expData.responsibilitiesSummary && (
            <div className="bg-orange-50/50 border border-amber-200/80 p-2 rounded text-[7.5px] space-y-0.5">
              <span className="font-bold text-orange-800 uppercase tracking-wide">
                Key Responsibilities & Scope of Work:
              </span>
              <p className="text-zinc-600 italic leading-snug">
                "{expData.responsibilitiesSummary}"
              </p>
            </div>
          )}

          <p>
            {expData.conductRemarks ||
              "During their tenure with us, they performed their responsibilities with sincere dedication, professional integrity, and leadership. Their character and conduct were found to be exemplary throughout their service."}
          </p>

          <p>
            We sincerely appreciate their service and valuable contribution to {companyName}, and we
            wish them all the best and continued success in their future career endeavors.
          </p>
        </div>

        {/* Signatures & Seal Block */}
        <div className="pt-2 flex justify-between items-end text-[7.5px]">
          <div className="space-y-1">
            <p className="font-bold text-zinc-700">For {companyName},</p>
            <div className="pt-7">
              <div className="w-40 border-b border-zinc-400 mb-1" />
              <p className="font-black text-zinc-900 text-[8.5px]">
                {expData.signatoryName || "[Authorized Signatory]"}
              </p>
              <p className="font-semibold text-zinc-700">
                {expData.signatoryDesignation || "[Designation]"}
              </p>
              <p className="font-bold text-orange-700">{companyName}</p>
              <p className="text-zinc-500">
                Contact: {expData.signatoryPhone || company?.phone || "[Contact Number]"}
              </p>
              <p className="text-zinc-500">
                Email: {expData.signatoryEmail || company?.email || "[Email Address]"}
              </p>
            </div>
          </div>

          {/* Official Seal / Stamp placeholder */}
          <div className="flex flex-col items-center justify-center w-28 h-24 border-2 border-dashed border-amber-400/80 rounded-xl bg-orange-50/40 p-2 text-center text-amber-700">
            <div className="w-10 h-10 rounded-full border border-dashed border-amber-500/70 flex items-center justify-center mb-1">
              <span className="text-[6.5px] font-black uppercase text-amber-600">SEAL</span>
            </div>
            <span className="text-[6.5px] font-black uppercase tracking-wider">Company Stamp / Seal</span>
          </div>
        </div>
      </div>

      {/* 4. ORANGE ACCENT FOOTER BAR */}
      <div className="w-full relative z-10">
        <div className="h-1 w-full bg-amber-400" />
        <div className="bg-gradient-to-r from-orange-600 to-amber-600 text-white px-6 py-2 flex justify-between items-center text-[7px]">
          <span className="font-bold tracking-wider uppercase">Official Experience Certificate  •  HR Record</span>
          <span className="opacity-95 font-medium">aarnaindianfood.com  •  {companyName}</span>
        </div>
      </div>
    </div>
  );
}
