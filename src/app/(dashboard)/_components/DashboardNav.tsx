"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logoutUser } from "../../(auth)/login/actions";
import { 
  LayoutDashboard, 
  Utensils, 
  Users, 
  LogOut, 
  ShieldCheck,
  Receipt,
  ChefHat,
  BookOpen,
  Briefcase,
  BarChart2,
  ChevronLeft,
  ChevronRight,
  User,
  FileText,
  Settings,
  Bell,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import NotificationBell from "@/components/NotificationBell";

interface DashboardNavProps {
  role: "ADMIN" | "MANAGER" | "STAFF" | "OWNER";
  userName: string;
  userAvatar?: string | null;
}

export default function DashboardNav({ role, userName, userAvatar }: DashboardNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingOut(true);
    await logoutUser();
    router.push("/login");
    router.refresh();
  };

  const navItems = [
    { name: "POS Billing", href: "/pos", icon: Utensils },
    { name: "Overview", href: "/overview", icon: LayoutDashboard },
    { name: "Invoices & Billing", href: "/management/invoices", icon: Receipt },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "My Profile", href: "/profile", icon: User },
    { name: "Data Summary", href: "/management/data-summary", icon: BarChart2 },
  ];

  if (role === "ADMIN" || role === "MANAGER" || role === "OWNER") {
    navItems.push(
      { name: "Document Generator", href: "/management/document", icon: FileText },
      { name: "Staff Directory", href: "/management/staff", icon: Users }
    );
  }

  if (role === "ADMIN" || role === "OWNER") {
    navItems.push(
      { name: "KOT History Logs", href: "/management/kots", icon: ChefHat },
      { name: "Menu Catalog", href: "/management/products", icon: BookOpen },
      { name: "Company Profile", href: "/management/company", icon: Briefcase }
    );
  }

  navItems.push({
    name: "Settings",
    href: "/management/settings",
    icon: Settings,
  });

  const SETTINGS_SUB_PATHS = [
    "/management/settings",
    "/management/taxes",
    "/management/categories",
    "/management/printers",
    "/management/branches",
    "/management/document-alerts",
  ];

  return (
    <aside
      className={`bg-zinc-950 border-r border-zinc-900 flex flex-col justify-between h-screen sticky top-0 shrink-0 transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Brand & User Block */}
      <div
        className={`flex-grow overflow-y-auto overflow-x-hidden [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${
          isCollapsed ? "px-2.5 py-4 space-y-4" : "p-4 sm:p-5 space-y-5"
        }`}
      >
        {/* Brand Logo & Collapse Toggle */}
        <div
          className={`flex border-b border-zinc-900 ${
            isCollapsed
              ? "flex-col items-center gap-2.5 pb-4"
              : "items-center justify-between gap-2 pb-4"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white border border-amber-400/40 p-1 flex items-center justify-center shadow-md shadow-amber-500/15 shrink-0 overflow-hidden">
              <Image
                src="/aarna.png"
                alt="Aarna Logo"
                width={40}
                height={40}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            {!isCollapsed && (
              <div className="animate-in fade-in duration-200 min-w-0">
                <h1 className="text-sm font-extrabold text-white uppercase tracking-wider leading-none truncate">
                  Aarna India
                </h1>
                <span className="text-[10px] text-zinc-500 mt-1 block truncate">
                  Restaurant Billing OS
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className={`text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg transition-all cursor-pointer flex items-center justify-center shrink-0 ${
              isCollapsed ? "w-10 h-7" : "p-1.5"
            }`}
            aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* User Card */}
        <div
          className={`bg-zinc-900/60 border border-zinc-800/80 rounded-xl flex items-center ${
            isCollapsed
              ? "flex-col justify-center gap-2.5 py-2.5 px-1.5"
              : "justify-between gap-2 p-2.5"
          }`}
        >
          <Link
            href="/profile"
            title={`${userName} (${role}) — My Profile`}
            className={`flex items-center min-w-0 ${
              isCollapsed ? "justify-center" : "gap-3 flex-1"
            }`}
          >
            {userAvatar ? (
              <div className="w-9 h-9 rounded-lg overflow-hidden border border-amber-500/40 shrink-0 bg-zinc-950 shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={userAvatar}
                  alt={userName}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="w-9 h-9 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-500 shrink-0 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            )}
            {!isCollapsed && (
              <div className="min-w-0 animate-in fade-in duration-200">
                <p className="text-xs font-bold text-white truncate">
                  {userName}
                </p>
                <span className="text-[9px] text-zinc-500 font-semibold tracking-wider uppercase">
                  {role}
                </span>
              </div>
            )}
          </Link>
          <div className="shrink-0">
            <NotificationBell />
          </div>
        </div>

        {/* Navigation List */}
        <nav className={isCollapsed ? "space-y-1.5" : "space-y-1.5 pt-1"}>
          {navItems.map((item) => {
            const isActive =
              item.href === "/management/settings"
                ? SETTINGS_SUB_PATHS.some(
                    (p) => pathname === p || pathname.startsWith(`${p}/`)
                  )
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.name : undefined}
                aria-label={isCollapsed ? item.name : undefined}
                className={`flex items-center rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isCollapsed
                    ? "justify-center w-11 h-11 mx-auto"
                    : "gap-3 px-4 py-3"
                } ${
                  isActive
                    ? "bg-gradient-to-r from-amber-500/15 to-orange-600/15 border border-amber-500/30 text-amber-400 font-black shadow-sm shadow-amber-500/10"
                    : "border border-transparent text-zinc-400 hover:text-white hover:bg-zinc-900/60"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!isCollapsed && (
                  <span className="animate-in fade-in duration-200 truncate">
                    {item.name}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Logout Action */}
      <div
        className={`border-t border-zinc-900 ${
          isCollapsed ? "px-2.5 py-4" : "p-4 sm:p-5"
        }`}
      >
        <form onSubmit={handleLogout}>
          <button
            type="submit"
            disabled={loggingOut}
            className={`flex items-center justify-center bg-zinc-900 hover:bg-red-950/20 border border-zinc-800 hover:border-red-900/30 text-zinc-400 hover:text-red-400 font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-50 ${
              isCollapsed ? "w-11 h-11 mx-auto" : "w-full gap-2 py-2.5 px-4"
            }`}
            title={isCollapsed ? "Logout" : undefined}
            aria-label={isCollapsed ? "Logout" : undefined}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && (
              <span className="animate-in fade-in duration-200">
                {loggingOut ? "Logging out..." : "Logout"}
              </span>
            )}
          </button>
        </form>
      </div>
    </aside>
  );
}
