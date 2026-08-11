"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useResendFailedSmsMutation } from "@/redux/api/eventScheduleApi";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ResendFailedSmsDialogProps {
  scheduleId: string;
  eligibleCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ResendFailedSmsDialog({
  scheduleId,
  eligibleCount,
  open,
  onOpenChange,
}: ResendFailedSmsDialogProps) {
  const [resendFailedSms, { isLoading }] = useResendFailedSmsMutation();
  const [result, setResult] = useState<{ queuedCount: number; skippedCount: number } | null>(null);

  const handleResend = async () => {
    try {
      setResult(null);
      const res = await resendFailedSms(scheduleId).unwrap();
      setResult({ queuedCount: res.queuedCount, skippedCount: res.skippedCount });
      toast.success("Resend operation initiated successfully");
      if (res.queuedCount === 0) {
        // Automatically close if nothing was queued
        setTimeout(() => onOpenChange(false), 2000);
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to initiate global resend");
    }
  };

  return (
    <Dialog open={open} onOpenChange={isLoading ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Resend Failed SMS?</DialogTitle>
          <DialogDescription>
            Recover delivery failures for this event schedule.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4 space-y-4 text-sm">
          {!result ? (
            <>
              <p>
                There {eligibleCount === 1 ? "is" : "are"}{" "}
                <span className="font-semibold">{eligibleCount}</span> participant{eligibleCount !== 1 && "s"} whose SMS failed or was rejected.
              </p>
              <Alert variant="default" className="bg-amber-50 text-amber-900 border-amber-200">
                <AlertCircle className="h-4 w-4 !text-amber-900" />
                <AlertTitle>Notice</AlertTitle>
                <AlertDescription>
                  Only those failed SMS messages will be resent. Participants with pending or submitted SMS will not be resent.
                </AlertDescription>
              </Alert>
            </>
          ) : (
            <Alert className="bg-green-50 text-green-900 border-green-200">
              <RefreshCw className="h-4 w-4 !text-green-900" />
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>
                Successfully queued {result.queuedCount} message{result.queuedCount !== 1 && "s"}.
                {result.skippedCount > 0 && ` Skipped ${result.skippedCount} participant(s).`}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          {!result ? (
            <>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="button" onClick={handleResend} disabled={isLoading || eligibleCount === 0}>
                {isLoading ? "Initiating..." : "Resend Failed SMS"}
              </Button>
            </>
          ) : (
            <Button type="button" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
