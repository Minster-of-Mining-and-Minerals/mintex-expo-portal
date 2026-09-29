"use client";

import React from "react";
import { format } from "date-fns";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Edit, Trash, Users, Ban, ExternalLink, CheckCircle2 } from "lucide-react";
import type { EventSchedule } from "@/redux/types/event";
import { useAuth } from "@/hooks/use-auth";
import { isScheduleInactive, ScheduleClosureBadge, ScheduleStatusBadge } from "./scheduleUiUtils";
import { scheduleDisplayTitle } from "./scheduleCalendarUtils";
import { useGetFailedSmsCountQuery, useResendFailedSmsMutation } from "@/redux/api/eventScheduleApi";
import { toast } from "sonner";

interface ScheduleDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedule: EventSchedule | null;
  eventId: string;
  isEventInactive?: boolean;
  onEdit: (schedule: EventSchedule) => void;
  onDelete: (scheduleId: string) => void;
  onUpdateStatus: (scheduleId: string, status: string) => void;
  onManageParticipants: (scheduleId: string) => void;
}

export const ScheduleDetailModal: React.FC<ScheduleDetailModalProps> = ({
  isOpen,
  onClose,
  schedule,
  eventId,
  isEventInactive,
  onEdit,
  onDelete,
  onUpdateStatus,
  onManageParticipants,
}) => {
  const { hasPermission } = useAuth();
  const canUpdateStatus = hasPermission("EVENT_SCHEDULES:UPDATE_STATUS");
  const canResendSms = hasPermission("EVENT_PARTICIPANTS:UPDATE_INVITATION");

  const { data: failedSmsData, refetch: refetchFailedCount } = useGetFailedSmsCountQuery(
    schedule?.schedule_id ?? "",
    { skip: !isOpen || !schedule || !canResendSms }
  );
  const failedCount = failedSmsData?.count ?? 0;
  const [resendFailedSms, { isLoading: isResending }] = useResendFailedSmsMutation();

  if (!schedule) return null;

  const inactive = isScheduleInactive(schedule);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{scheduleDisplayTitle(schedule)}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <ScheduleStatusBadge status={schedule.status} />
            <ScheduleClosureBadge closureStatus={schedule.closure_status} />
          </div>

          <div className="grid gap-3 rounded-lg border bg-muted/30 p-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Start
              </p>
              <p className="font-medium">
                {format(new Date(schedule.start_date), "PPP p")}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                End
              </p>
              <p className="font-medium">
                {format(new Date(schedule.end_date), "PPP p")}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Session link
              </p>
              {schedule.session_link ? (
                <a
                  href={schedule.session_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-golden-600 hover:underline break-all"
                >
                  {schedule.session_link}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              ) : (
                <p className="text-muted-foreground">Not specified</p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Late check-in
              </p>
              <p>
                {schedule.allow_late_check_in
                  ? `Allowed (${schedule.late_after_minutes} min grace)`
                  : "Not allowed"}
              </p>
            </div>
          </div>

          <Button variant="link" className="h-auto p-0" asChild>
            <Link href={`/events/${eventId}/schedules/${schedule.schedule_id}`}>
              Open full schedule page
            </Link>
          </Button>
        </div>

        <DialogFooter className="flex-col sm:flex-row sm:justify-between gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <div className="flex flex-wrap gap-2 justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                onManageParticipants(schedule.schedule_id);
                onClose();
              }}
            >
              <Users className="mr-2 h-4 w-4" />
              View Invitations
            </Button>
            {canResendSms && (
              <Button
                type="button"
                variant="outline"
                className="text-orange-600 hover:text-orange-700 hover:bg-orange-50 border-orange-200"
                disabled={isResending || isEventInactive || inactive || failedCount === 0}
                onClick={async () => {
                  try {
                    const res = await resendFailedSms(schedule.schedule_id).unwrap();
                    toast.success(`Queued ${res.queuedCount} failed invitations for resending.`);
                    refetchFailedCount();
                  } catch (error: any) {
                    toast.error(error?.data?.message || "Failed to resend invitations");
                  }
                }}
              >
                {isResending ? "Resending..." : `Resend Failed (${failedCount})`}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={isEventInactive || inactive}
              onClick={() => {
                onEdit(schedule);
                onClose();
              }}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={
                isEventInactive ||
                !canUpdateStatus ||
                schedule.status === "COMPLETED" ||
                schedule.status === "CANCELLED"
              }
              onClick={() => {
                onUpdateStatus(schedule.schedule_id, "COMPLETED");
                onClose();
              }}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Mark Completed
            </Button>
            <Button
              type="button"
              variant="outline"
              className="text-red-600 hover:text-red-700"
              disabled={
                isEventInactive ||
                !canUpdateStatus ||
                schedule.status === "COMPLETED" ||
                schedule.status === "CANCELLED"
              }
              onClick={() => {
                onUpdateStatus(schedule.schedule_id, "CANCELLED");
                onClose();
              }}
            >
              <Ban className="mr-2 h-4 w-4" />
              Cancel Schedule
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isEventInactive}
              onClick={() => {
                onDelete(schedule.schedule_id);
                onClose();
              }}
            >
              <Trash className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
