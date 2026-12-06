"use client";

import React from "react";
import { RefreshCw, Download, Landmark, UserCheck, ShieldCheck } from "lucide-react";
import { BankReferenceData } from "../types";
import CalendarDatePicker from "@/components/CalendarDatePicker";

interface BankReferenceFormProps {
  bankRefData: BankReferenceData;
  setBankRefData: React.Dispatch<React.SetStateAction<BankReferenceData>>;
  isGenerating: boolean;
  onGenerate: () => void;
  defaultSignatoryName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
}

export default function BankReferenceForm({
  bankRefData,
  setBankRefData,
  isGenerating,
  onGenerate,
  defaultPhone,
  defaultEmail,
}: BankReferenceFormProps) {
  const handleReset = () => {
    const today = new Date().toISOString().split("T")[0];
    setBankRefData({
      employeeSalutation: "Mr.",
      employeeName: "John Doe",
      designation: "Sous Chef",
      department: "Kitchen Operations",
      employeeId: "EMP-2026-0045",
      bankName: "Republic Bank (Guyana) Limited",
      bankBranchAddress: "Water Street Branch, Georgetown, Guyana",
      letterDate: today,
      signatoryName: "Authorized Signatory",
      signatoryDesignation: "Managing Director / Operations Head",
      signatoryPhone: defaultPhone || "+592 675-0093 / +592 759-3957",
      signatoryEmail: defaultEmail || "info@aarnaindianfood.com",
    });
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6 animate-in fade-in slide-in-from-left-4 duration-300">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Landmark className="w-4 h-4 text-orange-500" />
            <span>Bank Reference Letter Details</span>
          </h3>
          <p className="text-zinc-500 text-[11px] mt-0.5">
            Letter of Introduction for Employee Bank Account Opening
          </p>
        </div>
        <button
          onClick={handleReset}
          className="p-1.5 bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-lg transition-all cursor-pointer"
          title="Reset to Sample Data"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 1. Employee Information */}
      <div className="space-y-4">
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5" />
          <span>1. Employee Information</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Salutation */}
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Title / Salutation
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(["Mr.", "Ms.", "Mrs."] as const).map((sal) => (
                <button
                  key={sal}
                  type="button"
                  onClick={() => setBankRefData({ ...bankRefData, employeeSalutation: sal })}
                  className={`py-2 px-1 text-center rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    bankRefData.employeeSalutation === sal
                      ? "bg-orange-500/15 border-orange-500 text-orange-400 shadow-xs"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  {sal}
                </button>
              ))}
            </div>
          </div>

          {/* Full Name */}
          <div className="space-y-1.5 md:col-span-9">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Employee Full Name
            </label>
            <input
              type="text"
              value={bankRefData.employeeName}
              onChange={(e) => setBankRefData({ ...bankRefData, employeeName: e.target.value })}
              placeholder="e.g. John Doe"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          {/* Job Title / Designation */}
          <div className="space-y-1.5 md:col-span-6">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Job Title / Designation
            </label>
            <input
              type="text"
              value={bankRefData.designation}
              onChange={(e) => setBankRefData({ ...bankRefData, designation: e.target.value })}
              placeholder="e.g. Sous Chef"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          {/* Department */}
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Department (Optional)
            </label>
            <input
              type="text"
              value={bankRefData.department || ""}
              onChange={(e) => setBankRefData({ ...bankRefData, department: e.target.value })}
              placeholder="Kitchen / Floor"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          {/* Employee ID */}
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Staff / EMP ID
            </label>
            <input
              type="text"
              value={bankRefData.employeeId || ""}
              onChange={(e) => setBankRefData({ ...bankRefData, employeeId: e.target.value })}
              placeholder="EMP-2026-0045"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>
        </div>

        {/* 2. Bank & Branch Information */}
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 pt-2 border-t border-zinc-800 flex items-center gap-1.5">
          <Landmark className="w-3.5 h-3.5" />
          <span>2. Bank & Recipient Branch Information</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Bank Name
            </label>
            <input
              type="text"
              value={bankRefData.bankName}
              onChange={(e) => setBankRefData({ ...bankRefData, bankName: e.target.value })}
              placeholder="e.g. Republic Bank / Demerara Bank / GBTI"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Letter Issue Date
            </label>
            <CalendarDatePicker
              accent="orange"
              value={bankRefData.letterDate}
              onChange={(val) => setBankRefData({ ...bankRefData, letterDate: val })}
              placeholder="Select issue date..."
              buttonClassName="px-4 py-2"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Branch Name / Address
            </label>
            <input
              type="text"
              value={bankRefData.bankBranchAddress}
              onChange={(e) => setBankRefData({ ...bankRefData, bankBranchAddress: e.target.value })}
              placeholder="e.g. Water Street Branch, Georgetown, Guyana"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>
        </div>

        {/* 3. Authorized Signatory / Company Verification */}
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 pt-2 border-t border-zinc-800 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>3. Authorized Signatory & Contact Verification</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Authorized Signatory Name
            </label>
            <input
              type="text"
              value={bankRefData.signatoryName}
              onChange={(e) => setBankRefData({ ...bankRefData, signatoryName: e.target.value })}
              placeholder="e.g. Authorized Signatory"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Signatory Designation
            </label>
            <input
              type="text"
              value={bankRefData.signatoryDesignation}
              onChange={(e) => setBankRefData({ ...bankRefData, signatoryDesignation: e.target.value })}
              placeholder="e.g. Director / Managing Partner"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Verification Contact Number
            </label>
            <input
              type="text"
              value={bankRefData.signatoryPhone}
              onChange={(e) => setBankRefData({ ...bankRefData, signatoryPhone: e.target.value })}
              placeholder="+592 675-0093"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Verification Email Address
            </label>
            <input
              type="email"
              value={bankRefData.signatoryEmail}
              onChange={(e) => setBankRefData({ ...bankRefData, signatoryEmail: e.target.value })}
              placeholder="info@aarnaindianfood.com"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>
        </div>
      </div>

      {/* Generate Action */}
      <div className="pt-4 border-t border-zinc-800 flex justify-end">
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full sm:w-auto px-6 py-3.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-orange-600/20"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isGenerating ? "Generating..." : "Generate & Download PDF"}</span>
        </button>
      </div>
    </div>
  );
}
