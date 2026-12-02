"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, User, Mail, Lock } from "lucide-react";
import { registerSchema } from "@/lib/validators";
import type { z } from "zod";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const roles = [
  {
    value: "RIDER" as const,
    label: "Rider",
    hint: "Book on-demand rides and daily carpools",
  },
  {
    value: "DRIVER" as const,
    label: "Driver",
    hint: "Offer carpool seats or accept ride requests",
  },
  {
    value: "BOTH" as const,
    label: "Both",
    hint: "Switch between riding and driving anytime",
  },
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillPhone = (searchParams.get("phone") || "").replace(/\D/g, "").slice(0, 10);
  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedRole, setSelectedRole] = useState<"RIDER" | "DRIVER" | "BOTH">("RIDER");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "RIDER",
      phone: prefillPhone,
    },
  });

  const handleRoleChange = (role: "RIDER" | "DRIVER" | "BOTH") => {
    setSelectedRole(role);
    setValue("role", role);
  };

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    setLoading(true);
    setError("");
    try {
      const phone = data.phone.startsWith("+") ? data.phone : `+91${data.phone}`;
      const res = await api.post(API.auth.register, {
        phone,
        name: data.name.trim(),
        email: data.email?.trim() || undefined,
        password: data.password,
        role: selectedRole,
      });
      const { user, access_token } = res.data;
      setAuth(user, access_token);

      if (selectedRole === "BOTH") {
        await api.post(API.users.setRole, { role: "BOTH" }).catch(() => {});
      }

      router.push(safeNext);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not create your account. Please check your details and try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const activeRole = roles.find((r) => r.value === selectedRole);

  return (
    <div className="animate-fade-in">
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-6 md:p-7">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">Create account</h1>
          <p className="mt-1 text-sm text-white/60">One step to start riding or driving</p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Full name"
            placeholder="Your full name"
            autoComplete="name"
            icon={<User className="h-4 w-4" />}
            {...register("name")}
            error={errors.name?.message}
          />

          <Input
            label="Phone number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            prefix="+91"
            placeholder="98765 43210"
            maxLength={10}
            onInput={(e) => {
              e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(0, 10);
            }}
            {...register("phone")}
            error={errors.phone?.message}
          />

          <Input
            label="Email (optional)"
            placeholder="you@example.com"
            type="email"
            autoComplete="email"
            icon={<Mail className="h-4 w-4" />}
            {...register("email")}
            error={errors.email?.message}
          />

          <Input
            label="Password"
            placeholder="Create a password"
            type="password"
            autoComplete="new-password"
            icon={<Lock className="h-4 w-4" />}
            hint="Use 8+ characters with upper, lower, number, and symbol."
            {...register("password")}
            error={errors.password?.message}
          />

          <div>
            <span className="mb-1.5 block text-sm font-medium text-white/80">Account role</span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Account role">
              {roles.map((role) => {
                const isSelected = selectedRole === role.value;
                return (
                  <button
                    key={role.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleRoleChange(role.value)}
                    className={cn(
                      "h-11 rounded-xl border text-sm font-medium transition-colors cursor-pointer",
                      isSelected
                        ? "border-white bg-white text-black"
                        : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25 hover:text-white"
                    )}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
            {activeRole && (
              <p className="mt-1.5 text-xs text-white/55">{activeRole.hint}</p>
            )}
          </div>

          <Button type="submit" className="w-full mt-2" size="lg" loading={loading}>
            Create Account
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <p className="mt-5 text-center text-sm text-white/60">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-white hover:underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
