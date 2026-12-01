"use client";

import { useEffect, useRef, useState } from "react";
import {
  User,
  MapPin,
  ChevronRight,
  LogOut,
  Camera,
  Loader2,
  ShieldCheck,
  CreditCard,
  Lock,
  Phone,
  Car,
} from "lucide-react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/authStore";
import { cn, getInitials } from "@/lib/utils";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BottomSheet } from "@/components/ui/bottom-sheet";

const genders = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
  { value: "PREFER_NOT_TO_SAY", label: "Prefer not to say" },
] as const;

export default function ProfilePage() {
  const { user, logout, updateUser } = useAuthStore();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showRoleSwitch, setShowRoleSwitch] = useState(false);
  const [avatarError, setAvatarError] = useState("");

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [city, setCity] = useState(user?.city || "");
  const [gender, setGender] = useState(user?.gender || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const res = await api.get(API.users.me);
      if (res.data) updateUser(res.data);
      return res.data;
    },
  });

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(user.name || "");
      setEmail(user.email || "");
      setCity(user.city || "");
      setGender(user.gender || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.name, user?.email, user?.city, user?.gender]);

  const updateMutation = useMutation({
    mutationFn: (data: { name?: string; email?: string; city?: string; gender?: string }) =>
      api.patch(API.users.updateMe, data),
    onSuccess: (res) => {
      if (res.data) updateUser(res.data);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setShowEditProfile(false);
    },
  });

  const avatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post(API.users.avatar, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data;
    },
    onSuccess: (data) => {
      setAvatarError("");
      updateUser(data);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: () => {
      setAvatarError("Could not upload avatar. Please try a smaller image.");
    },
  });

  const passwordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      api.patch(API.users.updateMe, data),
    onSuccess: () => {
      setShowChangePassword(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordError("");
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      setPasswordError(err?.response?.data?.message || "Could not update password.");
    },
  });

  const roleMutation = useMutation({
    mutationFn: (role: string) => api.post(API.users.setRole, { role }),
    onSuccess: (res) => {
      updateUser(res.data);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      setShowRoleSwitch(false);
    },
  });

  const roles = ["RIDER", "DRIVER", "BOTH"];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("Avatar image must be smaller than 5 MB.");
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      setAvatarError("Only JPEG, PNG, WebP, or GIF images are supported.");
      return;
    }
    setAvatarError("");
    avatarMutation.mutate(file);
    e.target.value = "";
  };

  const handleSaveProfile = () => {
    const data: { name?: string; email?: string; city?: string; gender?: string } = {};
    if (name !== user?.name) data.name = name;
    if (email !== user?.email) data.email = email;
    if (city !== user?.city) data.city = city;
    if (gender && gender !== user?.gender) data.gender = gender;
    if (Object.keys(data).length > 0) {
      updateMutation.mutate(data);
    } else {
      setShowEditProfile(false);
    }
  };

  const handlePasswordSubmit = () => {
    setPasswordError("");
    if (newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }
    passwordMutation.mutate({ currentPassword, newPassword });
  };

  const openEditProfile = () => {
    setName(user?.name || "");
    setEmail(user?.email || "");
    setCity(user?.city || "");
    setGender(user?.gender || "");
    setShowEditProfile(true);
  };

  const isDriver = user?.role === "DRIVER" || user?.role === "BOTH";

  return (
    <div className="animate-fade-in space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Profile</h1>

      <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-[#0a0a0c] p-6 text-center">
        <div className="relative mb-3.5">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-xl font-semibold text-white overflow-hidden">
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatarUrl} alt={user.name} className="h-20 w-20 rounded-full object-cover" />
            ) : (
              getInitials(user?.name || "U")
            )}
          </div>
          <button
            type="button"
            aria-label="Upload profile photo"
            onClick={() => fileInputRef.current?.click()}
            disabled={avatarMutation.isPending}
            className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black hover:bg-white/90 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {avatarMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <h2 className="text-lg font-semibold text-white">{user?.name}</h2>
        <p className="text-sm text-white/60 tabular-nums">{user?.phone}</p>
        <p className="mt-1 text-xs text-white/55 capitalize">
          {user?.role?.toLowerCase()}
          {user?.city ? ` · ${user.city}` : ""}
        </p>
        {avatarError && (
          <p role="alert" className="mt-3 text-xs text-red-400">
            {avatarError}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={openEditProfile}
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer touch-target"
        >
          <User className="h-5 w-5 text-white/55 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white">Edit profile</p>
            <p className="text-xs text-white/55">Name, email, city, and gender</p>
          </div>
          <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
        </button>

        <Link
          href="/profile/places"
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors touch-target"
        >
          <MapPin className="h-5 w-5 text-white/55 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white">Saved places</p>
            <p className="text-xs text-white/55">Home, work, and frequent destinations</p>
          </div>
          <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
        </Link>

        {isDriver && (
          <Link
            href="/driver/vehicles"
            className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors touch-target"
          >
            <Car className="h-5 w-5 text-white/55 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">Vehicles &amp; KYC</p>
              <p className="text-xs text-white/55">Manage cars and driver verification documents</p>
            </div>
            <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
          </Link>
        )}

        <Link
          href="/safety"
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors touch-target"
        >
          <ShieldCheck className="h-5 w-5 text-white/55 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white">Safety &amp; emergency</p>
            <p className="text-xs text-white/55">Emergency contacts, SOS, and incident reports</p>
          </div>
          <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
        </Link>

        {user?.role !== "ADMIN" && (
          <div>
            <button
              type="button"
              aria-expanded={showRoleSwitch}
              onClick={() => setShowRoleSwitch(!showRoleSwitch)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer touch-target"
            >
              <Car className="h-5 w-5 text-white/55 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white">Switch role</p>
                <p className="text-xs text-white/55 capitalize">Currently: {user?.role?.toLowerCase()}</p>
              </div>
              <ChevronRight
                className={cn(
                  "h-4 w-4 text-white/45 transition-transform shrink-0",
                  showRoleSwitch && "rotate-90"
                )}
              />
            </button>
            {showRoleSwitch && (
              <div className="mt-1.5 ml-4 grid grid-cols-3 gap-2">
                {roles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => roleMutation.mutate(role)}
                    disabled={roleMutation.isPending || user?.role === role}
                    className={cn(
                      "rounded-xl border py-2.5 text-xs font-medium transition-colors cursor-pointer",
                      user?.role === role
                        ? "border-white bg-white text-black"
                        : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25"
                    )}
                  >
                    {role.charAt(0) + role.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <Link
          href="/wallet"
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors touch-target"
        >
          <CreditCard className="h-5 w-5 text-white/55 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white">Payment &amp; wallet</p>
            <p className="text-xs text-white/55">Balance, top-ups, and withdrawals</p>
          </div>
          <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
        </Link>

        <button
          type="button"
          onClick={() => {
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPasswordError("");
            setShowChangePassword(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-[#0a0a0c] p-3.5 text-left hover:bg-white/[0.04] transition-colors cursor-pointer touch-target"
        >
          <Lock className="h-5 w-5 text-white/55 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white">Change password</p>
            <p className="text-xs text-white/55">Update your account password</p>
          </div>
          <ChevronRight className="h-4 w-4 text-white/45 shrink-0" />
        </button>
      </div>

      <Button type="button" variant="destructive" className="w-full" onClick={logout}>
        <LogOut className="h-4 w-4" /> Sign Out
      </Button>

      <BottomSheet open={showEditProfile} onClose={() => setShowEditProfile(false)} title="Edit profile">
        <div className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" />
          <div>
            <span className="mb-1.5 block text-sm font-medium text-white/80">Gender</span>
            <div className="grid grid-cols-2 gap-2">
              {genders.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGender(g.value)}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
                    gender === g.value
                      ? "border-white bg-white text-black"
                      : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-white/80">Phone</span>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <Phone className="h-4 w-4 text-white/45" />
              <span className="text-sm text-white/65 tabular-nums">{user?.phone}</span>
            </div>
            <p className="mt-1 text-xs text-white/50">Phone number cannot be changed</p>
          </div>
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={updateMutation.isPending}
            onClick={handleSaveProfile}
            disabled={!name.trim()}
          >
            Save Changes
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={showChangePassword}
        onClose={() => setShowChangePassword(false)}
        title="Change password"
      >
        <div className="space-y-4">
          {passwordError && (
            <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {passwordError}
            </div>
          )}
          <Input
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
          />
          <Input
            label="New password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
          <Input
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
          />
          <Button
            type="button"
            className="w-full"
            size="lg"
            loading={passwordMutation.isPending}
            onClick={handlePasswordSubmit}
            disabled={!currentPassword || !newPassword || !confirmPassword}
          >
            Update Password
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
