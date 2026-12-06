"use client";

import React, { useState } from "react";
import { Search, ShoppingCart, Check, MapPin } from "lucide-react";

interface Product {
  id: string;
  name: string;
  code: string;
  price: number;
  description: string;
  category: string;
  categories?: string[];
  branchId?: string | null;
  branchName?: string | null;
  imageUrl?: string | null;
  images?: string[];
}

interface BranchOption {
  id: string;
  name: string;
}

interface PublicMenuProps {
  initialProducts: Product[];
  categories: string[];
  branches?: BranchOption[];
  currencySymbol: string;
}

export default function PublicMenu({
  initialProducts,
  categories,
  branches = [],
  currencySymbol,
}: PublicMenuProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [addedItems, setAddedItems] = useState<Record<string, boolean>>({});

  const filteredProducts = initialProducts.filter((p) => {
    const matchesCategory =
      selectedCategory === "All" ||
      p.category === selectedCategory ||
      Boolean(p.categories?.includes(selectedCategory));
    const matchesBranch =
      selectedBranch === "ALL" ||
      !p.branchId ||
      p.branchId === selectedBranch;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query) ||
      p.code.toLowerCase().includes(query);
    return matchesCategory && matchesBranch && matchesSearch;
  });

  const addToCart = (product: Product) => {
    try {
      const stored = localStorage.getItem("aarna_customer_cart");
      const cart: Array<{
        productId: string;
        name: string;
        price: number;
        quantity: number;
        category?: string;
        categories?: string[];
      }> = stored ? JSON.parse(stored) : [];

      const existingIndex = cart.findIndex(
        (item) => item.productId === product.id
      );
      if (existingIndex > -1) {
        cart[existingIndex].quantity += 1;
      } else {
        cart.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          category: product.category,
          categories: product.categories,
        });
      }

      localStorage.setItem("aarna_customer_cart", JSON.stringify(cart));
      window.dispatchEvent(new Event("aarna_cart_update"));

      setAddedItems((prev) => ({ ...prev, [product.id]: true }));
      setTimeout(() => {
        setAddedItems((prev) => ({ ...prev, [product.id]: false }));
      }, 1000);
    } catch (err) {
      console.error("Cart error:", err);
    }
  };

  return (
    <div className="space-y-8 select-none">
      {/* Search, Branch & Category Header */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-grow">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
              <Search className="w-4.5 h-4.5" />
            </span>
            <input
              type="text"
              placeholder="Search items by name, code, or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 text-xs focus:outline-none focus:border-amber-500/50"
            />
          </div>

          {branches.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                aria-label="Filter menu by branch"
                className="px-3.5 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500/50 cursor-pointer"
              >
                <option value="ALL">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} Branch
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Categories Tab Selector */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={`px-4.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === "All"
                ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/10"
                : "bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white"
            }`}
          >
            All Items
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/10"
                  : "bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Products Cards Grid */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 text-zinc-500 bg-zinc-900/10 border border-zinc-900 rounded-3xl">
          <p className="text-sm font-semibold">
            No menu items found matching your filter selection.
          </p>
          <p className="text-xs text-zinc-600 mt-1">
            Please try searching with another keyword or selecting a different category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const added = addedItems[product.id];
            const imgSrc =
              product.imageUrl || (product.images && product.images[0]) || "";
            return (
              <div
                key={product.id}
                className="bg-zinc-900/40 border border-zinc-850 hover:border-zinc-800 rounded-2xl flex flex-col justify-between overflow-hidden hover:bg-zinc-900/60 hover:shadow-xl hover:shadow-black/25 transition-all duration-300 group"
              >
                <div>
                  {imgSrc && (
                    <div className="relative w-full h-44 bg-zinc-950 overflow-hidden border-b border-zinc-850">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-2.5 right-2.5">
                        <span className="text-[9px] bg-black/80 backdrop-blur-md text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-md font-mono font-bold uppercase">
                          {product.code}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-5">
                    <div className="flex justify-between items-start gap-4">
                      <h3 className="font-extrabold text-white text-base leading-snug group-hover:text-amber-400 transition-colors">
                        {product.name}
                      </h3>
                      {!imgSrc && (
                        <span className="text-[9px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded font-mono shrink-0">
                          {product.code}
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-400 text-xs mt-2 line-clamp-3 leading-relaxed font-medium">
                      {product.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      <span className="text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded font-bold uppercase">
                        {product.category}
                      </span>
                      {product.branchName && (
                        <span className="text-[9px] bg-zinc-950 border border-zinc-800 text-zinc-400 px-2 py-0.5 rounded font-semibold">
                          {product.branchName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-zinc-850 px-5 py-4">
                  <span className="text-base font-black text-amber-500">
                    {currencySymbol}
                    {Number(product.price).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(product)}
                    className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                      added
                        ? "bg-emerald-500 text-black shadow-md shadow-emerald-500/25"
                        : "bg-amber-500 hover:bg-amber-600 text-black hover:scale-[1.03] active:scale-[0.97]"
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
