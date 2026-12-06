import { getCurrentUser } from "@/lib/auth";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";
import DocumentExpirationWorkspace from "./_components/DocumentExpirationWorkspace";
import { getTrackedDocuments, getFormDataOptions } from "./actions";

export default async function DocumentAlertsPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl animate-in fade-in duration-200">
        <h2 className="text-2xl font-bold text-red-500 mb-2">Access Denied</h2>
        <p className="text-zinc-400">
          Please log in to view document expiration alerts.
        </p>
      </div>
    );
  }

  const isOwnerOrAdmin = user.role === "ADMIN" || user.role === "OWNER";

  // Fetch initial documents and options
  const [{ items: initialDocuments, kpis: initialKpis }, formOptions] =
    await Promise.all([
      getTrackedDocuments(),
      getFormDataOptions(),
    ]);

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      <div className="border-b border-zinc-800/80 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
            Document Alerts & Expirations
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Automated monitoring for staff driving licenses, passports, visas, work permits, and branch lease agreements.
          </p>
        </div>
        <RefreshButton label="Refresh Alerts" title="Refresh expiration records" />
      </div>

      <DocumentExpirationWorkspace
        initialDocuments={initialDocuments}
        initialKpis={initialKpis}
        branches={formOptions.branches}
        staffUsers={formOptions.staffUsers}
        isOwnerOrAdmin={isOwnerOrAdmin}
        userRole={user.role}
      />
    </div>
  );
}

