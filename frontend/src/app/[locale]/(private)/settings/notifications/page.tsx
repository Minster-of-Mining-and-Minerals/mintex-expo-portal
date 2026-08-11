"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useGetNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
  useSendTestNotificationMutation,
  useGetNotificationLogsQuery,
  type NotificationMode,
  type TestSmsResponse,
} from "@/redux/api/notificationSettingsApi";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePermissions } from "@/hooks/usePermissions";
import Loading01 from "@/features/template/component/Loading/Loading01";

const MODES: { value: NotificationMode; label: string }[] = [
  { value: "EMAIL_ONLY", label: "Email only" },
  { value: "SMS_ONLY", label: "SMS only" },
  { value: "EMAIL_SMS", label: "Email and SMS" },
];

const DEFAULT_SMS_MESSAGE = "Test SMS from system";

export default function NotificationSettingsPage() {
  const { can, isLoading: permLoading } = usePermissions();
  const { data, isLoading } = useGetNotificationSettingsQuery();
  const [updateSettings, { isLoading: saving }] =
    useUpdateNotificationSettingsMutation();
  const [sendTest, { isLoading: testing }] = useSendTestNotificationMutation();
  const { data: logsData, isLoading: logsLoading, refetch: refetchLogs } =
    useGetNotificationLogsQuery({
      page: 1,
      limit: 20,
    });

  const settings = data?.data;

  const [mode, setMode] = useState<NotificationMode>("EMAIL_ONLY");
  const [testEmail, setTestEmail] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [testSmsMessage, setTestSmsMessage] = useState(DEFAULT_SMS_MESSAGE);
  const [smsTestResult, setSmsTestResult] = useState<TestSmsResponse | null>(
    null
  );
  const [smsTestError, setSmsTestError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setMode(settings.notification_mode);
  }, [settings]);

  if (permLoading || isLoading) {
    return <Loading01 />;
  }

  const canView =
    can("NOTIFICATION_SETTINGS:READ") || can("NOTIFICATION_SETTINGS:UPDATE");
  const canSave = can("NOTIFICATION_SETTINGS:UPDATE");
  const canViewLogs = can("NOTIFICATION_LOGS:READ");

  if (!canView) {
    return (
      <div className="flex min-h-[40vh] w-full min-w-0 items-center justify-center px-4 py-8">
        <p className="max-w-md text-center text-destructive">
          You do not have permission to view notification settings.
        </p>
      </div>
    );
  }

  const onSave = async () => {
    if (!canSave) return;
    try {
      await updateSettings({
        notification_mode: mode,
        sms_provider: "SMS_GATEWAY",
        email_provider: "SMTP",
      }).unwrap();
      toast.success("Notification settings saved");
    } catch {
      toast.error("Could not save notification settings");
    }
  };

  const onTestEmail = async () => {
    if (!testEmail.trim()) {
      toast.error("Enter a test email address");
      return;
    }
    try {
      await sendTest({
        channel: "EMAIL",
        recipient: testEmail.trim(),
      }).unwrap();
      toast.success("Test email sent");
    } catch (e: unknown) {
      const msg =
        (e as { data?: { message?: string } })?.data?.message ||
        "Test email failed";
      toast.error(msg);
    }
  };

  const onTestSms = async () => {
    if (!testPhone.trim()) {
      toast.error("Enter a test phone number");
      return;
    }
    if (!testSmsMessage.trim()) {
      toast.error("Enter a test message");
      return;
    }

    setSmsTestResult(null);
    setSmsTestError(null);

    try {
      const result = await sendTest({
        channel: "SMS",
        phone: testPhone.trim(),
        message: testSmsMessage.trim(),
      }).unwrap();
      setSmsTestResult(result);
      await refetchLogs();
      toast.success(result.message || "Test SMS sent");
    } catch (e: unknown) {
      const errData = (e as { data?: TestSmsResponse & { message?: string } })
        ?.data;
      const msg =
        errData?.error || errData?.message || "Test SMS failed";
      setSmsTestError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Configure how the system delivers email and SMS notifications. Changes
          apply immediately without redeploying.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Delivery channels</CardTitle>
          <CardDescription>
            Choose which channels are active for all system notifications.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Notification mode</Label>
            <Select
              value={mode}
              onValueChange={(v) => setMode(v as NotificationMode)}
              disabled={!canSave}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>SMS gateway</Label>
            <div className="rounded-md border bg-muted/40 p-3 text-sm space-y-1">
              <p>
                Provider:{" "}
                <span className="font-medium">SMS Gateway (HTTP)</span>
              </p>
              <p className="text-muted-foreground text-xs">
                Configured via server environment variables (SMS_BASE_URL,
                SMS_USERNAME, SMS_FROM). Email continues to use SMTP.
              </p>
            </div>
          </div>

          {settings ? (
            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              <p>
                Email:{" "}
                <span className="font-medium">
                  {settings.email_enabled ? "Enabled" : "Disabled"}
                </span>
              </p>
              <p>
                SMS:{" "}
                <span className="font-medium">
                  {settings.sms_enabled ? "Enabled" : "Disabled"}
                </span>{" "}
                ({settings.sms_provider})
              </p>
            </div>
          ) : null}
        </CardContent>
        {canSave ? (
          <CardFooter>
            <Button onClick={onSave} disabled={saving}>
              {saving ? "Saving…" : "Save settings"}
            </Button>
          </CardFooter>
        ) : null}
      </Card>

      {canSave ? (
        <Card>
          <CardHeader>
            <CardTitle>Test notifications</CardTitle>
            <CardDescription>
              Verify your configuration by sending a test message.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-2">
                <Label htmlFor="test-email">Test email</Label>
                <Input
                  id="test-email"
                  type="email"
                  placeholder="admin@example.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </div>
              <Button
                variant="outline"
                onClick={onTestEmail}
                disabled={testing}
              >
                Send test email
              </Button>
            </div>

            <div className="space-y-4 rounded-md border p-4">
              <div>
                <h3 className="text-sm font-medium">SMS testing</h3>
                <p className="text-muted-foreground text-xs mt-1">
                  Sends through the configured SMS gateway and records a
                  notification log entry.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="test-phone">Phone number</Label>
                <Input
                  id="test-phone"
                  placeholder="0912345678 or +251912345678"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="test-sms-message">Message</Label>
                <Textarea
                  id="test-sms-message"
                  rows={3}
                  value={testSmsMessage}
                  onChange={(e) => setTestSmsMessage(e.target.value)}
                  placeholder={DEFAULT_SMS_MESSAGE}
                />
              </div>
              <Button
                variant="outline"
                onClick={onTestSms}
                disabled={testing}
              >
                {testing ? "Sending…" : "Send test SMS"}
              </Button>

              {smsTestResult ? (
                <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm dark:border-green-900 dark:bg-green-950/30">
                  <p className="font-medium text-green-800 dark:text-green-200">
                    Request status: sent
                  </p>
                  {smsTestResult.provider ? (
                    <p className="mt-1">Provider: {smsTestResult.provider}</p>
                  ) : null}
                  {smsTestResult.messageId ? (
                    <p className="mt-1">Message ID: {smsTestResult.messageId}</p>
                  ) : null}
                  {smsTestResult.response != null ? (
                    <p className="mt-2 whitespace-pre-wrap break-all">
                      Gateway response: {String(smsTestResult.response)}
                    </p>
                  ) : null}
                </div>
              ) : null}

              {smsTestError ? (
                <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  <p className="font-medium">Request failed</p>
                  <p className="mt-1 whitespace-pre-wrap">{smsTestError}</p>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {canViewLogs ? (
        <Card>
          <CardHeader>
            <CardTitle>Recent delivery logs</CardTitle>
            <CardDescription>
              Email and SMS attempts recorded by the notification service.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {logsLoading ? (
              <p className="text-muted-foreground text-sm">Loading logs…</p>
            ) : !logsData?.data?.length ? (
              <p className="text-muted-foreground text-sm">No logs yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="py-2 pr-4">Time</th>
                      <th className="py-2 pr-4">Channel</th>
                      <th className="py-2 pr-4">Recipient</th>
                      <th className="py-2 pr-4">Provider ID</th>
                      <th className="py-2 pr-4">Retries</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logsData.data.map((log) => (
                      <tr key={log.log_id} className="border-b">
                        <td className="py-2 pr-4 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td className="py-2 pr-4">{log.channel}</td>
                        <td className="py-2 pr-4 max-w-[180px] truncate">
                          {log.recipient}
                        </td>
                        <td className="py-2 pr-4 max-w-[120px] truncate font-mono text-xs">
                          {log.provider_message_id || "—"}
                        </td>
                        <td className="py-2 pr-4 text-center">
                          {log.retry_count ?? 0}
                        </td>
                        <td className="py-2 pr-4">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            ["SENT", "SUBMITTED"].includes(log.status) ? "text-green-600 bg-green-100 dark:bg-green-900/30" :
                            ["FAILED", "REJECTED"].includes(log.status) ? "text-red-600 bg-red-100 dark:bg-red-900/30" :
                            ["SUBMITTING", "PENDING", "RETRYING"].includes(log.status) ? "text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30" :
                            "text-gray-600 bg-gray-100 dark:bg-gray-800"
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="py-2 pr-4 max-w-[200px] truncate text-destructive">
                          {log.error || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
