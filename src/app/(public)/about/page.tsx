import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import {
  Utensils,
  Heart,
  Shield,
  Landmark,
  MapPin,
  Phone,
  Mail,
  Globe,
  ShieldCheck,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PublicAboutPage() {
  const [company, branches] = await Promise.all([
    prisma.company.findFirst(),
    prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const companyName = company?.name?.trim() || "Aarna Indian Food";
  const countryName = company?.country?.trim() || "Guyana";
  const branchNames = branches.map((b) => b.name).join(" and ");

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-14 select-none">
      {/* Page Title */}
      <div className="text-center space-y-3">
        <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest block">
          Our Heritage
        </span>
        <h1 className="text-4xl font-black text-white">About {companyName}</h1>
        <p className="text-zinc-400 text-sm max-w-xl mx-auto">
          {company?.description?.trim() ||
            `Crafting memorable dine-in, takeaway, and online dining experiences across ${
              branchNames ? `${branchNames}, ` : ""
            }${countryName}.`}
        </p>
      </div>

      {/* Story + Company Registration Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-zinc-900/40 border border-zinc-800 rounded-3xl p-8 space-y-5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Landmark className="w-5 h-5 text-amber-500" />
            <span>Our Culinary Journey in {countryName}</span>
          </h2>
          <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed">
            {companyName} brings the authentic, time-honored flavors of traditional Indian cuisine to{" "}
            {countryName}
            {branchNames ? ` through our outlets in ${branchNames}` : ""}. Rather than relying on
            commercial pre-packaged curry pastes, our kitchen prepares spice blends, marinades, and
            slow-simmered sauces fresh every day.
          </p>
          <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed">
            From smoky charcoal-kissed tandoor appetizers to rich curries and fragrant biryanis,
            every dish is cooked to order with wholesome ingredients and warm hospitality.
          </p>
        </section>

        <section className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h2 className="text-sm font-extrabold text-white uppercase tracking-wider flex items-center gap-2 border-b border-zinc-800 pb-3">
            <ShieldCheck className="w-4 h-4 text-amber-500" />
            <span>Company Details</span>
          </h2>

          <div className="space-y-3 text-xs text-zinc-300">
            <div>
              <span className="text-[10px] uppercase text-zinc-500 font-bold block">
                Registered Name
              </span>
              <span className="font-semibold text-white">{companyName}</span>
            </div>

            {company?.VATNumber && (
              <div>
                <span className="text-[10px] uppercase text-zinc-500 font-bold block">
                  VAT Registration No.
                </span>
                <span className="font-mono font-bold text-amber-400">
                  {company.VATNumber}
                </span>
              </div>
            )}

            {company && (
              <div>
                <span className="text-[10px] uppercase text-zinc-500 font-bold block">
                  Head Office
                </span>
                <span className="text-zinc-300">
                  {[company.street, company.city, company.state, company.country]
                    .filter((v) => Boolean(v && v.trim()))
                    .join(", ")}
                </span>
              </div>
            )}

            {company?.phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{company.phone}</span>
              </div>
            )}

            {company?.email && (
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="break-all">{company.email}</span>
              </div>
            )}

            {company?.website && (
              <div className="flex items-center gap-2">
                <Globe className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-400 hover:underline truncate"
                >
                  {company.website}
                </a>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Pillars Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 bg-zinc-900/20 border border-zinc-900 rounded-2xl space-y-3">
          <div className="p-2.5 bg-amber-500/10 text-amber-500 w-10 h-10 rounded-lg flex items-center justify-center border border-amber-500/20">
            <Utensils className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white">Traditional Tandoor</h3>
          <p className="text-zinc-400 text-xs leading-relaxed">
            Breads and marinated specialties are baked in high-heat clay tandoors for unmistakable
            smoky flavor.
          </p>
        </div>

        <div className="p-6 bg-zinc-900/20 border border-zinc-900 rounded-2xl space-y-3">
          <div className="p-2.5 bg-amber-500/10 text-amber-500 w-10 h-10 rounded-lg flex items-center justify-center border border-amber-500/20">
            <Heart className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white">Hospitality First</h3>
          <p className="text-zinc-400 text-xs leading-relaxed">
            We treat every guest and every order with warmth, consistency, and care.
          </p>
        </div>

        <div className="p-6 bg-zinc-900/20 border border-zinc-900 rounded-2xl space-y-3">
          <div className="p-2.5 bg-amber-500/10 text-amber-500 w-10 h-10 rounded-lg flex items-center justify-center border border-amber-500/20">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white">Fresh Daily Ingredients</h3>
          <p className="text-zinc-400 text-xs leading-relaxed">
            Carefully sourced produce, fresh herbs, and whole roasted spices prepared in hygienic
            kitchens.
          </p>
        </div>
      </section>

      {/* Active Branches Summary */}
      {branches.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Our Locations</h2>
            <Link
              href="/branches"
              className="text-xs font-bold text-amber-400 hover:text-amber-300"
            >
              View Branches →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {branches.map((branch) => (
              <div
                key={branch.id}
                className="p-5 bg-zinc-900/30 border border-zinc-800 rounded-2xl space-y-2"
              >
                <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <MapPin className="w-4 h-4 text-amber-500" />
                  <span>{branch.name}</span>
                </div>
                <p className="text-xs text-zinc-400">
                  {[branch.street, branch.city, branch.state, branch.country]
                    .filter((v) => Boolean(v && v.trim()))
                    .join(", ")}
                </p>
                {branch.phone && (
                  <p className="text-xs text-zinc-300 font-medium">{branch.phone}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
