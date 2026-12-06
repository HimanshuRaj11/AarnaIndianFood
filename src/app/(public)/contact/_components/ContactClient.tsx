"use client";

import React, { useState } from "react";
import {
  Send,
  Phone,
  Mail,
  MapPin,
  CheckCircle,
  Globe,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { submitContactInquiry } from "../actions";
import type {
  PublicBranchData,
  PublicCompanyData,
} from "../../_components/PublicShell";

interface ContactClientProps {
  company: PublicCompanyData | null;
  branches: PublicBranchData[];
}

export default function ContactClient({
  company,
  branches,
}: ContactClientProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const companyName = company?.name?.trim() || "Aarna Indian Food";
  const headAddress = company
    ? [
        company.street,
        company.city,
        company.state,
        company.country,
        company.zipCode,
      ]
        .filter((v) => Boolean(v && v.trim()))
        .join(", ")
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    setSubmitting(true);
    setErrorMsg(null);

    const res = await submitContactInquiry(formData);
    setSubmitting(false);

    if (!res.success) {
      setErrorMsg(
        res.error ||
          "Could not send your message automatically. Please call or email us directly."
      );
      return;
    }

    setSuccess(true);
    setFormData({ name: "", email: "", subject: "", message: "" });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-14 select-none">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="text-[10px] text-amber-500 font-extrabold uppercase tracking-widest block">
          Get In Touch
        </span>
        <h1 className="text-4xl font-black text-white">Contact {companyName}</h1>
        <p className="text-zinc-400 text-sm max-w-md mx-auto">
          Have an inquiry, table request, or catering question? Reach any of our branches directly or send us a message below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact Info (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Head Office Card */}
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-bold text-white uppercase tracking-wider">
              Head Office
            </h2>

            <div className="space-y-4 text-xs text-zinc-300">
              {headAddress && (
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-white mb-0.5">Address</h3>
                    <p className="text-zinc-400">{headAddress}</p>
                  </div>
                </div>
              )}

              {company?.phone && (
                <div className="flex items-start gap-3.5">
                  <Phone className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-white mb-0.5">Phone Line</h3>
                    <a
                      href={`tel:${company.phone.replace(/\s+/g, "")}`}
                      className="text-zinc-300 hover:text-amber-400 transition-colors"
                    >
                      {company.phone}
                    </a>
                  </div>
                </div>
              )}

              {company?.email && (
                <div className="flex items-start gap-3.5">
                  <Mail className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-white mb-0.5">Email Support</h3>
                    <a
                      href={`mailto:${company.email}`}
                      className="text-zinc-300 hover:text-amber-400 transition-colors break-all"
                    >
                      {company.email}
                    </a>
                  </div>
                </div>
              )}

              {company?.website && (
                <div className="flex items-start gap-3.5">
                  <Globe className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-white mb-0.5">Website</h3>
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-400 hover:underline break-all"
                    >
                      {company.website}
                    </a>
                  </div>
                </div>
              )}

              {company?.VATNumber && (
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-white mb-0.5">
                      VAT Registration Number
                    </h3>
                    <p className="text-amber-400 font-mono font-bold">
                      {company.VATNumber}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Branch Directory */}
          {branches.length > 0 && (
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 space-y-4">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Branch Locations ({branches.length})
              </h2>
              <div className="space-y-4">
                {branches.map((branch) => (
                  <div
                    key={branch.id}
                    className="p-3.5 bg-zinc-950/70 border border-zinc-800 rounded-xl space-y-1.5 text-xs"
                  >
                    <div className="font-bold text-amber-400">{branch.name}</div>
                    <p className="text-zinc-400">
                      {[branch.street, branch.city, branch.state, branch.country]
                        .filter((v) => Boolean(v && v.trim()))
                        .join(", ")}
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-zinc-300">
                      {branch.phone && (
                        <a
                          href={`tel:${branch.phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1 hover:text-amber-400"
                        >
                          <Phone className="w-3 h-3 text-amber-500" />
                          <span>{branch.phone}</span>
                        </a>
                      )}
                      {(branch.email || company?.email) && (
                        <a
                          href={`mailto:${branch.email || company?.email}`}
                          className="inline-flex items-center gap-1 hover:text-amber-400"
                        >
                          <Mail className="w-3 h-3 text-amber-500" />
                          <span>{branch.email || company?.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Message Form (7 cols) */}
        <div className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 select-text">
          {success ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white">Message Sent!</h3>
              <p className="text-xs text-zinc-400 max-w-sm">
                Thank you for contacting {companyName}. Our team has received your inquiry and will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSuccess(false)}
                className="py-2.5 px-6 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold rounded-xl text-xs transition-all cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-2">
                Write a Message
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="Your name"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-xs focus:outline-none focus:border-amber-500/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-xs focus:outline-none focus:border-amber-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  placeholder="e.g. Table Reservation / Catering Request"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-xs focus:outline-none focus:border-amber-500/50"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                  Message Body
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.message}
                  onChange={(e) =>
                    setFormData({ ...formData, message: e.target.value })
                  }
                  placeholder="How can we help you..."
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-600 text-xs focus:outline-none focus:border-amber-500/50 resize-none"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-extrabold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{submitting ? "Sending..." : "Submit Message"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
