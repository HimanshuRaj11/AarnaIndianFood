"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserCog,
  KeyRound,
  MailCheck,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Send,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  updatePersonalProfile,
  requestPasswordChangeOtp,
  verifyOtpAndChangePassword,
} from "../actions";

interface ProfileEditPanelsProps {
  initialName: string;
  initialPhone: string | null;
  email: string;
}

export default function ProfileEditPanels({
  initialName,
  initialPhone,
  email,
}: ProfileEditPanelsProps) {
  const router = useRouter();

  // Personal Details State
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // OTP Password Change State
  const [otpRequested, setOtpRequested] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleSavePersonalDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);

    const res = await updatePersonalProfile({ name, phone });
    setSavingProfile(false);

    if (!res.success) {
      setProfileFeedback({
        type: "error",
        message: res.error || "Could not update personal details.",
      });
      return;
    }

    setProfileFeedback({
      type: "success",
      message: "Personal details updated successfully.",
    });
    router.refresh();
  };

  const handleSendOtp = async () => {
    setSendingOtp(true);
    setPasswordFeedback(null);

    const res = await requestPasswordChangeOtp();
    setSendingOtp(false);

    if (!res.success) {
      if (
        "retryAfterSeconds" in res &&
        typeof res.retryAfterSeconds === "number"
      ) {
        setResendCooldown(res.retryAfterSeconds);
        setOtpRequested(true);
      }
      setPasswordFeedback({
        type: "error",
        message: res.error || "Failed to send verification code.",
      });
      return;
    }

    setOtpRequested(true);
    setMaskedEmail(res.maskedEmail ?? email);
    setResendCooldown(60);
    setOtpCode("");
    setPasswordFeedback({
      type: "success",
      message: `Verification OTP sent to ${res.maskedEmail ?? email}. Expires in ${res.expiresMinutes ?? 10} minutes.`,
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingPassword(true);
    setPasswordFeedback(null);

    const res = await verifyOtpAndChangePassword({
      otp: otpCode,
      newPassword,
      confirmPassword,
    });
    setUpdatingPassword(false);

    if (!res.success) {
      setPasswordFeedback({
        type: "error",
        message: res.error || "Failed to verify OTP or update password.",
      });
      return;
    }

    setOtpRequested(false);
    setOtpCode("");
    setNewPassword("");
    setConfirmPassword("");
    setResendCooldown(0);
    setPasswordFeedback({
      type: "success",
      message: "Your password has been verified and updated securely.",
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 select-text">
      {/* Personal Details Form */}
      <form
        onSubmit={handleSavePersonalDetails}
        className="bg-zinc-900 border border-zinc-850 rounded-2xl p-6 flex flex-col justify-between space-y-5"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 border-b border-zinc-850 pb-4">
            <div className="p-2 bg-amber-500/10 rounded-xl text-amber-500 shrink-0">
              <UserCog className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Edit Personal Details
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Update your display name and contact phone. Role, email, and branch assignments are admin-managed.
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Contact Phone Number
              </label>
              <input
                type="tel"
                maxLength={30}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +1 (555) 123-4567"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
                Registered Email (Read Only)
              </label>
              <input
                type="email"
                readOnly
                disabled
                value={email}
                className="w-full px-3.5 py-2.5 bg-zinc-950/50 border border-zinc-800/70 rounded-xl text-xs text-zinc-400 font-mono cursor-not-allowed"
              />
            </div>
          </div>

          {profileFeedback && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                profileFeedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-red-500/10 border-red-500/30 text-red-300"
              }`}
            >
              {profileFeedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{profileFeedback.message}</span>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
        >
          {savingProfile ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{savingProfile ? "Saving Changes..." : "Save Personal Details"}</span>
        </button>
      </form>

      {/* Password Change with Email OTP Verification */}
      <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-4">
          <div className="flex items-start gap-3 border-b border-zinc-850 pb-4">
            <div className="p-2 bg-amber-500/10 rounded-xl text-amber-500 shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Change Password (OTP Verified)
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                For security, we send a 6-digit verification code to{" "}
                <span className="text-zinc-200 font-mono">{email}</span> before updating your password.
              </p>
            </div>
          </div>

          {!otpRequested ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-200">
                  <MailCheck className="w-4 h-4 text-amber-400" />
                  <span>Step 1: Verify Your Email</span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Click below to receive a one-time 6-digit security code in your email inbox. Once verified, you can set a new password.
                </p>
              </div>

              {passwordFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    passwordFeedback.type === "success"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-red-500/10 border-red-500/30 text-red-300"
                  }`}
                >
                  {passwordFeedback.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{passwordFeedback.message}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 text-xs font-bold transition cursor-pointer disabled:opacity-60"
              >
                {sendingOtp ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 text-amber-400" />
                )}
                <span>
                  {sendingOtp
                    ? "Sending Verification OTP..."
                    : "Send Verification OTP to Email"}
                </span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px] bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
                <span className="text-zinc-400 truncate">
                  OTP sent to{" "}
                  <strong className="text-zinc-200 font-mono">
                    {maskedEmail ?? email}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp || resendCooldown > 0}
                  className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${sendingOtp ? "animate-spin" : ""}`}
                  />
                  <span>
                    {resendCooldown > 0
                      ? `Resend (${resendCooldown}s)`
                      : "Resend OTP"}
                  </span>
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  6-Digit Email OTP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="000000"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm font-mono font-bold tracking-[0.4em] text-amber-400 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={128}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    aria-label={showNewPassword ? "Hide password" : "Show password"}
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full pl-3.5 pr-10 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {passwordFeedback && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    passwordFeedback.type === "success"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : "bg-red-500/10 border-red-500/30 text-red-300"
                  }`}
                >
                  {passwordFeedback.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{passwordFeedback.message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
              >
                {updatingPassword ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                <span>
                  {updatingPassword
                    ? "Verifying & Updating..."
                    : "Verify OTP & Update Password"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
