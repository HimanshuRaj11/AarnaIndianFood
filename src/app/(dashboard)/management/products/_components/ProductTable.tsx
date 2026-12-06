"use client";

import { useState } from "react";
import { deleteProduct } from "../actions";
import { Trash2, ShieldAlert, Loader2, Layers, ImageIcon, X, ChevronLeft, ChevronRight } from "lucide-react";
import ProductModal from "./ProductModal";

interface Product {
  id: string;
  name: string;
  code: string;
  price: number;
  description?: string | null;
  category: string;
  categories?: string[];
  imageUrl?: string | null;
  images?: string[];
  isAvailable: boolean;
  branchId: string | null;
  branchName: string;
}

interface ProductTableProps {
  products: Product[];
  categories: string[];
  branches: Array<{ id: string; name: string }>;
  currencySymbol: string;
}

export default function ProductTable({ products, categories, branches, currencySymbol }: ProductTableProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Lightbox preview state
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete menu item "${name}"?`)) {
      return;
    }

    setDeletingId(id);
    setError(null);

    const res = await deleteProduct(id);
    if (!res.success) {
      setError(res.error || "Failed to delete product.");
      setDeletingId(null);
    } else {
      setDeletingId(null);
    }
  };

  const filteredProducts = products.filter((p) => {
    return (
      selectedCategory === "All" ||
      p.category === selectedCategory ||
      (p.categories && p.categories.includes(selectedCategory))
    );
  });

  const openLightbox = (product: Product, index: number = 0) => {
    setPreviewProduct(product);
    setActiveImageIdx(index);
  };

  return (
    <div className="w-full space-y-6 select-none animate-in fade-in duration-300">
      {error && (
        <div className="p-3.5 bg-red-950/40 border border-red-500/20 rounded-2xl text-red-200 text-xs flex items-start gap-2.5 max-w-md">
          <ShieldAlert className="w-4.5 h-4.5 shrink-0 text-red-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-zinc-900">
        <button
          onClick={() => setSelectedCategory("All")}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedCategory === "All"
              ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/10"
              : "bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white"
          }`}
        >
          All Items ({products.length})
        </button>
        {categories.map((cat) => {
          const count = products.filter(
            (p) => p.category === cat || (p.categories && p.categories.includes(cat))
          ).length;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-500/10"
                  : "bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white"
              }`}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* Cards Grid */}
      {filteredProducts.length === 0 ? (
        <div className="text-center py-20 bg-zinc-900/15 border border-zinc-800 rounded-3xl text-zinc-500 space-y-2">
          <Layers className="w-10 h-10 mx-auto text-amber-500/30" />
          <p className="text-xs font-semibold">No items registered in this category.</p>
          <p className="text-[10px] text-zinc-500">Use the Add Product button above to insert items.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProducts.map((p) => {
            const itemImages = p.images && p.images.length > 0 ? p.images : (p.imageUrl ? [p.imageUrl] : []);
            const coverImage = itemImages[0];

            return (
              <div
                key={p.id}
                className="bg-zinc-900/40 border border-zinc-850 hover:border-zinc-800 rounded-2xl flex flex-col justify-between overflow-hidden hover:bg-zinc-900/70 hover:shadow-xl hover:shadow-black/30 transition-all duration-300 group"
              >
                <div>
                  {/* Top Image Banner */}
                  <div className="relative w-full h-36 bg-zinc-950 overflow-hidden border-b border-zinc-850">
                    {coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverImage}
                        alt={p.name}
                        onClick={() => openLightbox(p, 0)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-zinc-600 bg-zinc-950/60">
                        <ImageIcon className="w-8 h-8 opacity-40 mb-1" />
                        <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">No image uploaded</span>
                      </div>
                    )}

                    {/* Code badge */}
                    <div className="absolute top-2.5 left-2.5">
                      <span className="text-[9px] bg-black/75 backdrop-blur-md text-amber-400 border border-amber-500/30 px-2 py-0.5 rounded-md font-mono font-bold uppercase tracking-wider shadow">
                        {p.code}
                      </span>
                    </div>

                    {/* Stock Status Badge */}
                    <div className="absolute top-2.5 right-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide backdrop-blur-md shadow ${
                          p.isAvailable
                            ? "bg-emerald-950/80 text-emerald-400 border border-emerald-500/30"
                            : "bg-red-950/80 text-red-400 border border-red-500/30"
                        }`}
                      >
                        {p.isAvailable ? "In Stock" : "Out"}
                      </span>
                    </div>

                    {/* Image Count badge */}
                    {itemImages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openLightbox(p, 0)}
                        className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/80 hover:bg-amber-500 hover:text-black backdrop-blur-md border border-zinc-800 text-zinc-300 text-[10px] font-bold rounded-md flex items-center gap-1 transition-colors cursor-pointer"
                        title="View photo gallery"
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>{itemImages.length} {itemImages.length === 1 ? "photo" : "photos"}</span>
                      </button>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-2">
                    <h3 className="font-extrabold text-white text-sm sm:text-base group-hover:text-amber-400 transition-colors line-clamp-1 leading-snug">
                      {p.name}
                    </h3>
                    
                    {p.description && (
                      <p className="text-zinc-400 text-xs line-clamp-2 leading-relaxed font-medium">
                        {p.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1 pt-1">
                      {(p.categories && p.categories.length > 0 ? p.categories : [p.category]).map((c) => (
                        <span
                          key={c}
                          className="px-2 py-0.5 bg-zinc-800/90 border border-zinc-700/60 text-zinc-300 text-[9px] font-bold uppercase rounded-md tracking-wider"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="p-4 border-t border-zinc-850/60 pt-3 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-base font-black text-amber-500 block">
                      {currencySymbol}{p.price}
                    </span>
                    <span className="text-[9px] text-zinc-500 font-semibold block truncate max-w-[120px]">
                      {p.branchName}
                    </span>
                  </div>

                  <div className="inline-flex items-center gap-1.5 shrink-0">
                    <ProductModal 
                      product={p} 
                      categories={categories} 
                      branches={branches} 
                      currencySymbol={currencySymbol}
                    />
                    <button
                      onClick={() => handleDelete(p.id, p.name)}
                      disabled={deletingId === p.id}
                      className="p-2 text-zinc-400 hover:text-red-400 bg-zinc-950 border border-zinc-850 hover:border-red-950/20 rounded-xl transition-all cursor-pointer inline-flex items-center"
                      title="Delete item"
                    >
                      {deletingId === p.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox / Image Preview Modal */}
      {previewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-3xl w-full p-6 space-y-4 relative shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h4 className="text-lg font-black text-white">{previewProduct.name}</h4>
                <span className="text-xs text-amber-400 font-mono font-bold uppercase">{previewProduct.code}</span>
              </div>
              <button
                onClick={() => setPreviewProduct(null)}
                className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Preview Area */}
            {(() => {
              const allImages = previewProduct.images && previewProduct.images.length > 0 
                ? previewProduct.images 
                : (previewProduct.imageUrl ? [previewProduct.imageUrl] : []);

              if (allImages.length === 0) {
                return (
                  <div className="h-64 flex items-center justify-center text-zinc-500 text-sm">
                    No images available for this product.
                  </div>
                );
              }

              const currImg = allImages[activeImageIdx] || allImages[0];

              return (
                <div className="space-y-4">
                  <div className="relative w-full h-80 sm:h-96 bg-zinc-950 rounded-2xl overflow-hidden flex items-center justify-center border border-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currImg}
                      alt={previewProduct.name}
                      className="max-w-full max-h-full object-contain"
                    />

                    {/* Navigation arrows if multiple images */}
                    {allImages.length > 1 && (
                      <>
                        <button
                          onClick={() => setActiveImageIdx((prev) => (prev > 0 ? prev - 1 : allImages.length - 1))}
                          className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-all cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => setActiveImageIdx((prev) => (prev < allImages.length - 1 ? prev + 1 : 0))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-all cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Thumbnail Row */}
                  {allImages.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                      {allImages.map((thumb, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveImageIdx(idx)}
                          className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                            idx === activeImageIdx
                              ? "border-amber-500 ring-2 ring-amber-500/20"
                              : "border-zinc-800 opacity-60 hover:opacity-100"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb}
                            alt={`Thumbnail ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
