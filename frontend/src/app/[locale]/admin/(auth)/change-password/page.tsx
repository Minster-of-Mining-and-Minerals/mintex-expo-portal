"use client";
import { adminPath } from "@/lib/adminRoutes";

import { useEffect, useState } from "react";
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
import { AuthShell, PasswordToggle, authInputClass } from "@/components/layout/AuthShell";
import { useRouter } from "@/i18n/navigation";
import { useSession } from "next-auth/react";
import { AlertCircle } from "lucide-react";
import { performLogout } from "@/utils/logout";
import { useChangePasswordMutation } from "@/redux/api/authApi";

const passwordSchema = z.object({
  email: z.string().email("Invalid email address"),
  current_password: z.string().min(1, "Current password is required"),
  new_password: z.string().min(8, "Password must be at least 8 characters"),
  confirm_password: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
});

type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function ChangePasswordPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [showPasswords, setShowPasswords] = useState(false);

  const sessionEmail = session?.user?.email ?? "";
  const isFirstLogin = session?.user?.is_first_logged_in;

  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      email: sessionEmail,
      current_password: "",
      new_password: "",
      confirm_password: "",
    },
  });

  useEffect(() => {
    if (sessionEmail) {
      form.setValue("email", sessionEmail);
    }
  }, [sessionEmail, form]);

  const onSubmit = async (values: PasswordFormValues) => {
    try {
      await changePassword({
        email: values.email,
        current_password: values.current_password,
        new_password: values.new_password,
        confirm_password: values.confirm_password,
        confirm_change: true,
      }).unwrap();

      toast.success("Password changed successfully! Please log in with your new password.");
      if (isFirstLogin) {
        await performLogout();
      } else {
        await performLogout(adminPath("/login"));
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to change password");
    }
  };

  return (
    <AuthShell
      title={isFirstLogin ? "Set a new password" : "Change password"}
      description={
        isFirstLogin
          ? "For security reasons, you must change your temporary password before proceeding."
          : "Update your password to keep your account secure."
      }
      backLabel={isFirstLogin ? "Log out" : "Back"}
      backTone={isFirstLogin ? "danger" : "default"}
      onBack={() => {
        if (isFirstLogin) performLogout();
        else router.push(adminPath("/profile"));
      }}
    >
      {isFirstLogin && (
        <div className="mb-6 flex gap-3 rounded-lg bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Once you update your password, you will be logged out and must re-enter your new credentials to access the
            system.
          </p>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email address</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="username"
                    placeholder="name@example.gov.et"
                    readOnly={Boolean(sessionEmail)}
                    {...field}
                    className={`${authInputClass} read-only:bg-slate-50`}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="current_password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current password</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input type={showPasswords ? "text" : "password"} autoComplete="current-password" {...field} className={`${authInputClass} pr-12`} />
                  </FormControl>
                  <PasswordToggle shown={showPasswords} onToggle={() => setShowPasswords(!showPasswords)} />
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="new_password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>New password</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input type={showPasswords ? "text" : "password"} autoComplete="new-password" {...field} className={`${authInputClass} pr-12`} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="confirm_password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirm new password</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input type={showPasswords ? "text" : "password"} autoComplete="new-password" {...field} className={`${authInputClass} pr-12`} />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" loading={isLoading} className="h-12 w-full text-base font-semibold">
            {isLoading ? "Updating…" : isFirstLogin ? "Update and log out" : "Update password"}
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
}
