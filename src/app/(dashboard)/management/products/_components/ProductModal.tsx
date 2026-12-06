"use client";

import { useState, useRef } from "react";
import { createProduct, updateProduct } from "../actions";
import { uploadFileToCloud } from "@/lib/clientUpload";
import { 
  Plus, 
  X, 
  Loader2, 
  AlertCircle, 
  Edit, 
  Check, 
  UploadCloud, 
  Trash2, 
  Star, 
  Image as ImageIcon,
  ExternalLink
} from "lucide-react";
import Image from "next/image";

interface BranchOption {
  id: string;
  name: string;
}

interface ProductModalProps {
  product?: any;
  categories: string[];
  branches: BranchOption[];
  currencySymbol: string;
}

export default function ProductModal({ product, categories, branches, currencySymbol }: ProductModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(product?.name || "");
  const [code, setCode] = useState(product?.code || "");
  const [price, setPrice] = useState(product?.price || 0);
  const [description, setDescription] = useState(product?.description || "");
  
  const initialCategories: string[] = product?.categories && product.categories.length > 0
    ? product.categories
    : product?.category
    ? [product.category]
    : categories[0]
    ? [categories[0]]
    : [];

  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategories);
  const [branchId, setBranchId] = useState(product?.branchId || "");
  const [isAvailable, setIsAvailable] = useState(product ? product.isAvailable : true);

  // Images state
  const initialImages: string[] = product?.images && product.images.length > 0
    ? product.images
    : product?.imageUrl
    ? [product.imageUrl]
    : [];
  const [images, setImages] = useState<string[]>(initialImages);
  const [uploading, setUploading] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat)
        ? prev.filter((c) => c !== cat)
        : [...prev, cat]
    );
  };

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = !!product;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadFileToCloud(files[i], "products");
        uploadedUrls.push(url);
      }

      if (uploadedUrls.length > 0) {
        setImages((prev) => [...prev, ...uploadedUrls]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload image(s) to Cloudflare R2.";
      setError(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAddCustomUrl = () => {
    if (!customImageUrl.trim()) return;
    const trimmed = customImageUrl.trim();
    if (!images.includes(trimmed)) {
      setImages((prev) => [...prev, trimmed]);
    }
    setCustomImageUrl("");
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetPrimary = (indexToPrimary: number) => {
    setImages((prev) => {
      const item = prev[indexToPrimary];
      const remaining = prev.filter((_, idx) => idx !== indexToPrimary);
      return [item, ...remaining];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (selectedCategories.length === 0) {
      setError("Please select at least one category.");
      setLoading(false);
      return;
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("code", code);
    formData.append("price", String(price));
    formData.append("description", description);
    formData.append("category", selectedCategories[0] || "");
    formData.append("categories", JSON.stringify(selectedCategories));
    formData.append("branchId", branchId);
    formData.append("isAvailable", String(isAvailable));
    formData.append("imageUrl", images[0] || "");
    formData.append("images", JSON.stringify(images));

    const res = isEdit ? await updateProduct(product.id, formData) : await createProduct(formData);

    if (res.success) {
      if (!isEdit) {
        setName("");
        setCode("");
        setPrice(0);
        setDescription("");
        setSelectedCategories(categories[0] ? [categories[0]] : []);
        setBranchId("");
        setImages([]);
      }
      setIsOpen(false);
    } else {
      setError(res.error || "Operation failed.");
    }
    setLoading(false);
  };

  return (
    <>
      {isEdit ? (
        <button
          onClick={() => setIsOpen(true)}
          className="p-2 text-zinc-400 hover:text-amber-500 rounded-lg hover:bg-zinc-800 transition-all cursor-pointer inline-flex items-center"
          title="Edit item"
        >
          <Edit className="w-4 h-4" />
        </button>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-orange-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 md:p-8 space-y-6 shadow-2xl relative my-auto scrollbar-thin">
            
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-xl font-black text-white">
                  {isEdit ? "Edit Menu Item" : "Create New Menu Item"}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Configure item specifications, branch limits, pricing, and images.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-red-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Product Code & Name */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-1">
                  <label className="text-xs font-semibold text-zinc-300 uppercase block">Short Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BC100"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full px-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-sm font-mono uppercase focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-zinc-300 uppercase block">Product Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Butter Chicken"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              {/* Price & Branch */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 uppercase block">Price ({currencySymbol}) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="e.g. 380"
                    value={price || ""}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-amber-500/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-zinc-300 uppercase block">Branch Bounds</label>
                  <select
                    value={branchId}
                    onChange={(e) => setBranchId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50"
                  >
                    <option value="">All Outlets (Global)</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Multi-Category Picker */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-zinc-300 uppercase block">
                    Product Categories ({selectedCategories.length} selected) *
                  </label>
                  <span className="text-[10px] text-zinc-500">Click badges to select multiple</span>
                </div>
                <div className="p-3 bg-zinc-950/80 border border-zinc-800 rounded-xl flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {categories.map((c) => {
                    const isSelected = selectedCategories.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleCategory(c)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? "bg-amber-500 text-black shadow-sm"
                            : "bg-zinc-900 border border-zinc-850 text-zinc-400 hover:text-white hover:border-zinc-700"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-black stroke-[3]" />}
                        <span>{c}</span>
                      </button>
                    );
                  })}
                </div>
                {selectedCategories.length === 0 && (
                  <p className="text-[10px] text-amber-500 font-medium">Please select at least one category.</p>
                )}
              </div>

              {/* Product Images (S3 Bucket Upload & List) */}
              <div className="space-y-3 p-4 bg-zinc-950/60 border border-zinc-800/80 rounded-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-amber-500" />
                    <label className="text-xs font-semibold text-zinc-200 uppercase tracking-wide">
                      Product Images ({images.length})
                    </label>
                  </div>
                  <span className="text-[10px] text-zinc-400">Stored in S3 bucket</span>
                </div>

                {/* Upload & External URL Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* File Upload Button */}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                      id="product-images-upload"
                      disabled={uploading}
                    />
                    <label
                      htmlFor="product-images-upload"
                      className={`w-full py-2.5 px-4 border border-dashed border-amber-500/40 hover:border-amber-500 bg-amber-500/5 hover:bg-amber-500/10 rounded-xl text-xs font-bold text-amber-400 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                        uploading ? "opacity-50 pointer-events-none" : ""
                      }`}
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                          <span>Uploading to R2...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-4 h-4 text-amber-400" />
                          <span>Upload Images (Max 2MB)</span>
                        </>
                      )}
                    </label>
                  </div>

                  {/* Add URL */}
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      placeholder="Paste image URL..."
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomUrl();
                        }
                      }}
                      className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-xs focus:outline-none focus:border-amber-500/50"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomUrl}
                      className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Image Gallery List */}
                {images.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-2">
                    {images.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className={`group relative rounded-xl overflow-hidden border ${
                          idx === 0
                            ? "border-amber-500 ring-2 ring-amber-500/20 shadow-md"
                            : "border-zinc-800 bg-zinc-900"
                        } aspect-square flex flex-col justify-between`}
                      >
                        {/* Image Preview */}
                        <div className="relative w-full h-full bg-zinc-950">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgUrl}
                            alt={`Product image ${idx + 1}`}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-300"
                          />
                        </div>

                        {/* Badges / Overlay */}
                        <div className="absolute top-1.5 left-1.5 z-10">
                          {idx === 0 ? (
                            <span className="bg-amber-500 text-black text-[9px] font-black uppercase px-2 py-0.5 rounded shadow-md flex items-center gap-1">
                              <Star className="w-2.5 h-2.5 fill-current" /> Cover
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetPrimary(idx)}
                              className="opacity-0 group-hover:opacity-100 bg-black/70 hover:bg-amber-500 hover:text-black text-zinc-300 text-[9px] font-bold px-1.5 py-0.5 rounded backdrop-blur-sm transition-all"
                              title="Set as cover image"
                            >
                              Set Cover
                            </button>
                          )}
                        </div>

                        {/* Delete Action */}
                        <div className="absolute top-1.5 right-1.5 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1 bg-red-500/90 hover:bg-red-600 text-white rounded-lg shadow transition-all cursor-pointer"
                            title="Remove image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 border border-dashed border-zinc-800 rounded-xl text-zinc-500 text-xs">
                    <ImageIcon className="w-8 h-8 mx-auto text-zinc-600 mb-1 opacity-50" />
                    <span>No images added yet. Click &quot;Upload Images&quot; above to select files.</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-zinc-300 uppercase block">Description / Tasting Notes</label>
                <textarea
                  placeholder="Ingredients, spiciness levels, portion sizes..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-amber-500/50"
                />
              </div>

              {/* Availability check */}
              {isEdit && (
                <div className="flex items-center gap-3 pt-1">
                  <input
                    type="checkbox"
                    id="prod-avail-chk"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 bg-zinc-950 border-zinc-800 text-amber-500 rounded cursor-pointer"
                  />
                  <label htmlFor="prod-avail-chk" className="text-xs font-semibold text-zinc-300 uppercase cursor-pointer select-none">
                    Item Available / In Stock
                  </label>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-4 flex gap-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-2.5 border border-zinc-800 hover:bg-zinc-800/60 text-zinc-300 hover:text-white font-semibold rounded-xl text-sm transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || uploading}
                  className="flex-1 py-2.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>{isEdit ? "Update Item" : "Create Item"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
