"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ShoppingBag,
  Menu as MenuIcon,
  X,
  Phone,
  Clock,
  ShieldCheck,
} from "lucide-react";

export interface PublicCompanyData {
  name: string;
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  email: string | null;
  phone: string;
  website: string | null;
  VATNumber: string | null;
  logoUrl: string | null;
  description: string | null;
  currencyName: string;
  currencyCode: string;
  currencySymbol: string;
}

export interface PublicBranchData {
  id: string;
  name: string;
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  phone: string;
  email: string | null;
}

interface PublicShellProps {
  company: PublicCompanyData | null;
  branches: PublicBranchData[];
  children: React.ReactNode;
}

export default function PublicShell({
  company,
  branches,
  children,
}: PublicShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const updateCartCount = () => {
      try {
        const stored = localStorage.getItem("aarna_customer_cart");
        if (stored) {
          const items = JSON.parse(stored) as Array<{ quantity?: number }>;
          const totalQty = Array.isArray(items)
            ? items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)
            : 0;
          setCartCount(totalQty);
        } else {
          setCartCount(0);
        }
      } catch {
        setCartCount(0);
      }
    };

    const timer = setTimeout(updateCartCount, 0);
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("aarna_cart_update", updateCartCount);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("aarna_cart_update", updateCartCount);
    };
  }, []);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Menu", href: "/menu" },
    { name: "Branches", href: "/branches" },
    { name: "About Us", href: "/about" },
    { name: "Contact", href: "/contact" },
  ];

  const companyName = company?.name?.trim() || "Aarna Indian Food";
  const nameWords = companyName.split(/\s+/);
  const brandPrimary = nameWords[0] || "AARNA";
  const brandSecondary =
    nameWords.slice(1).join(" ") || "INDIAN FOOD";
  const logoSrc = company?.logoUrl?.trim() || "/aarna.png";
  const primaryPhone =
    company?.phone?.trim() || branches[0]?.phone?.trim() || "";
  const primaryEmail =
    company?.email?.trim() || branches[0]?.email?.trim() || "";
  const addressLine1 = company?.street?.trim() || branches[0]?.street?.trim() || "";
  const addressLine2 = company
    ? [company.city, company.state, company.country, company.zipCode]
        .filter((v) => Boolean(v && v.trim()))
        .join(", ")
    : "";
  const companyDescription =
    company?.description?.trim() ||
    `Serving authentic Indian cuisine in ${company?.country || "Guyana"}, prepared fresh daily with hand-ground spices and traditional recipes.`;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans select-none antialiased">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-black py-1.5 px-4 text-center text-xs font-bold flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        {primaryPhone && (
          <a
            href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
            className="flex items-center gap-1 hover:underline"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call for Reservations: {primaryPhone}</span>
          </a>
        )}
        {primaryPhone && <span className="hidden sm:inline">•</span>}
        <span className="hidden sm:flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {branches.length > 0
              ? `${branches.length} Location${branches.length > 1 ? "s" : ""} in ${company?.country || "Guyana"}`
              : "Dine-In, Takeaway & Online Orders"}
          </span>
        </span>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-50 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-xl bg-white border border-amber-400/50 p-1 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform overflow-hidden">
              {logoSrc.startsWith("/") ? (
                <Image
                  src={logoSrc}
                  alt={companyName}
                  width={44}
                  height={44}
                  className="w-full h-full object-contain"
                  priority
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={logoSrc}
                  alt={companyName}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
            <div>
              <span className="text-lg font-black tracking-wider text-white uppercase block leading-none">
                {brandPrimary}
              </span>
              <span className="text-[10px] text-amber-500 font-bold uppercase tracking-widest mt-1 block">
                {brandSecondary}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm font-semibold transition-colors relative py-1 hover:text-amber-500 ${
                    active ? "text-amber-500 font-bold" : "text-zinc-400"
                  }`}
                >
                  {link.name}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500 rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Actions - Cart & Login */}
          <div className="flex items-center gap-4">
            <Link
              href="/cart"
              className="p-2.5 bg-zinc-900 border border-zinc-800 hover:border-amber-500/30 text-zinc-300 hover:text-amber-500 rounded-xl transition-all relative flex items-center justify-center"
              aria-label="View Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-black font-black text-[10px] min-w-5 h-5 rounded-full flex items-center justify-center border-2 border-zinc-950 px-1">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              href="/login"
              className="hidden sm:inline-flex py-2 px-4 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-300 font-semibold rounded-xl text-xs transition-all"
            >
              Staff Portal
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-zinc-400 hover:text-white transition-colors"
              aria-label="Toggle Mobile Menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <MenuIcon className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-zinc-900 bg-zinc-950 px-4 py-4 space-y-3 animate-in slide-in-from-top duration-200">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${
                    active
                      ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-center py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold rounded-xl text-sm border border-zinc-800"
            >
              Staff Portal
            </Link>
          </div>
        )}
      </header>

      {/* Main Page Area */}
      <main className="flex-grow">{children}</main>

      {/* Footer */}
      <footer className="bg-zinc-950 border-t border-zinc-900 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-10 border-b border-zinc-900 pb-12 mb-8">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-amber-400/50 p-1 flex items-center justify-center shadow-md overflow-hidden">
                {logoSrc.startsWith("/") ? (
                  <Image
                    src={logoSrc}
                    alt={companyName}
                    width={36}
                    height={36}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoSrc}
                    alt={companyName}
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
              <span className="text-base font-black text-white uppercase tracking-wider">
                {companyName}
              </span>
            </div>
            <p className="text-zinc-400 text-xs leading-relaxed">
              {companyDescription}
            </p>
            {company?.VATNumber && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-300">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>VAT Reg No: {company.VATNumber}</span>
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-widest mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs text-zinc-400">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="hover:text-amber-500 transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-widest mb-4">
              Head Office
            </h4>
            <ul className="space-y-2 text-xs text-zinc-400">
              {addressLine1 && <li>{addressLine1}</li>}
              {addressLine2 && <li>{addressLine2}</li>}
              {primaryEmail && (
                <li>
                  Email:{" "}
                  <a
                    href={`mailto:${primaryEmail}`}
                    className="hover:text-amber-400 transition-colors"
                  >
                    {primaryEmail}
                  </a>
                </li>
              )}
              {primaryPhone && (
                <li>
                  Phone:{" "}
                  <a
                    href={`tel:${primaryPhone.replace(/\s+/g, "")}`}
                    className="hover:text-amber-400 transition-colors"
                  >
                    {primaryPhone}
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Active Branches */}
          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-widest mb-4">
              Our Branches
            </h4>
            {branches.length === 0 ? (
              <p className="text-zinc-400 text-xs">
                Dine-in, Takeaway &amp; Online Orders
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs text-zinc-400">
                {branches.map((branch) => (
                  <li key={branch.id}>
                    <span className="text-white font-semibold block">
                      {branch.name} ({branch.city})
                    </span>
                    <span className="text-zinc-500 block">
                      {branch.phone || primaryPhone}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Bottom Banner */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-zinc-500 text-[10px]">
          <span>
            © {new Date().getFullYear()} {companyName}. All rights reserved.
          </span>
          <div className="flex gap-4">
            <Link href="/about" className="hover:text-zinc-300">
              About Us
            </Link>
            <Link href="/contact" className="hover:text-zinc-300">
              Contact Support
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
