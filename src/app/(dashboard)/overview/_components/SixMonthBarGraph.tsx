"use client";

import React, { useState } from "react";
import { 
  BarChart3, 
  Building2, 
  DollarSign, 
  Receipt, 
  TrendingUp, 
  Layers, 
  Calendar,
  Sparkles,
  Info
} from "lucide-react";

export interface MonthlyBranchData {
  branchId: string;
  branchName: string;
  revenue: number;
  orders: number;
}

export interface MonthlyBarData {
  monthKey: string;
  shortLabel: string;
  fullLabel: string;
  totalRevenue: number;
  totalOrders: number;
  branches: MonthlyBranchData[];
}

export interface BranchOption {
  id: string;
  name: string;
}

interface SixMonthBarGraphProps {
  data: MonthlyBarData[];
  branches: BranchOption[];
  isPrivileged: boolean; // ADMIN or OWNER
  currencySymbol: string;
  activeBranchFilter?: string; // "all" or specific branchId
  onBranchFilterChange?: (branchId: string) => void;
}

// Curated colors for branches in multi-branch view
const BRANCH_COLORS = [
  {
    bg: "from-amber-500 to-orange-600",
    fill: "#f59e0b",
    border: "border-amber-500/40",
    text: "text-amber-400",
    badge: "bg-amber-500/10 border-amber-500/30 text-amber-400",
    dot: "bg-amber-500"
  },
  {
    bg: "from-cyan-500 to-blue-600",
    fill: "#06b6d4",
    border: "border-cyan-500/40",
    text: "text-cyan-400",
    badge: "bg-cyan-500/10 border-cyan-500/30 text-cyan-400",
    dot: "bg-cyan-500"
  },
  {
    bg: "from-emerald-500 to-teal-600",
    fill: "#10b981",
    border: "border-emerald-500/40",
    text: "text-emerald-400",
    badge: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
    dot: "bg-emerald-500"
  },
  {
    bg: "from-purple-500 to-indigo-600",
    fill: "#a855f7",
    border: "border-purple-500/40",
    text: "text-purple-400",
    badge: "bg-purple-500/10 border-purple-500/30 text-purple-400",
    dot: "bg-purple-500"
  }
];

