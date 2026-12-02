"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, RotateCcw, Lock, MessageSquare, KeyRound } from "lucide-react";
import { loginSchema } from "@/lib/validators";
import api from "@/lib/api";
import { API } from "@/lib/endpoints";
import { useAuthStore } from "@/stores/authStore";
import { useOtpFlow, OTP_LIMITS } from "@/hooks/use-otp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OTPInput } from "@/components/auth/otp-input";
import { cn } from "@/lib/utils";

type LoginMode = "otp" | "password";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";

  const { setAuth } = useAuthStore();
  const [mode, setMode] = useState<LoginMode>("otp");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [phone, setPhone] = useState("");

  const formatPhone = (p: string) => (p.startsWith("+") ? p : `+91${p}`);

  const otpFlow = useOtpFlow({
    phone: phone ? formatPhone(phone) : "",
    redirectTo: safeNext,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<{ password: string }>({
    resolver: zodResolver(loginSchema.pick({ password: true })),
  });

  const handleSendOtp = async () => {
    if (phone.length !== 10) {
      setError("Enter a 10-digit mobile number.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post(API.auth.otp, { phone: formatPhone(phone) });
      setOtpSent(true);
      otpFlow.startResendCountdown();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Could not send the verification code. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitPassword = async (data: { password: string }) => {
    if (phone.length !== 10) {
      setError("Enter a 10-digit mobile number.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post(API.auth.login, {
        phone: formatPhone(phone),
        password: data.password,
      });
      const { user, access_token } = res.data;
      setAuth(user, access_token);
      router.push(safeNext);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Incorrect phone number or password.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode: LoginMode) => {
    if (newMode === mode) return;
    setMode(newMode);
    setError("");
    setOtpSent(false);
    otpFlow.reset();
  };

  const displayError = error || otpFlow.error;

  return (
    <div className="animate-fade-in">
      <div className="rounded-2xl border border-white/10 bg-[#0a0a0c] p-6 md:p-7">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-white">Sign in</h1>
          <p className="mt-1 text-sm text-white/60">Use your phone number to continue</p>
        </div>

        {displayError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300"
          >
            <p>{displayError}</p>
            {otpFlow.needsRegistration && (
              <Link
                href={`/register?phone=${encodeURIComponent(phone)}${rawNext ? `&next=${encodeURIComponent(safeNext)}` : ""}`}
                className="mt-2 inline-block font-medium text-white underline underline-offset-4"
              >
                Create an account
              </Link>
            )}
          </div>
        )}

        <div className="mb-5">
          <Input
            label="Phone number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            prefix="+91"
            placeholder="98765 43210"
            maxLength={10}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
              if (error) setError("");
            }}
          />
        </div>

        <div
          className="mb-5 flex rounded-xl border border-white/10 bg-white/[0.03] p-1"
          role="tablist"
          aria-label="Sign-in method"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "otp"}
            onClick={() => switchMode("otp")}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors cursor-pointer",
              mode === "otp"
                ? "bg-white text-black"
                : "text-white/60 hover:text-white"
            )}
          >
            <MessageSquare className="h-4 w-4" />
            OTP
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "password"}
            onClick={() => switchMode("password")}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition-colors cursor-pointer",
              mode === "password"
                ? "bg-white text-black"
                : "text-white/60 hover:text-white"
            )}
          >
            <KeyRound className="h-4 w-4" />
            Password
          </button>
        </div>

        {mode === "otp" && (
          <div className="space-y-4">
            {!otpSent ? (
              <Button
                type="button"
                onClick={handleSendOtp}
                className="w-full"
                size="lg"
                loading={loading}
                disabled={phone.length !== 10}
              >
                Send verification code
              </Button>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs text-white/60">
                  <span>
                    Code sent to <span className="font-medium text-white tabular-nums">+91 {phone}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      otpFlow.reset();
                    }}
                    className="text-white/75 underline underline-offset-4 hover:text-white"
                  >
                    Change
                  </button>
                </div>

                {otpFlow.locked ? (
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-5">
                    <Lock className="h-7 w-7 text-red-400" />
                    <div className="text-center">
                      <p className="text-sm font-medium text-red-300">Too many attempts</p>
                      <p className="mt-1 text-xs text-white/60 tabular-nums">
                        Try again in {Math.floor(otpFlow.lockoutTimer / 60)}:
                        {String(otpFlow.lockoutTimer % 60).padStart(2, "0")}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-center py-1">
                    <OTPInput
                      value={otpFlow.otp}
                      onChange={otpFlow.setOtp}
                      disabled={otpFlow.loading}
                    />
                  </div>
                )}

                <Button
                  type="button"
                  onClick={otpFlow.verify}
                  className="w-full"
                  size="lg"
                  loading={otpFlow.loading}
                  disabled={otpFlow.otp.length !== 6 || otpFlow.locked}
                >
                  Verify &amp; Sign In
                </Button>

                <div className="text-center">
                  {otpFlow.canResend ? (
                    <button
                      type="button"
                      onClick={otpFlow.resend}
                      className="mx-auto inline-flex items-center gap-1.5 text-sm font-medium text-white/80 hover:text-white hover:underline underline-offset-4 touch-target"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Resend code
                    </button>
                  ) : (
                    <p className="text-xs text-white/55 tabular-nums">
                      Resend code in <span className="font-medium text-white">{otpFlow.resendCountdown}s</span>
                    </p>
                  )}
                </div>

                {otpFlow.attempts > 0 && !otpFlow.locked && (
                  <p className="text-center text-xs text-white/55">
                    {OTP_LIMITS.MAX_ATTEMPTS - otpFlow.attempts} attempt
                    {OTP_LIMITS.MAX_ATTEMPTS - otpFlow.attempts !== 1 ? "s" : ""} left
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {mode === "password" && (
          <form onSubmit={handleSubmit(onSubmitPassword)} className="space-y-4">
            <Input
              label="Password"
              placeholder="Enter your password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
              error={errors.password?.message}
            />

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}
      </div>

      <p className="mt-5 text-center text-sm text-white/60">
        New to Yaatra?{" "}
        <Link
          href={rawNext ? `/register?next=${encodeURIComponent(safeNext)}` : "/register"}
          className="font-medium text-white hover:underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
