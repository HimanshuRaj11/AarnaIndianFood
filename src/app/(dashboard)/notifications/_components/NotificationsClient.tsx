"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  AlertOctagon,
  AlertTriangle,
  Clock,
  Check,
  CheckCheck,
  Building2,
  FileText,
  Calendar,
  Search,
  RefreshCw,
  ArrowRight,
  Loader2,
  CheckCircle2,
  User as UserIcon,
} from "lucide-react";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: "INFO" | "WARNING" | "CRITICAL" | "EXPIRED" | string;
  daysRemaining: number;
  createdAt: string;
  branchId: string | null;
  branchName: string | null;
  documentId: string | null;
  document: {
    id: string;
    title: string;
    category: string;
    documentType: string;
    expiryDate: string;
    actionTaken: boolean;
    staffName: string | null;
  } | null;
  isRead: boolean;
}

interface NotificationsClientProps {
  initialNotifications: NotificationItem[];
  canManageAlerts: boolean;
}

type FilterTab = "ALL" | "UNREAD" | "URGENT";

export default function NotificationsClient({
  initialNotifications,
  canManageAlerts,
}: NotificationsClientProps) {
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);
  const [filter, setFilter] = useState<FilterTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const notifySidebarBadge = () => {
    window.dispatchEvent(new Event("aarna:notifications-updated"));
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const urgentCount = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.severity === "EXPIRED" ||
          n.severity === "CRITICAL" ||
          n.daysRemaining <= 10
      ).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return notifications.filter((item) => {
      if (filter === "UNREAD" && item.isRead) return false;
      if (
        filter === "URGENT" &&
        item.severity !== "EXPIRED" &&
        item.severity !== "CRITICAL" &&
        item.daysRemaining > 10
      ) {
        return false;
      }

      if (!query) return true;
      const haystack = [
        item.title,
        item.message,
        item.branchName ?? "",
        item.document?.title ?? "",
        item.document?.category ?? "",
        item.document?.documentType ?? "",
        item.document?.staffName ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [notifications, filter, searchQuery]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/notifications?limit=100", {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Failed to refresh notifications.");
      }
      const data = (await res.json()) as {
        notifications?: Array<{
          id: string;
          title: string;
          message: string;
          severity: string;
          daysRemaining: number;
          createdAt: string;
          branchId: string | null;
          branchName: string | null;
          documentId: string | null;
          document?: {
            id: string;
            title: string;
            category: string;
            documentType: string;
            expiryDate: string;
            actionTaken: boolean;
            user?: { name: string } | null;
          } | null;
          isRead: boolean;
        }>;
      };

      const mapped: NotificationItem[] = (data.notifications || []).map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        severity: n.severity,
        daysRemaining: n.daysRemaining,
        createdAt: n.createdAt,
        branchId: n.branchId,
        branchName: n.branchName,
        documentId: n.documentId,
        document: n.document
          ? {
              id: n.document.id,
              title: n.document.title,
              category: n.document.category,
              documentType: n.document.documentType,
              expiryDate: n.document.expiryDate,
              actionTaken: n.document.actionTaken,
              staffName: n.document.user?.name ?? null,
            }
          : null,
        isRead: n.isRead,
      }));

      setNotifications(mapped);
      notifySidebarBadge();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not refresh notifications."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    setMarkingId(id);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      });
      if (!res.ok) {
        throw new Error("Failed to mark notification as read.");
      }
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
      );
      notifySidebarBadge();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to mark notification as read."
      );
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/notifications/mark-all-read", {
        method: "POST",
      });
      if (!res.ok) {
        throw new Error("Failed to mark all notifications as read.");
      }
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      notifySidebarBadge();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to mark all notifications as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="border-b border-zinc-800/80 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-500 shrink-0">
            <Bell className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Notifications Center
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm mt-1">
              Compliance alerts, document expiration warnings, and branch updates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={markingAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition cursor-pointer disabled:opacity-50"
            >
              {markingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCheck className="w-3.5 h-3.5" />
              )}
              <span>Mark All Read</span>
            </button>
          )}

          {canManageAlerts && (
            <Link
              href="/management/settings?tab=document-alerts"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-amber-400 border border-amber-500/30 transition"
            >
              <span>Manage Document Alerts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
            Total Alerts
          </span>
          <span className="text-2xl font-black text-white block mt-1.5">
            {notifications.length}
          </span>
          <span className="text-[11px] text-zinc-500 block mt-0.5">
            Visible for your role &amp; branch
          </span>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
            Unread Alerts
          </span>
          <span className="text-2xl font-black text-amber-400 block mt-1.5">
            {unreadCount}
          </span>
          <span className="text-[11px] text-zinc-500 block mt-0.5">
            Requires review
          </span>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5">
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
            Critical &amp; Expired
          </span>
          <span className="text-2xl font-black text-red-400 block mt-1.5">
            {urgentCount}
          </span>
          <span className="text-[11px] text-zinc-500 block mt-0.5">
            Expiring within 10 days or overdue
          </span>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-zinc-900/70 border border-zinc-800 rounded-2xl p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === "ALL"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("UNREAD")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === "UNREAD"
                ? "bg-amber-500 text-zinc-950"
                : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("URGENT")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === "URGENT"
                ? "bg-red-500 text-white"
                : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
            }`}
          >
            Critical / Expired ({urgentCount})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts, branches, docs..."
            className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-300 font-medium">
          {errorMsg}
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-500/70 mb-3" />
            <h3 className="text-base font-bold text-white">
              {notifications.length === 0
                ? "All Clear"
                : "No Matching Notifications"}
            </h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-md">
              {notifications.length === 0
                ? "There are currently no document expiration or system alerts for your branch."
                : "Try clearing your search query or switching filter tabs."}
            </p>
          </div>
        ) : (
          filteredNotifications.map((item) => {
            const isExpired =
              item.severity === "EXPIRED" || item.daysRemaining <= 0;
            const isCritical =
              !isExpired &&
              (item.severity === "CRITICAL" || item.daysRemaining <= 10);

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 transition ${
                  item.isRead
                    ? "bg-zinc-900/50 border-zinc-800/70 opacity-80"
                    : "bg-zinc-900 border-zinc-700/80 shadow-lg shadow-black/20"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  {/* Severity Icon */}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                      isExpired
                        ? "bg-red-500/15 border-red-500/40 text-red-400"
                        : isCritical
                        ? "bg-orange-500/15 border-orange-500/40 text-orange-400"
                        : "bg-amber-500/15 border-amber-500/40 text-amber-400"
                    }`}
                  >
                    {isExpired ? (
                      <AlertOctagon className="w-5 h-5" />
                    ) : isCritical ? (
                      <AlertTriangle className="w-5 h-5" />
                    ) : (
                      <Clock className="w-5 h-5" />
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                          isExpired
                            ? "bg-red-500/15 text-red-300 border-red-500/30"
                            : isCritical
                            ? "bg-orange-500/15 text-orange-300 border-orange-500/30"
                            : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        }`}
                      >
                        {isExpired
                          ? "EXPIRED"
                          : isCritical
                          ? "CRITICAL"
                          : item.severity}
                      </span>

                      {!item.isRead && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          Unread
                        </span>
                      )}

                      <span className="text-[11px] text-zinc-500 ml-auto">
                        {new Date(item.createdAt).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    <h2
                      className={`text-sm sm:text-base font-bold mt-2 ${
                        item.isRead ? "text-zinc-300" : "text-white"
                      }`}
                    >
                      {item.title}
                    </h2>

                    <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
                      {item.message}
                    </p>

                    {/* Metadata Pills */}
                    <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px] text-zinc-400">
                      {item.branchName && (
                        <span className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                          <Building2 className="w-3.5 h-3.5 text-zinc-500" />
                          <span>{item.branchName}</span>
                        </span>
                      )}

                      {item.document && (
                        <>
                          <span className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                            <FileText className="w-3.5 h-3.5 text-zinc-500" />
                            <span>
                              {item.document.documentType.replace(/_/g, " ")}
                            </span>
                          </span>

                          <span className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                            <span>
                              Expires{" "}
                              {new Date(
                                item.document.expiryDate
                              ).toLocaleDateString()}
                            </span>
                          </span>

                          {item.document.staffName && (
                            <span className="inline-flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                              <UserIcon className="w-3.5 h-3.5 text-zinc-500" />
                              <span>{item.document.staffName}</span>
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-800/70">
                    {!item.isRead ? (
                      <button
                        type="button"
                        onClick={() => handleMarkAsRead(item.id)}
                        disabled={markingId === item.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition cursor-pointer disabled:opacity-50"
                      >
                        {markingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Mark Read</span>
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500 px-2.5 py-1">
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Read</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
