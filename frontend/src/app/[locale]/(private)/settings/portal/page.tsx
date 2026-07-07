"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  useGetPortalSettingsQuery,
  useUpdatePortalSettingsMutation,
} from "@/redux/api/portalSettingsApi";
import { usePermissions } from "@/hooks/usePermissions";
import Loading01 from "@/features/template/component/Loading/Loading01";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { PastPortalSubmissionsSection } from "@/features/settings/PastPortalSubmissionsSection";

export default function PortalSettingsPage() {
  const { can, isLoading: permLoading } = usePermissions();
  const { data, isLoading } = useGetPortalSettingsQuery();
  const [updateSettings, { isLoading: saving }] =
    useUpdatePortalSettingsMutation();

  const settings = data?.data;
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setEnabled(settings.past_event_registration_enabled);
  }, [settings]);

  if (permLoading || isLoading) {
    return <Loading01 />;
  }

  const canView =
    can("PORTAL_SETTINGS:READ") || can("PORTAL_SETTINGS:UPDATE");
  const canSave = can("PORTAL_SETTINGS:UPDATE");

  if (!canView) {
    return (
      <div className="flex min-h-[40vh] w-full min-w-0 items-center justify-center px-4 py-8">
        <p className="max-w-md text-center text-destructive">
          You do not have permission to view portal settings.
        </p>
      </div>
    );
  }

  const onSave = async () => {
    if (!canSave) return;
    try {
      await updateSettings({
        past_event_registration_enabled: enabled,
      }).unwrap();
      toast.success("Portal settings saved");
    } catch {
      toast.error("Could not save portal settings");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Portal settings</h1>
        <p className="mt-2 text-sm text-slate-600">
          Control public Golden Monday portals available without login.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Golden Monday past event registration</CardTitle>
          <CardDescription>
            When enabled, the public form at{" "}
            <code className="text-xs">/golden-monday/past-registration</code>{" "}
            accepts historical session submissions with images or videos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
              <Label htmlFor="past-registration-enabled">
                Enable past event registration
              </Label>
              <p className="text-sm text-slate-500">
                Submissions go live immediately as completed closed sessions.
              </p>
            </div>
            <Switch
              id="past-registration-enabled"
              checked={enabled}
              onCheckedChange={setEnabled}
              disabled={!canSave}
            />
          </div>

          {enabled && (
            <Button asChild variant="outline" size="sm">
              <Link href="/golden-monday/past-registration" target="_blank">
                Open public registration page
              </Link>
            </Button>
          )}
        </CardContent>
        <CardFooter>
          <Button onClick={onSave} disabled={!canSave || saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </CardFooter>
      </Card>

      <PastPortalSubmissionsSection />
    </div>
  );
}
