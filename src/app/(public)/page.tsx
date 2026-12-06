import React from "react";
import Link from "next/link";
import {
  Utensils,
  Star,
  ShieldCheck,
  MapPin,
  ChevronRight,
  Award,
  Phone,
  Mail,
} from "lucide-react";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PublicHomePage() {
  const [company, branches, featuredProducts] = await Promise.all([
    prisma.company.findFirst(),
    prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { isAvailable: true },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        branch: { select: { name: true } },
      },
    }),
  ]);

  const companyName = company?.name?.trim() || "Aarna Indian Food";
  const currencySymbol = company?.currencySymbol || "$";
  const countryName = company?.country?.trim() || "Guyana";
  const heroBadge =
    branches.length > 0
      ? `Serving ${branches.map((b) => b.name).join(" & ")} • ${countryName}`
      : `Authentic Cuisine in ${countryName}`;
  const heroDescription =
    company?.description?.trim() ||
    `Savor hand-blended spices, clay-oven tandoor specialties, and slow-cooked curries prepared fresh daily at ${companyName} in ${countryName}.`;

  return (
    <div className="space-y-20 pb-20 select-none">
      {/* Hero Section */}
      <section className="relative min-h-[560px] flex items-center justify-center bg-zinc-950 overflow-hidden border-b border-zinc-900">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(245,158,11,0.06),transparent_60%)] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-amber-500/25 to-transparent" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-10 py-16">
          <div className="inline-flex items-center gap-2 py-1 px-3.5 bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[10px] font-black uppercase tracking-widest rounded-full">
            <Award className="w-3.5 h-3.5" />
            <span>{heroBadge}</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white leading-[1.1] max-w-4xl mx-auto">
            Welcome to{" "}
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              {companyName}
            </span>
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed font-medium">
            {heroDescription}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/menu"
              className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-extrabold rounded-xl shadow-lg shadow-orange-500/10 hover:shadow-orange-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-sm"
            >
              <span>Explore Menu &amp; Order</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              href="/branches"
              className="w-full sm:w-auto px-8 py-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white font-extrabold rounded-xl text-sm transition-all flex items-center justify-center gap-2"
            >
              <MapPin className="w-4 h-4 text-amber-500" />
              <span>
                Find Our {branches.length > 0 ? `${branches.length} ` : ""}Branches
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Menu Items from Database */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto space-y-3 mb-14">
          <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest block">
            Fresh From Our Kitchen
          </span>
          <h2 className="text-3xl font-black text-white">Featured Menu Selections</h2>
          <p className="text-zinc-400 text-xs sm:text-sm">
            Live dishes currently available across {companyName}.
          </p>
        </div>

        {featuredProducts.length === 0 ? (
          <div className="text-center py-14 bg-zinc-900/30 border border-zinc-900 rounded-2xl text-zinc-400 text-sm">
            Menu items are being updated. Visit our{" "}
            <Link href="/menu" className="text-amber-400 underline font-semibold">
              Menu page
            </Link>{" "}
            or{" "}
            <Link href="/contact" className="text-amber-400 underline font-semibold">
              Contact us
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredProducts.map((dish) => {
              const imgUrl =
                dish.imageUrl || (dish.images && dish.images[0]) || null;
              const categoryLabel =
                dish.categories && dish.categories.length > 0
                  ? dish.categories[0]
                  : dish.category;

              return (
                <div
                  key={dish.id}
                  className="bg-zinc-900/40 border border-zinc-800 hover:border-amber-500/30 rounded-2xl overflow-hidden flex flex-col justify-between group hover:bg-zinc-900/60 transition-all duration-300"
                >
                  <div>
                    {imgUrl ? (
                      <div className="relative h-44 w-full bg-zinc-950 border-b border-zinc-800 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imgUrl}
                          alt={dish.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-3 right-3 text-[9px] bg-black/80 backdrop-blur-md border border-amber-500/30 text-amber-400 px-2 py-0.5 rounded font-black uppercase tracking-wider">
                          {categoryLabel}
                        </span>
                      </div>
                    ) : (
                      <div className="px-6 pt-6 flex justify-between items-start gap-4">
                        <div className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-amber-500">
                          <Utensils className="w-6 h-6" />
                        </div>
                        <span className="text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2 py-0.5 rounded font-black uppercase tracking-wider">
                          {categoryLabel}
                        </span>
                      </div>
                    )}

                    <div className="p-6 pt-5">
                      <h3 className="text-lg font-bold text-white group-hover:text-amber-400 transition-colors">
                        {dish.name}
                      </h3>
                      <p className="text-zinc-400 text-xs mt-2 leading-relaxed font-medium line-clamp-2">
                        {dish.description ||
                          "Prepared fresh to order with hand-ground spices and authentic Indian culinary craft."}
                      </p>
                      {dish.branch?.name && (
                        <span className="inline-block mt-2.5 text-[10px] text-zinc-400 bg-zinc-950 border border-zinc-800 px-2 py-0.5 rounded-md">
                          {dish.branch.name} Branch
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-4 border-t border-zinc-800/60 flex items-center justify-between">
                    <span className="text-lg font-black text-amber-500">
                      {currencySymbol}
                      {dish.price.toFixed(2)}
                    </span>
                    <Link
                      href="/menu"
                      className="text-xs font-bold text-zinc-300 hover:text-white flex items-center gap-1 group/btn"
                    >
                      <span>Order Now</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform text-amber-500" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Core Values */}
      <section className="bg-zinc-950 border-t border-b border-zinc-900 py-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-10 text-center md:text-left">
          <div className="space-y-3">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center mx-auto md:mx-0 border border-amber-500/20">
              <Utensils className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Genuine Spice Blends</h3>
            <p className="text-zinc-400 text-xs leading-relaxed font-medium">
              We roast and grind whole spices regularly to lock in rich aroma and authentic flavor.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center mx-auto md:mx-0 border border-amber-500/20">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Registered &amp; Quality Assured
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed font-medium">
              {company?.VATNumber
                ? `VAT Registered in ${countryName} (Reg. ${company.VATNumber}) with strict food hygiene standards.`
                : `Committed to clean, freshly prepared cuisine across ${countryName}.`}
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center mx-auto md:mx-0 border border-amber-500/20">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">Traditional Tandoor</h3>
            <p className="text-zinc-400 text-xs leading-relaxed font-medium">
              Fresh naan, kebabs, and signature dishes baked to perfection for dine-in and takeaway.
            </p>
          </div>
        </div>
      </section>

      {/* Branches & Direct Contact from Database */}
      {branches.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest block">
                Visit Us
              </span>
              <h2 className="text-3xl font-black text-white mt-1">
                Our Branches in {countryName}
              </h2>
            </div>
            <Link
              href="/branches"
              className="text-xs font-bold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1"
            >
              <span>View All Locations</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branches.map((branch) => {
              const branchPhone = branch.phone || company?.phone || "";
              const branchEmail = branch.email || company?.email || "";
              return (
                <div
                  key={branch.id}
                  className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 space-y-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-500">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{branch.name}</h3>
                  </div>
                  <p className="text-xs text-zinc-300">
                    {[branch.street, branch.city, branch.state, branch.country]
                      .filter((v) => Boolean(v && v.trim()))
                      .join(", ")}
                  </p>
                  <div className="flex flex-wrap gap-4 pt-2 text-xs text-zinc-400">
                    {branchPhone && (
                      <a
                        href={`tel:${branchPhone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 hover:text-amber-400 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-amber-500" />
                        <span>{branchPhone}</span>
                      </a>
                    )}
                    {branchEmail && (
                      <a
                        href={`mailto:${branchEmail}`}
                        className="inline-flex items-center gap-1.5 hover:text-amber-400 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-amber-500" />
                        <span>{branchEmail}</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <h2 className="text-3xl font-black text-white">Ready for a Feast?</h2>
        <p className="text-zinc-400 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
          Browse our full live menu or reach out directly to any of our {countryName} branches.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
          <Link
            href="/menu"
            className="w-full text-center py-3 bg-amber-500 hover:bg-amber-600 text-black font-extrabold rounded-xl transition-all text-xs"
          >
            Browse Full Menu
          </Link>
          <Link
            href="/contact"
            className="w-full text-center py-3 bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white font-extrabold rounded-xl transition-all text-xs"
          >
            Get in Touch
          </Link>
        </div>
      </section>
    </div>
  );
}
