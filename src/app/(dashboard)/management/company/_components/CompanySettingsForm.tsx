"use client";

import { useState } from "react";
import { updateCompanyDetails } from "../actions";
import { uploadFileToCloud } from "@/lib/clientUpload";
import { Loader2, CheckCircle, AlertCircle, UploadCloud } from "lucide-react";

interface CompanySettingsFormProps {
  company: any;
}

export default function CompanySettingsForm({ company }: CompanySettingsFormProps) {
  const [name, setName] = useState(company?.name || "");
  const [phone, setPhone] = useState(company?.phone || "");
  const [email, setEmail] = useState(company?.email || "");
  const [website, setWebsite] = useState(company?.website || "");
  const [gstNumber, setGstNumber] = useState(company?.VATNumber || "");
  const [logoUrl, setLogoUrl] = useState(company?.logoUrl || "");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [description, setDescription] = useState(company?.description || "");

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLogo(true);
    try {
      const url = await uploadFileToCloud(file, "company");
      setLogoUrl(url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload logo.";
      alert("Logo upload failed: " + msg);
    } finally {
      setUploadingLogo(false);
    }
  };
  
  const [street, setStreet] = useState(company?.street || "");
  const [city, setCity] = useState(company?.city || "");
  const [state, setState] = useState(company?.state || "");
  const [country, setCountry] = useState(company?.country || "");
  const [zipCode, setZipCode] = useState(company?.zipCode || "");
  
  const [currencyName, setCurrencyName] = useState(company?.currencyName || "United States Dollar");
  const [currencyCode, setCurrencyCode] = useState(company?.currencyCode || "USD");
  const [currencySymbol, setCurrencySymbol] = useState(company?.currencySymbol || "$");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    const formData = new FormData();
    formData.append("name", name);
    formData.append("phone", phone);
    formData.append("email", email);
    formData.append("website", website);
    formData.append("gstNumber", gstNumber);
    formData.append("logoUrl", logoUrl);
    formData.append("description", description);
    formData.append("street", street);
    formData.append("city", city);
    formData.append("state", state);
    formData.append("country", country);
    formData.append("zipCode", zipCode);
    formData.append("currencyName", currencyName);
    formData.append("currencyCode", currencyCode);
    formData.append("currencySymbol", currencySymbol);

    const res = await updateCompanyDetails(formData);
    if (res.success) {
      setMessage({ type: "success", text: "Company details updated successfully!" });
    } else {
      setMessage({ type: "error", text: res.error || "Failed to update details." });
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {message && (
        <div className={`p-4 border rounded-xl text-sm flex items-start gap-2.5 ${
          message.type === "success" 
            ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-300"
            : "bg-red-950/40 border-red-500/30 text-red-300"
        }`}>
          {message.type === "success" ? (
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* General Settings */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500 border-b border-zinc-800 pb-2">General Info</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Company Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Phone Number</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Website URL</label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">VAT Registration Number</label>
            <input
              type="text"
              value={gstNumber}
              onChange={(e) => setGstNumber(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Logo (URL or S3 Upload)</label>
            <div className="flex gap-2 items-center">
              <input
                type="text"
                value={logoUrl}
                placeholder="/aarna.png or S3 Image URL"
                onChange={(e) => setLogoUrl(e.target.value)}
                className="flex-1 px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
              />
              <label className="px-3.5 py-2.5 bg-zinc-850 hover:bg-zinc-800 text-xs font-bold text-amber-400 rounded-xl border border-zinc-750 cursor-pointer flex items-center gap-1.5 shrink-0 transition-colors">
                <UploadCloud className="w-4 h-4" />
                <span>{uploadingLogo ? "Uploading..." : "Upload Logo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                  className="hidden"
                />
              </label>
            </div>
            {logoUrl && (
              <div className="mt-2.5 flex items-center gap-3 p-2 bg-zinc-950/60 border border-zinc-800 rounded-xl">
                <div className="w-12 h-12 rounded-lg bg-white border border-amber-400/40 p-1 flex items-center justify-center shadow-md overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="Logo preview" className="w-full h-full object-contain" />
                </div>
                <div className="text-[11px] text-zinc-400">
                  <span className="text-zinc-200 font-semibold block">Logo Active Preview</span>
                  <span>Rendered on crisp white background for transparent assets.</span>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-300 uppercase">Description / Tagline</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
          />
        </div>
      </div>

      {/* Address */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500 border-b border-zinc-800 pb-2">Address details</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Street Address</label>
            <input
              type="text"
              required
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">City</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">State / Province</label>
            <input
              type="text"
              required
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">ZIP / Postal Code</label>
            <input
              type="text"
              required
              value={zipCode}
              onChange={(e) => setZipCode(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="md:col-span-3 space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Country</label>
            <input
              type="text"
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
        </div>
      </div>

      {/* Currency */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500 border-b border-zinc-800 pb-2">Currency & Language</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Currency Name</label>
            <input
              type="text"
              required
              value={currencyName}
              onChange={(e) => setCurrencyName(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Currency ISO Code</label>
            <input
              type="text"
              required
              placeholder="e.g. USD, INR"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 uppercase">Currency Symbol</label>
            <input
              type="text"
              required
              placeholder="e.g. $, ₹"
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className="w-full px-4.5 py-2.5 bg-zinc-950/80 border border-zinc-800 rounded-xl text-white text-sm focus:outline-none focus:border-amber-500/50 transition-all"
            />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-zinc-800 flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving settings...</span>
            </>
          ) : (
            <span>Save Settings</span>
          )}
        </button>
      </div>
    </form>
  );
}
