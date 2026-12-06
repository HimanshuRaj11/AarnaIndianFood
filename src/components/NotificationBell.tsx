"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell } from "lucide-react";

export default function NotificationBell() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { unreadCount?: number };
        setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
      }
    } catch (err) {
      console.error("Failed to fetch notification count:", err);
    }
  }, []);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void fetchUnreadCount();
    }, 0);

    const interval = setInterval(() => {
      void fetchUnreadCount();
    }, 60000);

    const handleUpdated = () => {
      void fetchUnreadCount();
    };
    window.addEventListener("aarna:notifications-updated", handleUpdated);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener("aarna:notifications-updated", handleUpdated);
    };
  }, [fetchUnreadCount]);

  const isActive = pathname === "/notifications" || pathname.startsWith("/notifications/");

  return (
    <Link
      href="/notifications"
      title={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
      aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"}
      className={`relative p-2 rounded-xl border transition-all cursor-pointer inline-flex items-center justify-center ${
        isActive
          ? "bg-amber-500/15 border-amber-500/50 text-amber-400"
          : "bg-zinc-900 border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-amber-400"
      }`}
    >
      <Bell className={`w-4 h-4 ${unreadCount > 0 ? "text-amber-400" : ""}`} />
      {unreadCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 px-1.5 min-w-[18px] h-[18px] bg-red-600 text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-lg border-2 border-zinc-950">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}
