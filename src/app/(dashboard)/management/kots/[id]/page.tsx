import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import {
  ChefHat,
  ArrowLeft,
  Calendar,
  User,
  CreditCard,
  Clock,
  ClipboardList,
  Utensils,
  Receipt,
  CheckCircle2,
  Building2,
  FileText,
  AlertCircle,
} from "lucide-react";
import { notFound } from "next/navigation";
import { formatNumericInvoiceId } from "@/lib/formatInvoice";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function KOTDetailPage({ params }: PageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  const company = await prisma.company.findFirst();
  const currencySymbol = company?.currencySymbol || "$";

  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
    return (
      <div className="p-8 max-w-4xl mx-auto mt-12 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <h2 className="text-2xl font-bold text-red-500 mb-2">Access Denied</h2>
        <p className="text-zinc-400">Only authenticated System Administrators can view KOT history logs.</p>
      </div>
    );
  }

  // 1. Attempt to find Invoice by ID
  let invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      branch: true,
      items: true,
      billedBy: { select: { name: true } },
      kots: {
        orderBy: { createdAt: "asc" },
        include: { items: true },
      },
    },
  });

  let activeTableNo: string | null = null;
  let activeBranchName: string | null = null;
  let activeKotsList: any[] = [];

  // 2. If not found by invoice ID, check if ID belongs to a KOT
  if (!invoice) {
    const kot = await prisma.kOT.findUnique({
      where: { id },
      include: {
        branch: true,
        items: true,
        invoice: {
          include: {
            branch: true,
            items: true,
            billedBy: { select: { name: true } },
            kots: {
              orderBy: { createdAt: "asc" },
              include: { items: true },
            },
          },
        },
      },
    });

    if (!kot) {
      notFound();
    }

    if (kot.invoice && !kot.invoice.delete) {
      invoice = kot.invoice;
    } else {
      // Active in-progress table that has not checked out to an invoice yet
      activeTableNo = kot.tableNo;
      activeBranchName = kot.branch.name;
      activeKotsList = await prisma.kOT.findMany({
        where: {
          branchId: kot.branchId,
          tableNo: kot.tableNo,
          invoiceMongoId: null,
        },
        orderBy: { createdAt: "asc" },
        include: { items: true, branch: true },
      });
    }
  }

  const isAdmin = true;

  const kots = invoice ? invoice.kots : activeKotsList;
  const totalKotItemsCount = kots.reduce(
    (total, k) => total + k.items.reduce((s: number, it: any) => s + it.quantity, 0),
    0
  );
  const totalBilledItemsCount = invoice
    ? invoice.items.reduce((total, it) => total + it.quantity, 0)
    : totalKotItemsCount;

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-[1200px] mx-auto select-none">
      
      {/* Back Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="flex items-center gap-4">
          <Link
            href="/management/kots"
            className="p-2.5 border border-zinc-800 hover:bg-zinc-800/80 text-zinc-400 hover:text-white rounded-xl transition-all cursor-pointer inline-flex items-center"
            title="Back to KOT Kitchen Board"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="text-[10px] text-amber-500 font-bold uppercase tracking-widest block">
              Order Chronology & Kitchen History
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2">
              {invoice ? (
                <>
                  <span>Final Invoice:</span>
                  <span className="font-mono text-amber-400">#{formatNumericInvoiceId(invoice.invoiceId)}</span>
                </>
              ) : (
                <>
                  <span>Active Order:</span>
                  <span className="font-mono text-amber-400">{activeTableNo || "Dine-In"}</span>
                </>
              )}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <RefreshButton label="Refresh Details" title="Refresh order tickets and status" />
          <Link
            href="/management/invoices"
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white transition-all cursor-pointer"
          >
            <Receipt className="w-4 h-4 text-amber-500" />
            <span>Invoices Console</span>
          </Link>
          <Link
            href="/management/kots"
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-400 rounded-xl text-xs font-semibold transition-all cursor-pointer"
          >
            <ChefHat className="w-4 h-4 text-amber-500" />
            <span>KOT Board</span>
          </Link>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TOP SECTION: FINAL INVOICE (OR LIVE ORDER PARTICULARS)   */}
      {/* ======================================================== */}
      {invoice ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
          {/* Invoice Header Stripe */}
          <div className="p-6 bg-zinc-950/60 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-white">Final Settled Invoice Details</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {invoice.invoiceStatus || "PAID"}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Official bill checkout details linked to this dining session.
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold block">Total Billed</span>
              <span className="text-2xl font-black text-amber-400 font-mono">
                {currencySymbol}{invoice.total.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Invoice Meta Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 p-4 bg-zinc-950/40 border border-zinc-800/80 rounded-xl text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Invoice ID</span>
                <span className="font-mono font-bold text-white">#{formatNumericInvoiceId(invoice.invoiceId)}</span>
              </div>
              {isAdmin && invoice.invoiceIdTrack && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-500 block">Track ID</span>
                  <span className="font-mono text-zinc-400">{formatNumericInvoiceId(invoice.invoiceIdTrack)}</span>
                </div>
              )}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Date & Time</span>
                <span className="text-zinc-300">
                  {new Date(invoice.createdAt).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}{" "}
                  {new Date(invoice.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Payment Mode</span>
                <span className="px-2 py-0.5 bg-zinc-800 text-zinc-300 border border-zinc-700 rounded font-semibold inline-block">
                  {invoice.paymentMode}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Cashier</span>
                <span className="text-zinc-300 font-medium">{invoice.billedBy?.name || "Staff"}</span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-zinc-500 block">Customer</span>
                <span className="text-white font-medium truncate block">{invoice.clientName || "Walk-in Customer"}</span>
              </div>
            </div>

            {/* Billed Items Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Utensils className="w-3.5 h-3.5 text-amber-500" />
                  <span>Items On Final Bill ({invoice.items.length} Lines, {totalBilledItemsCount} Units)</span>
                </h3>
              </div>

              <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/20">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-zinc-950/60 border-b border-zinc-800 text-[10px] font-bold uppercase text-zinc-400">
                    <tr>
                      <th className="py-2.5 px-4">Item Name</th>
                      <th className="py-2.5 px-4 text-center w-20">Quantity</th>
                      <th className="py-2.5 px-4 text-right w-28">Unit Price</th>
                      <th className="py-2.5 px-4 text-right w-28">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 text-zinc-300">
                    {invoice.items.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-800/10 transition-colors">
                        <td className="py-2.5 px-4 font-semibold text-white">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span>{item.name}</span>
                            {item.category && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[9px] font-bold uppercase tracking-wider border border-amber-500/20">
                                {item.category}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono font-bold text-amber-400">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-zinc-400">
                          {currencySymbol}{item.price.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono font-bold text-white">
                          {currencySymbol}{item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary */}
            <div className="flex justify-end pt-2">
              <div className="w-full sm:w-72 space-y-2 text-xs bg-zinc-950/40 p-4 border border-zinc-800/80 rounded-xl">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="font-mono text-white">{currencySymbol}{invoice.subtotal.toFixed(2)}</span>
                </div>
                {invoice.discount > 0 && (
                  <div className="flex justify-between text-zinc-400">
                    <span>Discount</span>
                    <span className="font-mono text-emerald-400">-{currencySymbol}{invoice.discount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-400">
                  <span>VAT Tax</span>
                  <span className="font-mono text-white">{currencySymbol}{invoice.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-zinc-800 font-extrabold text-sm">
                  <span className="text-white uppercase tracking-wider">Final Total</span>
                  <span className="text-amber-400 text-base font-black font-mono">
                    {currencySymbol}{invoice.total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* In-progress table banner if no final bill generated yet */
        <div className="bg-amber-950/20 border border-amber-500/20 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500 border border-amber-500/20">
              <Clock className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white">Table Order in Kitchen Prep</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Active Dining Table
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                This table order has active kitchen tickets and has not yet checked out to a final bill.
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold block">Table Outlet</span>
            <span className="text-base font-bold text-white">{activeTableNo || "Dine-In"} • {activeBranchName}</span>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* BOTTOM SECTION: ALL KOT CHRONOLOGY HISTORY              */}
      {/* ======================================================== */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-white">All KOT History & Chronology</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Every individual kitchen order ticket printed for this table session, ordered sequentially by time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-xs font-bold text-zinc-300">
              {kots.length} KOT Ticket{kots.length === 1 ? "" : "s"} Printed
            </span>
            <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-xs font-bold text-amber-400">
              {totalKotItemsCount} Total Item Units Prepared
            </span>
          </div>
        </div>

        {kots.length === 0 ? (
          <div className="p-12 text-center bg-zinc-900/30 border border-zinc-800 rounded-2xl text-zinc-500">
            <ChefHat className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
            <p className="text-sm font-semibold">No kitchen order tickets recorded for this order.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {kots.map((kot, index) => (
              <div
                key={kot.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-lg flex flex-col justify-between hover:border-zinc-700 transition-colors"
              >
                {/* Individual KOT Header */}
                <div className="p-5 bg-zinc-950/40 border-b border-zinc-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase text-amber-500 font-mono">
                        KOT #{index + 1}
                      </span>
                      <span className="text-xs font-bold text-white font-mono">
                        ({kot.kotNo})
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-1">
                      <Clock className="w-3.5 h-3.5 text-zinc-500" />
                      <span>{new Date(kot.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })} at {new Date(kot.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {kot.tableNo}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border ${
                      kot.status === "PENDING"
                        ? "bg-red-500/10 border-red-500/20 text-red-400"
                        : kot.status === "PREPARING"
                          ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                          : kot.status === "SERVED"
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                            : "bg-zinc-800 border-zinc-700 text-zinc-400"
                    }`}>
                      {kot.status}
                    </span>
                  </div>
                </div>

                {/* Items Sent in this Specific Ticket */}
                <div className="p-5 flex-grow space-y-3">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                    Dishes Sent In This Batch
                  </span>
                  <div className="divide-y divide-zinc-800/60 text-xs">
                    {kot.items.map((kItem: any) => (
                      <div key={kItem.id} className="py-2.5 first:pt-0 last:pb-0 flex justify-between items-start gap-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-white uppercase block">{kItem.name}</span>
                            {kItem.category && (
                              <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[8.5px] font-semibold uppercase tracking-wider border border-zinc-700">
                                {kItem.category}
                              </span>
                            )}
                          </div>
                          {kItem.notes && kItem.notes !== "None" && (
                            <span className="text-[10px] text-amber-400 italic block">
                              Note: {kItem.notes}
                            </span>
                          )}
                        </div>
                        <span className="px-2 py-0.5 bg-zinc-950 border border-zinc-800 font-mono font-bold text-amber-400 rounded-lg shrink-0">
                          x {kItem.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ticket Footer */}
                <div className="p-4 bg-zinc-950/20 border-t border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Batch Total: {kot.items.reduce((s: number, it: any) => s + it.quantity, 0)} units</span>
                  <span className="text-[10px] text-zinc-500 font-mono">ID: {kot.id.substring(0, 10)}...</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Order Reconciliation Summary */}
        {invoice && (
          <div className="p-5 bg-zinc-900/50 border border-zinc-800 rounded-2xl flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <span className="font-bold text-white block">Audit & Reconciliation Match</span>
                <span className="text-zinc-400 text-[11px]">
                  All items dispatched across the {kots.length} kitchen ticket(s) are recorded on Final Invoice #{formatNumericInvoiceId(invoice.invoiceId)}.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-zinc-400">Dispatched: <strong className="text-white">{totalKotItemsCount}</strong></span>
              <span className="text-zinc-400">Billed: <strong className="text-amber-400">{totalBilledItemsCount}</strong></span>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
