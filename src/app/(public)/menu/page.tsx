import React from "react";
import prisma from "@/lib/prisma";
import PublicMenu from "./_components/PublicMenu";

export const dynamic = "force-dynamic";

export default async function PublicMenuPage() {
  const [categoriesDb, productsDb, branchesDb, company] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { isAvailable: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      include: {
        branch: { select: { id: true, name: true } },
      },
    }),
    prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.company.findFirst(),
  ]);

  const categorySet = new Set<string>(categoriesDb.map((c) => c.name));
  const products = productsDb.map((p) => {
    const itemCategories =
      p.categories && p.categories.length > 0
        ? p.categories
        : p.category
        ? [p.category]
        : [];
    for (const c of itemCategories) {
      if (c) categorySet.add(c);
    }

    return {
      id: p.id,
      name: p.name,
      code: p.code,
      price: p.price,
      description:
        p.description ||
        "Freshly cooked to order with hand-ground spices and authentic recipes.",
      category: itemCategories[0] || p.category,
      categories: itemCategories,
      branchId: p.branchId,
      branchName: p.branch?.name || null,
      imageUrl: p.imageUrl || (p.images && p.images[0]) || null,
      images:
        p.images && p.images.length > 0
          ? p.images
          : p.imageUrl
          ? [p.imageUrl]
          : [],
    };
  });

  const categories = Array.from(categorySet).sort((a, b) => a.localeCompare(b));
  const currencySymbol = company?.currencySymbol || "$";
  const companyName = company?.name?.trim() || "Aarna Indian Food";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
      <div className="text-center space-y-3">
        <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest block">
          {companyName} &bull; Live Menu
        </span>
        <h1 className="text-4xl font-black text-white">Our Food Menu</h1>
        <p className="text-zinc-400 text-sm max-w-md mx-auto">
          Explore our live selection of appetizers, tandoori specialties, curries, biryanis, and desserts.
        </p>
      </div>

      <PublicMenu
        initialProducts={products}
        categories={categories}
        branches={branchesDb}
        currencySymbol={currencySymbol}
      />
    </div>
  );
}
