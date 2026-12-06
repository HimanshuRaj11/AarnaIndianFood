import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import {
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  ChevronRight,
  Building2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicBranchesPage() {
  const [company, branches] = await Promise.all([
    prisma.company.findFirst(),
    prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const companyName = company?.name?.trim() || "Aarna Indian Food";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-12 select-none">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest block">
          {companyName} Locations
        </span>
        <h1 className="text-4xl font-black text-white">Our Restaurant Locations</h1>
        <p className="text-zinc-400 text-sm max-w-md mx-auto">
          Visit any of our active locations in{" "}
          {company?.country?.trim() || "Guyana"} or browse our menu to place an online order.
        </p>
        {company?.VATNumber && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-300">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
            <span>VAT Registration No: {company.VATNumber}</span>
          </div>
        )}
      </div>

      {/* Grid of Branches */}
      {branches.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/20 border border-zinc-900 rounded-3xl text-zinc-500">
          <MapPin className="w-12 h-12 mx-auto opacity-30 mb-4 text-amber-500 animate-pulse" />
          <p className="text-sm font-semibold">
            Our operational branch list is currently being updated.
          </p>
          {company?.phone && (
            <p className="text-xs text-zinc-400 mt-1">
              Call us directly at {company.phone} for reservations or inquiries.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {branches.map((branch) => {
            const branchPhone = branch.phone || company?.phone || "";
            const branchEmail = branch.email || company?.email || "";
            const fullAddress = [
              branch.street,
              branch.city,
              branch.state,
              branch.country,
              branch.zipCode,
            ]
              .filter((v) => Boolean(v && v.trim()))
              .join(", ");

            return (
              <div
                key={branch.id}
                className="bg-zinc-900/40 border border-zinc-800 hover:border-amber-500/25 rounded-2xl p-6 flex flex-col justify-between group hover:bg-zinc-900/60 transition-all duration-300"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-4">
                    <div className="p-2 bg-amber-500/10 text-amber-500 rounded-lg border border-amber-500/20">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <h2 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                      {branch.name}
                    </h2>
                  </div>

                  <p className="text-zinc-300 text-xs leading-relaxed mb-6 font-medium">
                    {fullAddress}
                  </p>

                  <div className="space-y-3 border-t border-zinc-800/60 pt-5 text-xs text-zinc-400">
                    {branchPhone && (
                      <a
                        href={`tel:${branchPhone.replace(/\s+/g, "")}`}
                        className="flex items-center gap-3 hover:text-amber-400 transition-colors"
                      >
                        <Phone className="w-4 h-4 text-amber-500 shrink-0" />
                        <span>{branchPhone}</span>
                      </a>
                    )}
                    {branchEmail && (
                      <a
                        href={`mailto:${branchEmail}`}
                        className="flex items-center gap-3 hover:text-amber-400 transition-colors"
                      >
                        <Mail className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="truncate">{branchEmail}</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-850 flex items-center justify-between gap-2">
                  <span className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-wide flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span>Dine-In &amp; Online Orders</span>
                  </span>
                  <Link
                    href="/menu"
                    className="text-xs font-bold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
                  >
                    <span>Menu</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