export default function SixMonthBarGraph({
  data,
  branches,
  isPrivileged,
  currencySymbol,
  activeBranchFilter = "all",
  onBranchFilterChange
}: SixMonthBarGraphProps) {
  const [selectedBranch, setSelectedBranch] = useState<string>(activeBranchFilter);
  const [metric, setMetric] = useState<"revenue" | "orders">("revenue");
  const [hoveredMonth, setHoveredMonth] = useState<MonthlyBarData | null>(null);
  const [hoveredBranchIndex, setHoveredBranchIndex] = useState<number | null>(null);

  const handleBranchChange = (newBranchId: string) => {
    setSelectedBranch(newBranchId);
    if (onBranchFilterChange) {
      onBranchFilterChange(newBranchId);
    }
  };

  // Determine which branches are being displayed based on filter
  const isAllBranches = isPrivileged && selectedBranch === "all";
  const displayedBranches = isAllBranches 
    ? branches 
    : branches.filter((b) => b.id === selectedBranch);

  // Compute maximum value for scaling the bar heights
  const maxVal = Math.max(
    ...data.flatMap((m) => {
      if (isAllBranches) {
        return m.branches.map((b) => (metric === "revenue" ? b.revenue : b.orders));
      }
      const matched = m.branches.find((b) => b.branchId === selectedBranch);
      return [matched ? (metric === "revenue" ? matched.revenue : matched.orders) : 0];
    }),
    metric === "revenue" ? 500 : 5 // Sensible minimum ceiling
  );

  // Total summary numbers across the 6 months
  const totalPeriodRevenue = data.reduce((sum, m) => {
    if (isAllBranches) return sum + m.totalRevenue;
    const b = m.branches.find((item) => item.branchId === selectedBranch);
    return sum + (b ? b.revenue : 0);
  }, 0);

  const totalPeriodOrders = data.reduce((sum, m) => {
    if (isAllBranches) return sum + m.totalOrders;
    const b = m.branches.find((item) => item.branchId === selectedBranch);
    return sum + (b ? b.orders : 0);
  }, 0);

  // Find the highest volume month
  const peakMonth = [...data].sort((a, b) => {
    const valA = isAllBranches 
      ? a.totalRevenue 
      : (a.branches.find((it) => it.branchId === selectedBranch)?.revenue || 0);
    const valB = isAllBranches 
      ? b.totalRevenue 
      : (b.branches.find((it) => it.branchId === selectedBranch)?.revenue || 0);
    return valB - valA;
  })[0];

  const peakVal = peakMonth 
    ? (isAllBranches 
        ? peakMonth.totalRevenue 
        : (peakMonth.branches.find((it) => it.branchId === selectedBranch)?.revenue || 0))
    : 0;

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5 shadow-xl relative">
      
      {/* Background ambient glow isolated in an overflow-hidden wrapper */}
      <div className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl -mr-48 -mt-48" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl -ml-48 -mb-48" />
      </div>

      {/* Top Header & Interactive Filter Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5 relative z-10">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              Last 6 Months Performance
            </h3>
            {isPrivileged && (
              <span className="px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-purple-500/15 border border-purple-500/30 text-purple-300">
                Multi-Branch View
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">
            {isPrivileged 
              ? "Comprehensive multi-branch monthly revenue & invoice velocity analysis."
              : "Historical monthly revenue and invoice metrics for your assigned branch."}
          </p>
        </div>

        {/* Toolbar: Branch Selection (Admin/Owner) & Metric Toggle */}
        <div className="flex items-center gap-2.5 flex-wrap">
          
          {/* Branch Filter Tabs (ADMIN / OWNER ONLY) */}
          {isPrivileged && branches.length > 0 && (
            <div className="flex items-center bg-zinc-950 p-1 border border-zinc-800 rounded-xl">
              <button
                type="button"
                onClick={() => handleBranchChange("all")}
                className={`px-2.5 py-1 text-[9.5px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedBranch === "all"
                    ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-amber-500/10"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>Both Branches</span>
              </button>

              {branches.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleBranchChange(b.id)}
                  className={`px-2.5 py-1 text-[9.5px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedBranch === b.id
                      ? "bg-zinc-800 border border-zinc-700 text-white shadow-sm"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${BRANCH_COLORS[idx % BRANCH_COLORS.length].dot}`} />
                  <span>{b.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Metric Toggle: Revenue ($) vs Orders (#) */}
          <div className="flex items-center bg-zinc-950 p-1 border border-zinc-800 rounded-xl">
            <button
              type="button"
              onClick={() => setMetric("revenue")}
              className={`px-2.5 py-1 text-[9.5px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                metric === "revenue"
                  ? "bg-amber-500 text-black shadow-md shadow-amber-500/10"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <DollarSign className="w-3 h-3" />
              <span>Revenue</span>
            </button>
            <button
              type="button"
              onClick={() => setMetric("orders")}
              className={`px-2.5 py-1 text-[9.5px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                metric === "orders"
                  ? "bg-amber-500 text-black shadow-md shadow-amber-500/10"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Receipt className="w-3 h-3" />
              <span>Bills</span>
            </button>
          </div>

        </div>
      </div>

      {/* Dynamic Inspection / Active Month Breakdown Banner */}
      <div className="min-h-[46px] px-4 py-2 rounded-xl bg-zinc-950/70 border border-zinc-800/90 flex items-center justify-between flex-wrap gap-2.5 relative z-10 transition-all">
        {hoveredMonth ? (
          <div className="flex items-center justify-between w-full flex-wrap gap-2 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span className="text-xs font-black text-white">{hoveredMonth.fullLabel}</span>
              <span className="text-[10.5px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                {metric === "revenue"
                  ? `${currencySymbol}${
                      (isAllBranches 
                        ? hoveredMonth.totalRevenue 
                        : (hoveredMonth.branches.find((b) => b.branchId === selectedBranch)?.revenue || 0)
                      ).toLocaleString()
                    }`
                  : `${
                      isAllBranches 
                        ? hoveredMonth.totalOrders 
                        : (hoveredMonth.branches.find((b) => b.branchId === selectedBranch)?.orders || 0)
                    } bills`}
              </span>
            </div>
            
            <div className="flex items-center gap-4 flex-wrap text-xs">
              {(isAllBranches 
                ? hoveredMonth.branches 
                : hoveredMonth.branches.filter((b) => b.branchId === selectedBranch)
              ).map((b, idx) => {
                const color = BRANCH_COLORS[idx % BRANCH_COLORS.length];
                return (
                  <div key={b.branchId} className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${color.dot}`} />
                    <span className="text-zinc-400 text-[11px] font-semibold">{b.branchName}:</span>
                    <span className="font-mono font-bold text-white text-[11px]">
                      {metric === "revenue" ? `${currencySymbol}${b.revenue.toLocaleString()}` : `${b.orders} bills`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full flex-wrap gap-2 text-zinc-500 text-[11px]">
            <div className="flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-amber-500/60 shrink-0" />
              <span>Hover over any month column to inspect breakdown details</span>
            </div>
            {isAllBranches && branches.length > 1 && (
              <div className="flex items-center gap-4 text-[10px]">
                <span className="font-bold text-zinc-500 uppercase text-[9px] tracking-wider">Branch Legend:</span>
                {branches.map((b, idx) => {
                  const color = BRANCH_COLORS[idx % BRANCH_COLORS.length];
                  return (
                    <div key={b.id} className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-sm ${color.dot}`} />
                      <span className="font-bold text-zinc-300">{b.name}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bar Chart Visualization Canvas */}
      <div className="relative pt-6 pb-2">
        
        {/* Background Horizontal Gridlines */}
        <div className="absolute inset-x-0 top-6 bottom-10 flex flex-col justify-between pointer-events-none opacity-40">
          {[1, 0.75, 0.5, 0.25, 0].map((ratio) => (
            <div key={ratio} className="flex items-center w-full">
              <span className="text-[8px] font-mono text-zinc-650 w-12 text-right pr-2 shrink-0 select-none">
                {metric === "revenue" 
                  ? `${currencySymbol}${Math.round((maxVal * ratio) / 1000)}k` 
                  : Math.round(maxVal * ratio)}
              </span>
              <div className="w-full border-b border-zinc-800/80 border-dashed" />
            </div>
          ))}
        </div>

        {/* Month Columns Grid */}
        <div className="relative pl-12 h-64 flex items-end justify-between gap-2 sm:gap-4 z-10">
          {data.map((month, monthIndex) => {
            const isHovered = hoveredMonth?.monthKey === month.monthKey;
            
            // Gather the branch bar items for this month
            const monthBranchBars = isAllBranches 
              ? month.branches 
              : month.branches.filter((b) => b.branchId === selectedBranch);

            const monthTotalRevenue = isAllBranches
              ? month.totalRevenue
              : (month.branches.find((b) => b.branchId === selectedBranch)?.revenue || 0);

            const monthTotalOrders = isAllBranches
              ? month.totalOrders
              : (month.branches.find((b) => b.branchId === selectedBranch)?.orders || 0);

            // Boundary positioning logic: prevents tooltip clipping
            // Columns 4 & 5 (Sep, Oct) anchor to the right so tooltip extends leftwards
            // Columns 0 & 1 (May, Jun) anchor to the left so tooltip extends rightwards
            // Columns 2 & 3 (Jul, Aug) center horizontally
            const isRightSide = monthIndex >= 4;
            const isLeftSide = monthIndex <= 1;
            const tooltipPosClass = isRightSide
              ? "right-0 translate-x-0"
              : isLeftSide
              ? "left-0 translate-x-0"
              : "left-1/2 -translate-x-1/2";

            return (
              <div 
                key={month.monthKey}
                onMouseEnter={() => setHoveredMonth(month)}
                onMouseLeave={() => {
                  setHoveredMonth(null);
                  setHoveredBranchIndex(null);
                }}
                className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
              >
                {/* Subtle highlight pillar for hovered month */}
                <div className={`absolute inset-x-0 bottom-0 top-0 rounded-xl transition-all duration-200 pointer-events-none ${
                  isHovered ? "bg-amber-500/[0.04] border border-amber-500/20" : ""
                }`} />
                
                {/* Floating Tooltip when hovered */}
                {isHovered && (
                  <div className={`absolute bottom-full mb-2.5 z-40 w-56 p-3 bg-zinc-950/95 border border-amber-500/40 rounded-xl shadow-2xl backdrop-blur-md pointer-events-none text-left transition-all ${tooltipPosClass}`}>
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-1.5 mb-2">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-amber-500" />
                        <span className="text-[11px] font-black text-white">{month.fullLabel}</span>
                      </div>
                      <span className="text-[9px] font-mono text-amber-400 font-bold">
                        {metric === "revenue" ? `${currencySymbol}${monthTotalRevenue.toLocaleString()}` : `${monthTotalOrders} bills`}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {monthBranchBars.map((b, bIdx) => {
                        const color = BRANCH_COLORS[bIdx % BRANCH_COLORS.length];
                        return (
                          <div key={b.branchId} className="flex items-center justify-between text-[10px]">
                            <div className="flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />
                              <span className="text-zinc-300 font-semibold">{b.branchName}</span>
                            </div>
                            <span className="font-mono font-bold text-white">
                              {metric === "revenue" ? `${currencySymbol}${b.revenue.toLocaleString()}` : `${b.orders} bills`}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {isAllBranches && monthBranchBars.length > 1 && (
                      <div className="border-t border-zinc-800/80 pt-1.5 mt-2 flex justify-between text-[9.5px]">
                        <span className="text-zinc-500 uppercase font-black">All Outlets</span>
                        <span className="font-mono font-black text-amber-400">
                          {currencySymbol}{monthTotalRevenue.toLocaleString()} • {monthTotalOrders} bills
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Bars Area (height: 200px) */}
                <div className="w-full flex items-end justify-center gap-1 sm:gap-2 h-52 px-1 z-10">
                  {monthBranchBars.map((b, bIdx) => {
                    const barVal = metric === "revenue" ? b.revenue : b.orders;
                    const heightPercent = maxVal > 0 ? Math.max((barVal / maxVal) * 100, 2) : 2;
                    const color = BRANCH_COLORS[bIdx % BRANCH_COLORS.length];

                    return (
                      <div
                        key={b.branchId}
                        onMouseEnter={() => setHoveredBranchIndex(bIdx)}
                        className={`relative rounded-t-md transition-all duration-300 flex-1 max-w-[28px] ${
                          barVal > 0 
                            ? `bg-gradient-to-t ${color.bg} shadow-md hover:brightness-125` 
                            : "bg-zinc-800/40 border-t border-zinc-700/40"
                        } ${isHovered ? "ring-1 ring-white/30" : ""}`}
                        style={{ height: `${heightPercent}%` }}
                      >
                        {/* Value label on top of bar if active */}
                        {barVal > 0 && (
                          <div className="absolute -top-5 inset-x-0 text-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                            <span className="text-[7.5px] font-black font-mono text-zinc-300 bg-zinc-950 px-1 py-0.2 rounded border border-zinc-800 whitespace-nowrap">
                              {metric === "revenue" ? `${Math.round(barVal / 1000)}k` : barVal}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* X-Axis Month Label */}
                <div className="h-8 flex flex-col items-center justify-center border-t border-zinc-800 w-full pt-1.5 transition-colors z-10">
                  <span className={`text-[10px] font-black uppercase tracking-wider ${
                    isHovered ? "text-amber-400 font-extrabold scale-110" : "text-zinc-400"
                  } transition-all`}>
                    {month.shortLabel}
                  </span>
                  <span className="text-[7.5px] font-mono text-zinc-650">
                    {month.monthKey.slice(0, 4)}
                  </span>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* Metric Breakdown Cards below chart */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-zinc-800/80">
        
        {/* Total 6-Month Gross */}
        <div className="bg-zinc-950/60 border border-zinc-850 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-450 block">6-Month Volume</span>
            <div className="text-base font-black text-white font-mono">
              {currencySymbol}{totalPeriodRevenue.toLocaleString()}
            </div>
            <span className="text-[9px] text-zinc-500 font-medium">Accumulated revenue</span>
          </div>
          <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500 border border-amber-500/20">
            <DollarSign className="w-4 h-4" />
          </div>
        </div>

        {/* Total 6-Month Invoices */}
        <div className="bg-zinc-950/60 border border-zinc-850 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-450 block">Total Completed Bills</span>
            <div className="text-base font-black text-white font-mono">
              {totalPeriodOrders} transactions
            </div>
            <span className="text-[9px] text-zinc-500 font-medium">Over last 6 calendar cycles</span>
          </div>
          <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-400 border border-cyan-500/20">
            <Receipt className="w-4 h-4" />
          </div>
        </div>

        {/* Peak Record Month */}
        <div className="bg-zinc-950/60 border border-zinc-850 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-450 block">Peak Performance Month</span>
            <div className="text-base font-black text-amber-400 font-mono">
              {peakMonth ? peakMonth.fullLabel : "N/A"}
            </div>
            <span className="text-[9px] text-zinc-500 font-medium">
              {peakVal > 0 ? `${currencySymbol}${peakVal.toLocaleString()} peak` : "No sales record"}
            </span>
          </div>
          <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400 border border-emerald-500/20">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>

      </div>

    </div>
  );
}
