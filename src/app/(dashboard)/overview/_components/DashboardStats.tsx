"use client";

import { 
  TrendingUp, 
  Receipt, 
  DollarSign, 
  ChefHat,
  ArrowRight,
  Clock,
  Sparkles,
  ShoppingBag,
  Building2,
  Layers
} from "lucide-react";
import RefreshButton from "@/app/(dashboard)/_components/RefreshButton";
import SixMonthBarGraph, { MonthlyBarData, BranchOption } from "./SixMonthBarGraph";
import { useRouter } from "next/navigation";

interface RecentInvoice {
  id: string;
  invoiceNo: string;
  total: number;
  paymentMode: string;
  itemsCount: number;
  createdAt: string;
}

interface ActiveKOT {
  id: string;
  kotNo: string;
  tableNo: string;
  itemsCount: number;
  status: string;
  createdAt: string;
}

interface CategorySale {
  category: string;
  value: number;
}

interface DashboardStatsProps {
  stats: {
    totalRevenue: number;
    totalOrders: number;
    avgOrderValue: number;
    activeKOTs: number;
  };
  recentInvoices: RecentInvoice[];
  activeKOTsList: ActiveKOT[];
  categorySales: CategorySale[];
  branchName: string;
  currencySymbol: string;
  isPrivileged: boolean;
  branches: BranchOption[];
  monthlyBarData: MonthlyBarData[];
  selectedBranchId: string;
}

