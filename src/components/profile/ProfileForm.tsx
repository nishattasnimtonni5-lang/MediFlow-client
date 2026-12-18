"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  ImageUp,
  Loader2,
  LogIn,
  Save,
  ShieldCheck,
} from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type SessionUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
  bio?: string | null;
  phone?: string | null;
};

function initialsFor(name: string, email: string): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

/**
 * My Profile editor. Session identity comes from the authenticated session;
 * the patient updates display name, phone number, bio, and avatar. Avatars are
 * uploaded through the server-side ImgBB proxy route, and the resulting hosted
 * URL is saved on the account with the rest of the profile update.
 */
export function ProfileForm() {
  const { data: session, isPending } = authClient.useSession();
  const user = (session?.user ?? null) as SessionUser | null;

  if (isPending) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-500 shadow-xs">
        Loading your profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-xs">
        <h2 className="text-lg font-semibold text-slate-900">
          Sign in to manage your profile
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Profile details, phone number, bio, and avatar are tied to your
          MediFlow account. Sign in to view and update them.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/signin"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
          >
            <LogIn className="size-4" aria-hidden="true" />
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-10 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
          >
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ProfileFields
      key={`${user.id ?? "session"}:${user.image ?? ""}:${user.name ?? ""}`}
      user={user}
    />
  );
}

function ProfileFields({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user.image ?? null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<
    { kind: "error" | "success"; message: string } | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const selectedAvatarSrc = avatarPreview ?? avatarUrl ?? undefined;

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      objectUrlRef.current = objectUrl;
      setAvatarPreview(objectUrl);
    } else {
      setAvatarPreview(null);
    }
    setAvatarFile(file);
    setFeedback(null);
  };

  const uploadAvatar = async (): Promise<string | null> => {
    if (!avatarFile) {
      return null;
    }
    const body = new FormData();
    body.append("image", avatarFile);
    let response: Response;
    try {
      response = await fetch("/api/profile/avatar", {
        method: "POST",
        body,
      });
    } catch {
      throw new Error("Avatar upload failed. Check your connection and retry.");
    }
    const payload = (await response.json().catch(() => null)) as
      | { success?: boolean; message?: string; data?: { url?: string } }
      | null;
    if (!response.ok || !payload?.success || !payload.data?.url) {
      throw new Error(
        payload?.message || "Avatar upload failed. Please try again.",
      );
    }
    return payload.data.url;
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    setIsSaving(true);
    try {
      let hostedAvatarUrl: string | null = null;
      if (avatarFile) {
        hostedAvatarUrl = await uploadAvatar();
      }

      const { error } = await authClient.updateUser({
        name: name.trim(),
        image: hostedAvatarUrl ?? avatarUrl ?? undefined,
        bio: bio.trim(),
        phone: phone.trim(),
      } as Parameters<typeof authClient.updateUser>[0]);

      if (error) {
        setFeedback({
          kind: "error",
          message: error.message || "Profile update failed. Please try again.",
        });
        return;
      }

      if (hostedAvatarUrl) {
        setAvatarUrl(hostedAvatarUrl);
      }
      setAvatarFile(null);
      setAvatarPreview(null);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback({
        kind: "success",
        message: "Profile updated successfully.",
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        kind: "error",
        message:
          error instanceof Error && error.message
            ? error.message
            : "Profile update failed. Please try again.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <Avatar className="size-20 ring-2 ring-teal-100">
          <AvatarImage
            src={selectedAvatarSrc}
            alt={user.name || "Your avatar"}
          />
          <AvatarFallback className="bg-teal-600 text-lg font-semibold text-white">
            {initialsFor(user.name ?? "", user.email ?? "")}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <label
            htmlFor="avatar-input"
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800"
          >
            <ImageUp className="size-4 text-teal-600" aria-hidden="true" />
            {avatarFile ? "Choose a different image" : "Upload new avatar"}
          </label>
          <input
            ref={fileInputRef}
            id="avatar-input"
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="sr-only"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            PNG or JPG up to 4 MB. Images are hosted through the MediFlow ImgBB
            upload service and the hosted URL is saved on your account.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:grid-cols-2">
        <div>
          <label
            htmlFor="profile-name"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Full name
          </label>
          <input
            id="profile-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
        </div>
        <div>
          <label
            htmlFor="profile-phone"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Phone number
          </label>
          <input
            id="profile-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            maxLength={24}
            autoComplete="tel"
            placeholder="+880 1XXX XXXXXX"
            className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
        </div>
        <div className="sm:col-span-2">
          <label
            htmlFor="profile-bio"
            className="text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            Bio
          </label>
          <textarea
            id="profile-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={4}
            maxLength={500}
            placeholder="A short introduction shown on your MediFlow account."
            className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-teal-400 focus-visible:ring-3 focus-visible:ring-teal-100"
          />
          <p className="mt-1.5 text-xs text-slate-400">
            {bio.length}/500 characters
          </p>
        </div>
      </div>

      {feedback && (
        <p
          role={feedback.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm",
            feedback.kind === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800",
          )}
        >
          {feedback.kind === "error" ? (
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          {feedback.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:pointer-events-none disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          {isSaving ? "Saving changes..." : "Save profile"}
        </button>
        <p className="text-xs text-slate-500">
          Signed in as <span className="font-medium">{user.email}</span>
        </p>
      </div>
    </form>
  );
}
