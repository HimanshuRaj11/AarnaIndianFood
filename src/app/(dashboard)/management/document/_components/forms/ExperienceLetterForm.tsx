"use client";

import React from "react";
import { RefreshCw, Download, Award, UserCheck, Calendar, ShieldCheck, FileCheck } from "lucide-react";
import { ExperienceLetterData } from "../types";

interface ExperienceLetterFormProps {
  expData: ExperienceLetterData;
  setExpData: React.Dispatch<React.SetStateAction<ExperienceLetterData>>;
  isGenerating: boolean;
  onGenerate: () => void;
  defaultPhone?: string;
  defaultEmail?: string;
}

export default function ExperienceLetterForm({
  expData,
  setExpData,
  isGenerating,
  onGenerate,
  defaultPhone,
  defaultEmail,
}: ExperienceLetterFormProps) {
  const handleReset = () => {
    const today = new Date().toISOString().split("T")[0];
    setExpData({
      employeeSalutation: "Mr.",
      employeeName: "Vikram Sharma",
      designation: "Sous Chef",
      department: "Kitchen Operations & Culinary Production",
      employeeId: "EMP-2024-0018",
      employmentType: "Full-Time",
      startDate: "2024-02-15",
      endDate: "2026-09-30",
      letterDate: today,
      responsibilitiesSummary:
        "Responsible for overseeing hot kitchen production, food preparation standards, culinary inventory management, authentic Indian recipe consistency, and maintaining stringent health and food safety standards.",
      conductRemarks:
        "During their tenure with us, they performed their responsibilities with sincere dedication, professional integrity, and leadership. Their character and conduct were found to be exemplary throughout their service.",
      signatoryName: "Authorized Signatory",
      signatoryDesignation: "Managing Director / Head of Operations",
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
            <Award className="w-4 h-4 text-orange-500" />
            <span>Experience Certificate Details</span>
          </h3>
          <p className="text-zinc-500 text-[11px] mt-0.5">
            Formal Experience & Relieving Certificate for Employees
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

      {/* 1. Employee & Position Info */}
      <div className="space-y-4">
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5" />
          <span>1. Employee & Designation</span>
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
                  onClick={() => setExpData({ ...expData, employeeSalutation: sal })}
                  className={`py-2 px-1 text-center rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    expData.employeeSalutation === sal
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
          <div className="space-y-1.5 md:col-span-6">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Employee Full Name
            </label>
            <input
              type="text"
              value={expData.employeeName}
              onChange={(e) => setExpData({ ...expData, employeeName: e.target.value })}
              placeholder="e.g. Vikram Sharma"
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
              value={expData.employeeId || ""}
              onChange={(e) => setExpData({ ...expData, employeeId: e.target.value })}
              placeholder="EMP-2024-0018"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          {/* Job Designation */}
          <div className="space-y-1.5 md:col-span-5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Job Designation / Role
            </label>
            <input
              type="text"
              value={expData.designation}
              onChange={(e) => setExpData({ ...expData, designation: e.target.value })}
              placeholder="e.g. Sous Chef"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          {/* Department */}
          <div className="space-y-1.5 md:col-span-4">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Department / Section
            </label>
            <input
              type="text"
              value={expData.department}
              onChange={(e) => setExpData({ ...expData, department: e.target.value })}
              placeholder="Kitchen Operations"
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          {/* Employment Type */}
          <div className="space-y-1.5 md:col-span-3">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Employment Type
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(["Full-Time", "Part-Time", "Contract"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setExpData({ ...expData, employmentType: type })}
                  className={`py-2 px-1 text-center rounded-xl text-[10px] font-bold border transition-all cursor-pointer ${
                    expData.employmentType === type
                      ? "bg-amber-500/15 border-amber-500 text-amber-400"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  {type === "Full-Time" ? "Full" : type === "Part-Time" ? "Part" : "Contr"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 2. Service Tenure & Date */}
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 pt-2 border-t border-zinc-800 flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5" />
          <span>2. Tenure & Certificate Dates</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Date of Joining (Start Date)
            </label>
            <input
              type="date"
              value={expData.startDate}
              onChange={(e) => setExpData({ ...expData, startDate: e.target.value })}
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Relieving Date (End Date)
            </label>
            <input
              type="date"
              value={expData.endDate}
              onChange={(e) => setExpData({ ...expData, endDate: e.target.value })}
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Certificate Issue Date
            </label>
            <input
              type="date"
              value={expData.letterDate}
              onChange={(e) => setExpData({ ...expData, letterDate: e.target.value })}
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>
        </div>

        {/* 3. Responsibilities & Remarks */}
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 pt-2 border-t border-zinc-800 flex items-center gap-1.5">
          <FileCheck className="w-3.5 h-3.5" />
          <span>3. Responsibilities & Professional Conduct</span>
        </h4>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Key Roles & Responsibilities Summary
            </label>
            <textarea
              rows={2}
              value={expData.responsibilitiesSummary}
              onChange={(e) => setExpData({ ...expData, responsibilitiesSummary: e.target.value })}
              placeholder="Brief description of duties performed..."
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50 resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Performance & Conduct Evaluation
            </label>
            <textarea
              rows={2}
              value={expData.conductRemarks}
              onChange={(e) => setExpData({ ...expData, conductRemarks: e.target.value })}
              placeholder="Conduct remarks and appraisal..."
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50 resize-none"
            />
          </div>
        </div>

        {/* 4. Authorized Signatory */}
        <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500 pt-2 border-t border-zinc-800 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>4. Authorized Signatory & Verification</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Signatory Full Name
            </label>
            <input
              type="text"
              value={expData.signatoryName}
              onChange={(e) => setExpData({ ...expData, signatoryName: e.target.value })}
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Signatory Designation
            </label>
            <input
              type="text"
              value={expData.signatoryDesignation}
              onChange={(e) => setExpData({ ...expData, signatoryDesignation: e.target.value })}
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Contact Phone
            </label>
            <input
              type="text"
              value={expData.signatoryPhone}
              onChange={(e) => setExpData({ ...expData, signatoryPhone: e.target.value })}
              className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-white text-xs focus:outline-none focus:border-orange-500/50"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Contact Email
            </label>
            <input
              type="email"
              value={expData.signatoryEmail}
              onChange={(e) => setExpData({ ...expData, signatoryEmail: e.target.value })}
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