export default function DashboardStats({
  stats,
  recentInvoices,
  activeKOTsList,
  categorySales,
  branchName,
  currencySymbol,
  isPrivileged,
  branches,
  monthlyBarData,
  selectedBranchId
}: DashboardStatsProps) {
  const router = useRouter();

  // Calculate max sales value for relative SVG progress bars
  const maxSaleValue = categorySales.reduce((max, item) => Math.max(max, item.value), 1);

  const handleBranchSwitch = (targetBranchId: string) => {
    if (targetBranchId === "all") {
      router.push("/overview?branchId=all");
    } else {
      router.push(`/overview?branchId=${targetBranchId}`);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-7xl mx-auto select-none">
      
      {/* Banner / Title Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div>
          <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs uppercase tracking-widest mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Operational Console</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">{branchName}</h1>
            {isPrivileged && (
              <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/10 border border-amber-500/20 text-amber-400">
                Executive Access
              </span>
            )}
          </div>
          <p className="text-zinc-400 text-sm mt-1">Real-time metrics, kitchen status, and billing logs.</p>
        </div>

        {/* Header Action Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          
          {/* Branch Switcher Tabs (ADMIN & OWNER ONLY) */}
          {isPrivileged && branches.length > 0 && (
            <div className="flex items-center bg-zinc-950 p-1 border border-zinc-800 rounded-xl shadow-inner">
              <button
                type="button"
                onClick={() => handleBranchSwitch("all")}
                className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedBranchId === "all"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/15"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Both Branches</span>
              </button>

              {branches.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleBranchSwitch(b.id)}
                  className={`px-3 py-1.5 text-xs font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedBranchId === b.id
                      ? "bg-zinc-800 border border-zinc-700 text-white shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 text-amber-500" />
                  <span>{b.name}</span>
                </button>
              ))}
            </div>
          )}

          <RefreshButton label="Refresh Metrics" title="Refresh operational metrics and recent invoices" />
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Total Revenue */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 relative overflow-hidden group hover:border-amber-500/20 transition-all shadow-lg">
          <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-amber-500 group-hover:scale-110 transition-transform">
            <DollarSign className="w-24 h-24" />
          </div>
          <div className="flex items-center gap-3 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span>Gross Revenue</span>
          </div>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-2xl font-black text-white">{currencySymbol}{stats.totalRevenue.toLocaleString()}</span>
          </div>
          <div className="mt-2 text-[10px] text-zinc-500">Accumulated completed sales</div>
        </div>

        {/* Total Orders */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 relative overflow-hidden group hover:border-amber-500/20 transition-all shadow-lg">
          <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-amber-500 group-hover:scale-110 transition-transform">
            <Receipt className="w-24 h-24" />
          </div>
          <div className="flex items-center gap-3 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span>Total Bills</span>
          </div>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-2xl font-black text-white">{stats.totalOrders}</span>
          </div>
          <div className="mt-2 text-[10px] text-zinc-500">Finalized transactions</div>
        </div>

        {/* Average Bill Value */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 relative overflow-hidden group hover:border-amber-500/20 transition-all shadow-lg">
          <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-amber-500 group-hover:scale-110 transition-transform">
            <DollarSign className="w-24 h-24" />
          </div>
          <div className="flex items-center gap-3 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <DollarSign className="w-4 h-4" />
            </div>
            <span>Average Ticket</span>
          </div>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-2xl font-black text-white">{currencySymbol}{Math.round(stats.avgOrderValue).toLocaleString()}</span>
          </div>
          <div className="mt-2 text-[10px] text-zinc-500">Average billing size per check</div>
        </div>

        {/* Active KOTs */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 relative overflow-hidden group hover:border-amber-500/20 transition-all shadow-lg">
          <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-amber-500 group-hover:scale-110 transition-transform">
            <ChefHat className="w-24 h-24" />
          </div>
          <div className="flex items-center gap-3 text-zinc-400 text-xs font-bold uppercase tracking-wider">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
              <ChefHat className="w-4 h-4" />
            </div>
            <span>Active KOTs</span>
          </div>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-2xl font-black text-white">{stats.activeKOTs}</span>
          </div>
          <div className="mt-2 text-[10px] text-zinc-500">Orders in prep/pending status</div>
        </div>

      </div>

      {/* Grid: Charts & Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Charts & Tables (7 cols) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          
          {/* Last 6 Months Bar Graph */}
          <SixMonthBarGraph
            data={monthlyBarData}
            branches={branches}
            isPrivileged={isPrivileged}
            currencySymbol={currencySymbol}
            activeBranchFilter={selectedBranchId}
            onBranchFilterChange={handleBranchSwitch}
          />

          {/* Recent Invoices Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-zinc-950/40 border-b border-zinc-800/80 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Recent Invoices</h3>
              <ArrowRight className="w-4 h-4 text-zinc-500" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-zinc-300">
                <thead className="bg-zinc-950/40 text-[10px] font-bold uppercase text-zinc-500 border-b border-zinc-800">
                  <tr>
                    <th className="px-6 py-3">Invoice No</th>
                    <th className="px-6 py-3">Items Count</th>
                    <th className="px-6 py-3">Method</th>
                    <th className="px-6 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/40">
                  {recentInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-zinc-500">
                        No transactions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    recentInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-zinc-800/20 transition-colors">
                        <td className="px-6 py-3.5 font-bold text-white">{inv.invoiceNo}</td>
                        <td className="px-6 py-3.5 text-zinc-400">{inv.itemsCount} items</td>
                        <td className="px-6 py-3.5">
                          <span className="px-2 py-0.5 bg-zinc-800 text-[10px] rounded font-semibold text-zinc-300 border border-zinc-700">
                            {inv.paymentMode}
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right font-bold text-amber-500">{currencySymbol}{inv.total.toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Kitchen Tickets (KOT) Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-zinc-950/40 border-b border-zinc-800/80 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Pending Kitchen Order Tickets</h3>
              <ChefHat className="w-4 h-4 text-zinc-500" />
            </div>
            <div className="divide-y divide-zinc-800/60 p-4 space-y-3">
              {activeKOTsList.length === 0 ? (
                <div className="py-8 text-center text-zinc-500 text-xs">
                  All active tickets have been served. Kitchen is clear!
                </div>
              ) : (
                activeKOTsList.map((kot) => (
                  <div key={kot.id} className="flex items-center justify-between py-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{kot.kotNo}</span>
                        <span className="text-xs bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded font-mono font-bold">
                          {kot.tableNo}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-zinc-500 text-[10px]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{new Date(kot.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span>•</span>
                        <span>{kot.itemsCount} items total</span>
                      </div>
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 uppercase tracking-wide">
                        {kot.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Side: Category Breakdown Charts (5 cols) */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6 shadow-xl">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Category Contribution</h3>
              <p className="text-[10px] text-zinc-500 mt-0.5">Contribution based on item quantities sold.</p>
            </div>
            
            <div className="space-y-4">
              {categorySales.length === 0 ? (
                <div className="py-12 text-center text-zinc-500 text-xs">
                  No sales data found to generate graph.
                </div>
              ) : (
                categorySales.map((item, idx) => {
                  const percentage = Math.round((item.value / maxSaleValue) * 100);
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-zinc-300">{item.category}</span>
                        <span className="text-amber-500 font-extrabold">{item.value} units</span>
                      </div>
                      <div className="w-full bg-zinc-950 rounded-full h-2 overflow-hidden border border-zinc-900">
                        <div 
                          className="bg-gradient-to-r from-amber-500 to-orange-600 h-full rounded-full transition-all duration-500" 
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
