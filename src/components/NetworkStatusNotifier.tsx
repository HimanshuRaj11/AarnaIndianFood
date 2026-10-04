"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { WifiOff, Wifi, RefreshCw, AlertTriangle, CheckCircle2, X, ChevronUp, ChevronDown } from "lucide-react";

export default function NetworkStatusNotifier() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [wasOffline, setWasOffline] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [showRestoredNotice, setShowRestoredNotice] = useState<boolean>(false);
  const restoredTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Active reachability check by pinging health endpoint
  const checkConnectivity = useCallback(async (): Promise<boolean> => {
    setIsChecking(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(`/api/health?_t=${Date.now()}`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      setIsChecking(false);
    }
  }, []);

  const handleOnline = useCallback(async () => {
    const reachable = await checkConnectivity();
    if (reachable) {
      setIsOnline(true);
      if (wasOffline) {
        setShowRestoredNotice(true);
        if (restoredTimerRef.current) clearTimeout(restoredTimerRef.current);
        restoredTimerRef.current = setTimeout(() => {
          setShowRestoredNotice(false);
          setWasOffline(false);
        }, 3500);
      }
    } else {
      setIsOnline(false);
      setWasOffline(true);
    }
  }, [checkConnectivity, wasOffline]);

  const handleOffline = useCallback(() => {
    setIsOnline(false);
    setWasOffline(true);
    setShowRestoredNotice(false);
  }, []);

  const handleManualRetry = async () => {
    const reachable = await checkConnectivity();
    if (reachable) {
      handleOnline();
    } else {
      setIsOnline(false);
      setWasOffline(true);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Initialize with current navigator status
    const initialStatus = navigator.onLine;
    setIsOnline(initialStatus);
    if (!initialStatus) {
      setWasOffline(true);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Periodic heartbeat verification every 10s when online, 4s when offline
    const interval = setInterval(async () => {
      if (!navigator.onLine) {
        setIsOnline(false);
        setWasOffline(true);
        return;
      }

      // If we are currently marked offline or suspect disconnection, verify actively
      if (!isOnline) {
        const reachable = await checkConnectivity();
        if (reachable) {
          handleOnline();
        }
      }
    }, isOnline ? 12000 : 4000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
      if (restoredTimerRef.current) clearTimeout(restoredTimerRef.current);
    };
  }, [handleOnline, handleOffline, isOnline, checkConnectivity]);

  // Don't render anything if online and not showing the restored notice
  if (isOnline && !showRestoredNotice) {
    return null;
  }

  // 1. Connection Restored Celebration Toast
  if (isOnline && showRestoredNotice) {
    return (
      <aside aria-label="Connection Status" className="fixed top-5 left-1/2 -translate-x-1/2 z-[99999] pointer-events-auto animate-in fade-in slide-in-from-top-4 duration-300">
        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-zinc-950/95 border border-emerald-500/40 text-white shadow-2xl shadow-emerald-500/20 backdrop-blur-md">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Wifi className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-emerald-400 tracking-tight">Internet Connected</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <p className="text-[11px] text-zinc-400">Back online. All features synchronized.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowRestoredNotice(false)}
            className="p-1 ml-2 text-zinc-500 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    );
  }

  // 2. Offline Minimized Top Pill Badge
  if (!isOnline && isMinimized) {
    return (
      <aside aria-label="Connection Status" className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] pointer-events-auto animate-in fade-in slide-in-from-top-2 duration-200">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-950/90 border border-red-500/40 text-red-200 shadow-xl shadow-red-950/50 hover:bg-red-900/90 hover:border-red-400 transition-all cursor-pointer backdrop-blur-md group"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
          <span className="text-[11px] font-bold tracking-wide flex items-center gap-1">
            Offline Mode <ChevronDown className="w-3 h-3 text-red-400 group-hover:translate-y-0.5 transition-transform" />
          </span>
        </button>
      </aside>
    );
  }

  // 3. Offline Full Interactive Popup Banner
  return (
    <aside aria-label="Connection Status" className="fixed top-5 left-1/2 -translate-x-1/2 z-[99999] w-[92vw] max-w-md pointer-events-auto animate-in fade-in slide-in-from-top-4 duration-300">
      <div className="relative overflow-hidden rounded-2xl bg-zinc-950/95 border-2 border-red-500/50 p-4 text-white shadow-2xl shadow-red-950/60 backdrop-blur-xl">
        {/* Glowing Ambient Gradient behind banner */}
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-red-600/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-amber-600/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-start gap-3.5">
          {/* Animated Offline Icon */}
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 shadow-inner">
              <WifiOff className="w-5 h-5 animate-pulse" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
            </span>
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-extrabold text-white tracking-tight">
                  No Internet Connection
                </h4>
                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                  Offline
                </span>
              </div>

              {/* Minimize action */}
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Minimize notification"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Your device is not connected to the internet. Orders, invoices, and cloud sync will resume once reconnected.
            </p>

            <div className="pt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-[10px] text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                <span>Auto-reconnecting...</span>
              </div>

              {/* Retry Button */}
              <button
                type="button"
                onClick={handleManualRetry}
                disabled={isChecking}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs transition-all cursor-pointer shadow-md shadow-red-950 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? "animate-spin" : ""}`} />
                <span>{isChecking ? "Checking..." : "Retry Now"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
