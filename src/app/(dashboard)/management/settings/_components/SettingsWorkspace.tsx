"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldAlert,
  Building2,
  Printer,
  Tags,
  Percent,
  SlidersHorizontal,
} from "lucide-react";
import DocumentExpirationWorkspace from "@/app/(dashboard)/management/document-alerts/_components/DocumentExpirationWorkspace";
import type {
  TrackedDocumentItem,
  DocumentKPIs,
} from "@/app/(dashboard)/management/document-alerts/actions";
import BranchTable from "@/app/(dashboard)/management/branches/_components/BranchTable";
import BranchModal from "@/app/(dashboard)/management/branches/_components/BranchModal";
import PrinterTable from "@/app/(dashboard)/management/printers/_components/PrinterTable";
import PrinterModal from "@/app/(dashboard)/management/printers/_components/PrinterModal";
import PrinterConfigPanel from "@/components/PrinterConfigPanel";
import CategoryTable from "@/app/(dashboard)/management/categories/_components/CategoryTable";
import CategoryModal from "@/app/(dashboard)/management/categories/_components/CategoryModal";
import TaxTable from "@/app/(dashboard)/management/taxes/_components/TaxTable";
import TaxModal from "@/app/(dashboard)/management/taxes/_components/TaxModal";
import SpecificationManager from "./SpecificationManager";
import type { ItemSpecificationDTO } from "../specActions";

export type SettingsTab =
  | "document-alerts"
  | "branches"
  | "printers"
  | "categories"
  | "specifications"
  | "taxes";

const VALID_TABS = new Set<SettingsTab>([
  "document-alerts",
  "branches",
  "printers",
  "categories",
  "specifications",
  "taxes",
]);

interface SettingsWorkspaceProps {
  initialTab: SettingsTab;
  isOwnerOrAdmin: boolean;
  userRole: string;
  // Document Alerts data
  initialDocuments: TrackedDocumentItem[];
  initialKpis: DocumentKPIs;
  alertBranches: { id: string; name: string; email?: string | null }[];
  staffUsers: {
    id: string;
    name: string;
    email: string;
    department?: string | null;
    designation?: string | null;
    branchId?: string | null;
    role: string;
  }[];
  // Admin/Owner configuration data
  branches: React.ComponentProps<typeof BranchTable>["branches"];
  printers: React.ComponentProps<typeof PrinterTable>["printers"];
  printerBranches: { id: string; name: string }[];
  categories: React.ComponentProps<typeof CategoryTable>["categories"];
  taxes: React.ComponentProps<typeof TaxTable>["taxes"];
  specifications: ItemSpecificationDTO[];
}

export default function SettingsWorkspace({
  initialTab,
  isOwnerOrAdmin,
  userRole,
  initialDocuments,
  initialKpis,
  alertBranches,
  staffUsers,
  branches,
  printers,
  printerBranches,
  categories,
  taxes,
  specifications,
}: SettingsWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab") as SettingsTab | null;

  const activeTab: SettingsTab =
    paramTab && VALID_TABS.has(paramTab)
      ? isOwnerOrAdmin || paramTab === "document-alerts"
        ? paramTab
        : "document-alerts"
      : initialTab;

  const handleTabChange = (tab: SettingsTab) => {
    router.replace(`/management/settings?tab=${tab}`, { scroll: false });
  };

  const tabs: Array<{
    id: SettingsTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
    badge?: number;
  }> = [
    {
      id: "document-alerts",
      label: "Document Alerts",
      icon: ShieldAlert,
      badge: initialKpis.criticalTenDays + initialKpis.expired,
    },
    {
      id: "branches",
      label: "Branch Mappings",
      icon: Building2,
      adminOnly: true,
    },
    {
      id: "printers",
      label: "Printer Stations",
      icon: Printer,
      adminOnly: true,
    },
    {
      id: "categories",
      label: "Menu Categories",
      icon: Tags,
      adminOnly: true,
    },
    {
      id: "specifications",
      label: "Item Specifications",
      icon: SlidersHorizontal,
      adminOnly: true,
    },
    {
      id: "taxes",
      label: "Tax Configurations",
      icon: Percent,
      adminOnly: true,
    },
  ];

  const visibleTabs = tabs.filter((t) => !t.adminOnly || isOwnerOrAdmin);

  return (
    <div className="space-y-6">
      {/* Tab Navigation Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-3">
        {visibleTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 shadow-md shadow-amber-500/20"
                  : "bg-zinc-900/70 text-zinc-400 border border-zinc-800 hover:text-white hover:border-zinc-700"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                    isActive
                      ? "bg-zinc-950 text-amber-400"
                      : "bg-red-500 text-white"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "document-alerts" && (
        <div className="animate-in fade-in duration-150">
          <DocumentExpirationWorkspace
            initialDocuments={initialDocuments}
            initialKpis={initialKpis}
            branches={alertBranches}
            staffUsers={staffUsers}
            isOwnerOrAdmin={isOwnerOrAdmin}
            userRole={userRole}
          />
        </div>
      )}

      {activeTab === "branches" && isOwnerOrAdmin && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">Branch Mappings</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure restaurant outlets, contact details, and invoice sequences.
              </p>
            </div>
            <BranchModal />
          </div>
          <BranchTable branches={branches} />
        </div>
      )}

      {activeTab === "printers" && isOwnerOrAdmin && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">Printer Stations & Hardware</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure local Windows Spooler / thermal printers and map branch receipt or kitchen stations.
              </p>
            </div>
            <PrinterModal branches={printerBranches} />
          </div>
          <PrinterConfigPanel />
          <PrinterTable printers={printers} branches={printerBranches} />
        </div>
      )}

      {activeTab === "categories" && isOwnerOrAdmin && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">Menu Categories</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Create, update, and manage categories for organizing your restaurant menu items.
              </p>
            </div>
            <CategoryModal />
          </div>
          <CategoryTable categories={categories} />
        </div>
      )}

      {activeTab === "specifications" && isOwnerOrAdmin && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div>
            <h2 className="text-xl font-bold text-white">POS Item Specifications</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Control the specification options (spice levels, preparation notes, takeaway) available when editing items in POS Billing.
            </p>
          </div>
          <SpecificationManager specifications={specifications} />
        </div>
      )}

      {activeTab === "taxes" && isOwnerOrAdmin && (
        <div className="space-y-5 animate-in fade-in duration-150">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">Tax Configurations</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Setup VAT, GST, or other sales taxes to be computed during POS checkouts.
              </p>
            </div>
            <TaxModal />
          </div>
          <TaxTable taxes={taxes} />
        </div>
      )}
    </div>
  );
}
