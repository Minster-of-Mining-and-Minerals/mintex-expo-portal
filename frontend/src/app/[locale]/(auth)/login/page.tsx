"use client";

import { useEffect, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signIn } from "@/auth";
import { login } from "@/actions/user";
import { AuthShell, PasswordToggle, authInputClass } from "@/components/layout/AuthShell";

export default function ExternalLogin() {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const { data: session, status, update } = useSession();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/profile";

  useEffect(() => {
    if (status === "authenticated") {
      // Avoid redirecting to login or empty path; default post-login is profile
      const target = (callbackUrl === "/login" || !callbackUrl) ? "/profile" : callbackUrl;
      router.replace(target as any);
    }
  }, [status, callbackUrl, router]);

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setSubmitting(true);
    const result = await login(formData.email as string, formData.password as string).finally(() => setSubmitting(false));
    if (result?.error) {
      setAuthError(result.error);
    }

    if (result?.success) {
      const newSession: any = await update(); // Force session refresh
      const isFirstLogin = newSession?.user?.is_first_logged_in;

      if (isFirstLogin) {
        router.replace("/change-password");
      } else {
        const target = (callbackUrl === "/login" || !callbackUrl) ? "/profile" : callbackUrl;
        router.replace(target as any);
      }
    }
  };

  return (
    <AuthShell title="Log in" description="Use the email and password for your account." onBack={() => router.push("/")}>
      {authError && (
        <div role="alert" className="mb-5 flex items-start gap-2 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{authError}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-5" suppressHydrationWarning>
        <div className="space-y-2">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            type="text"
            inputMode="email"
            autoComplete="username"
            placeholder="name@example.gov.et"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className={authInputClass}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className={`${authInputClass} pr-12`}
            />
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />
          </div>
          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="inline-flex min-h-9 items-center rounded text-sm font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button type="submit" loading={submitting} className="h-12 w-full text-base font-semibold">
          {submitting ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthShell>
  );
}
