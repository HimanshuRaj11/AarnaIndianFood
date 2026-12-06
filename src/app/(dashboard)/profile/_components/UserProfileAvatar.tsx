"use client";

import { useState, useRef } from "react";
import { uploadUserAvatar, removeUserAvatar } from "../actions";
import { Camera, Loader2, Trash2, User, AlertCircle, Check } from "lucide-react";
import Image from "next/image";

interface UserProfileAvatarProps {
  currentAvatar?: string | null;
  userName: string;
}

export default function UserProfileAvatar({ currentAvatar, userName }: UserProfileAvatarProps) {
  const [avatar, setAvatar] = useState<string | null>(currentAvatar || null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await uploadUserAvatar(formData);
    if (res.success && res.url) {
      setAvatar(res.url);
      setSuccess("Profile picture updated and saved to S3 storage!");
      setTimeout(() => setSuccess(null), 4000);
    } else {
      setError(res.error || "Failed to upload avatar.");
    }
    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    if (!confirm("Are you sure you want to remove your profile picture?")) return;

    setUploading(true);
    setError(null);
    setSuccess(null);

    const res = await removeUserAvatar();
    if (res.success) {
      setAvatar(null);
      setSuccess("Profile picture removed.");
      setTimeout(() => setSuccess(null), 3000);
    } else {
      setError(res.error || "Failed to remove avatar.");
    }
    setUploading(false);
  };

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative group">
        <div className="w-24 h-24 rounded-3xl bg-zinc-950 border-2 border-zinc-800 group-hover:border-amber-500/50 flex items-center justify-center text-amber-500 mb-2 overflow-hidden shadow-xl transition-all relative">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt={userName}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-tr from-amber-500/10 to-orange-600/10 text-amber-400">
              <span className="text-2xl font-black">{userName.charAt(0).toUpperCase()}</span>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center text-amber-500">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-[9px] font-bold mt-1 text-zinc-300">Saving...</span>
            </div>
          )}
        </div>

        {/* Floating Upload Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="absolute -bottom-1 -right-1 p-2 bg-gradient-to-tr from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white rounded-xl shadow-lg border border-black/40 transition-all cursor-pointer hover:scale-105"
          title="Upload new profile picture"
        >
          <Camera className="w-4 h-4" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          disabled={uploading}
        />
      </div>

      {/* Remove button if avatar exists */}
      {avatar && !uploading && (
        <button
          type="button"
          onClick={handleRemove}
          className="mt-1 text-[11px] text-zinc-500 hover:text-red-400 transition-colors flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
          <span>Remove picture</span>
        </button>
      )}

      {error && (
        <div className="mt-2 p-2 bg-red-950/40 border border-red-500/20 rounded-xl text-red-300 text-[11px] flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mt-2 p-2 bg-emerald-950/40 border border-emerald-500/20 rounded-xl text-emerald-300 text-[11px] flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}
    </div>
  );
}
