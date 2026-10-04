"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

interface RefreshButtonProps {
  onRefresh?: () => Promise<void> | void;
  label?: string;
  showLabel?: boolean;
  className?: string;
  title?: string;
  size?: "sm" | "md";
}

export default function RefreshButton({
  onRefresh,
  label = "Refresh",
  showLabel = true,
  className = "",
  title = "Refresh data for this page",
  size = "md",
}: RefreshButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isManualLoading, setIsManualLoading] = useState(false);

  const isLoading = isPending || isManualLoading;

  const handleClick = async () => {
    if (isLoading) return;

    if (onRefresh) {
      try {
        setIsManualLoading(true);
        await onRefresh();
      } catch (err) {
        console.error("Failed to refresh page data:", err);
      } finally {
        setIsManualLoading(false);
      }
    } else {
      startTransition(() => {
        router.refresh();
      });
    }
  };

  const sizeClasses =
    size === "sm"
      ? "px-2.5 py-1.5 text-xs gap-1.5 rounded-lg"
      : "px-3.5 py-2 text-xs gap-2 rounded-xl";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isLoading}
      title={title}
      className={`inline-flex items-center font-semibold bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-700 transition-all cursor-pointer shadow-sm active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed select-none ${sizeClasses} ${className}`}
    >
      <RefreshCw
        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
          isLoading ? "animate-spin text-amber-400" : "text-amber-500"
        }`}
      />
      {showLabel && (
        <span>{isLoading ? "Refreshing..." : label}</span>
      )}
    </button>
  );
}
