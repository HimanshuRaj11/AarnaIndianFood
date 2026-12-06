import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";
import SettingsWorkspace, { type SettingsTab } from "./_components/SettingsWorkspace";
import {
  getTrackedDocuments,
  getFormDataOptions,
} from "@/app/(dashboard)/management/document-alerts/actions";
import { getItemSpecifications } from "./specActions";

export const revalidate = 0;

const VALID_TABS = new Set<SettingsTab>([
  "document-alerts",
  "branches",
  "printers",
  "categories",
  "specifications",
  "taxes",
]);

interface SettingsPageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const isOwnerOrAdmin = user.role === "ADMIN" || user.role === "OWNER";
  const resolvedParams = await searchParams;
  const requestedTab = resolvedParams?.tab as SettingsTab | undefined;

  const initialTab: SettingsTab =
    requestedTab && VALID_TABS.has(requestedTab)
      ? isOwnerOrAdmin || requestedTab === "document-alerts"
        ? requestedTab
        : "document-alerts"
      : isOwnerOrAdmin
        ? "branches"
        : "document-alerts";

  // Fetch Document Alerts (available to all authenticated roles, branch-scoped for staff/managers)
  const [{ items: initialDocuments, kpis: initialKpis }, formOptions] =
    await Promise.all([getTrackedDocuments(), getFormDataOptions()]);

  // Fetch Admin/Owner settings data only when authorized
  const [branches, rawPrinters, categories, taxes, specifications] =
    isOwnerOrAdmin
      ? await Promise.all([
          prisma.branch.findMany({ orderBy: { createdAt: "desc" } }),
          prisma.printer.findMany({
            include: { branch: { select: { id: true, name: true } } },
            orderBy: { createdAt: "desc" },
          }),
          prisma.category.findMany({ orderBy: { name: "asc" } }),
          prisma.tax.findMany({ orderBy: { taxName: "asc" } }),
          getItemSpecifications(false),
        ])
      : [[], [], [], [], []];

  const printers = rawPrinters.map((p) => ({
    id: p.id,
    name: p.name,
    printerName: p.printerName,
    type: p.type,
    isDefault: p.isDefault,
    branchId: p.branchId,
    branch: p.branch,
    createdAt: p.createdAt.toISOString(),
  }));

  const printerBranches = branches.map((b) => ({ id: b.id, name: b.name }));

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-zinc-800/80 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 bg-gradient-to-tr from-amber-500/20 to-orange-500/10 border border-amber-500/20 rounded-2xl text-amber-500 shadow-inner">
            <Settings className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              System Settings
            </h1>
            <p className="text-zinc-400 text-sm mt-0.5">
              {isOwnerOrAdmin
                ? "Manage document alerts, branch mappings, printer stations, menu categories, POS item specifications, and tax rates."
                : "View document expiration alerts and compliance notices for your assigned branch."}
            </p>
          </div>
        </div>
        <RefreshButton label="Refresh Settings" title="Refresh settings data" />
      </div>

      <SettingsWorkspace
        initialTab={initialTab}
        isOwnerOrAdmin={isOwnerOrAdmin}
        userRole={user.role}
        initialDocuments={initialDocuments}
        initialKpis={initialKpis}
        alertBranches={formOptions.branches}
        staffUsers={formOptions.staffUsers}
        branches={JSON.parse(JSON.stringify(branches))}
        printers={printers}
        printerBranches={printerBranches}
        categories={JSON.parse(JSON.stringify(categories))}
        taxes={JSON.parse(JSON.stringify(taxes))}
        specifications={specifications}
      />
    </div>
  );
}
