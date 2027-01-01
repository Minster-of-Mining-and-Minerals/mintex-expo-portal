"use client";
import { adminPath } from "@/lib/adminRoutes";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { AuthShell, PasswordToggle, authInputClass } from "@/components/layout/AuthShell";
import {
  useRequestOTPMutation,
  useVerifyOTPMutation,
  useResetPasswordMutation,
} from "@/redux/api/authApi";

const emailSchema = z.object({
  email: z.string().email("Invalid email address"),
});

const otpSchema = z.object({
  otp: z.string().min(6, "OTP must be 6 digits").max(6, "OTP must be 6 digits"),
});

const resetSchema = z.object({
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(8, "Confirm password must be at least 8 characters"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type EmailValues = z.infer<typeof emailSchema>;
type OtpValues = z.infer<typeof otpSchema>;
type ResetValues = z.infer<typeof resetSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [requestOTPMutation, { isLoading: requesting }] = useRequestOTPMutation();
  const [verifyOTPMutation, { isLoading: verifying }] = useVerifyOTPMutation();
  const [resetPasswordMutation, { isLoading: resetting }] = useResetPasswordMutation();

  const emailForm = useForm<EmailValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const otpForm = useForm<OtpValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: { otp: "" },
  });

  const resetForm = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onEmailSubmit = async (values: EmailValues) => {
    try {
      await requestOTPMutation({ email: values.email }).unwrap();
      setEmail(values.email);
      setStep(2);
      toast.success("OTP sent to your email");
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to send OTP");
    }
  };

  const onOtpSubmit = async (values: OtpValues) => {
    try {
      await verifyOTPMutation({ email, otp: values.otp }).unwrap();
      setOtp(values.otp);
      setStep(3);
      toast.success("OTP verified");
    } catch (error: any) {
      toast.error(error?.data?.message || "Invalid or expired OTP");
    }
  };

  const onResetSubmit = async (values: ResetValues) => {
    try {
      await resetPasswordMutation({
        email,
        otp,
        newPassword: values.newPassword
      }).unwrap();
      toast.success("Password reset successfully! Please login.");
      router.push(adminPath("/login"));
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to reset password");
    }
  };

  const heading = {
    1: { title: "Forgot password?", description: "Enter your email and we'll send you an OTP to reset your password." },
    2: {
      title: "Verify OTP",
      description: (
        <>
          Enter the 6-digit code sent to <span className="break-all font-semibold text-slate-900">{email}</span>
        </>
      ),
    },
    3: { title: "New password", description: "Set a strong password to secure your account." },
  }[step];

  return (
    <AuthShell
      title={heading.title}
      description={heading.description}
      onBack={() => (step === 1 ? router.push(adminPath("/login")) : setStep((prev) => (prev - 1) as any))}
    >
      {/* Step 1: Request OTP */}
      {step === 1 && (
        <Form {...emailForm}>
          <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} className="space-y-5">
            <FormField
              control={emailForm.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email address</FormLabel>
                  <FormControl>
                    <Input inputMode="email" autoComplete="email" placeholder="name@example.gov.et" {...field} className={authInputClass} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" loading={requesting} className="h-12 w-full text-base font-semibold">
              {requesting ? "Sending OTP…" : "Send OTP"}
            </Button>
          </form>
        </Form>
      )}

      {/* Step 2: Verify OTP */}
      {step === 2 && (
        <Form {...otpForm}>
          <form onSubmit={otpForm.handleSubmit(onOtpSubmit)} className="space-y-5">
            <FormField
              control={otpForm.control}
              name="otp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>6-digit OTP</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="123456"
                      maxLength={6}
                      {...field}
                      className="h-14 text-center text-2xl font-semibold tabular-nums tracking-[0.4em] md:text-2xl"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" loading={verifying} className="h-12 w-full text-base font-semibold">
              {verifying ? "Verifying…" : "Verify OTP"}
            </Button>
            <p className="text-center text-sm text-slate-600">
              Didn&apos;t receive the code?{" "}
              <button
                type="button"
                onClick={() => onEmailSubmit({ email })}
                disabled={requesting}
                className="min-h-9 rounded px-1 font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
              >
                Resend
              </button>
            </p>
          </form>
        </Form>
      )}

      {/* Step 3: Reset Password */}
      {step === 3 && (
        <Form {...resetForm}>
          <form onSubmit={resetForm.handleSubmit(onResetSubmit)} className="space-y-5">
            <FormField
              control={resetForm.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input type={showPassword ? "text" : "password"} autoComplete="new-password" {...field} className={`${authInputClass} pr-12`} />
                    </FormControl>
                    <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)} />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={resetForm.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm password</FormLabel>
                  <FormControl>
                    <Input type={showPassword ? "text" : "password"} autoComplete="new-password" {...field} className={authInputClass} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" loading={resetting} className="h-12 w-full text-base font-semibold">
              {resetting ? "Resetting…" : "Reset password"}
            </Button>
          </form>
        </Form>
      )}
    </AuthShell>
  );
}
