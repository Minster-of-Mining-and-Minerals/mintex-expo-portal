"use client";

import React, { useMemo, useState } from "react";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { ColumnDef } from "@tanstack/react-table";
import { EventParticipant } from "@/redux/types/event";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mail, CheckCircle2, Pencil, Eye } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  useGetScheduleParticipantsQuery,
  useBroadcastInvitationMutation,
} from "@/redux/api/eventParticipantApi";
import { useGetScheduleByIdQuery, useGetFailedSmsCountQuery } from "@/redux/api/eventScheduleApi";

import { toast } from "sonner";
import { ActionButton, FilterField } from "@/types/tableLayout";
import { UserNameCell } from "@/components/common/UserNameCell";
import { ParticipantAttendanceSummaryCard } from "./ParticipantAttendanceSummaryCard";
import { ResendFailedSmsDialog } from "./ResendFailedSmsDialog";

interface ParticipantTableProps {
  scheduleId?: string;

  sideActions?: ActionButton[];
}


export const ParticipantTable: React.FC<ParticipantTableProps> = ({
  scheduleId,

  sideActions,
}) => {

  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<string>("all");
  const [isResendDialogOpen, setIsResendDialogOpen] = useState(false);
  const { hasPermission } = useAuth();
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([

    attendanceStatusFilter,
    scheduleId ?? "",
  ]);

  const { data: schedule } = useGetScheduleByIdQuery(scheduleId as string, {
    skip: !scheduleId,
  });

  const canGlobalResend = hasPermission("EVENT_PARTICIPANTS:RESEND_FAILED");
  const { data: failedSmsData, isFetching: isFailedSmsLoading } = useGetFailedSmsCountQuery(scheduleId as string, {
    skip: !scheduleId || !canGlobalResend || schedule?.status === "CANCELLED",
  });
  const failedSmsCount = failedSmsData?.count ?? 0;

  const isScheduleCompleted = schedule?.status === "COMPLETED";
  const isScheduleInactive =
    schedule?.status === "CANCELLED" || schedule?.status === "COMPLETED";


  const { data: participantsResponse, isLoading } = useGetScheduleParticipantsQuery(
    {
      schedule_id: scheduleId as string,
      ...queryParams,

      ...(attendanceStatusFilter !== "all"
        ? { attendance_status: attendanceStatusFilter }
        : {}),
    },
    { skip: !scheduleId }
  );
  const participants = participantsResponse?.data ?? [];
  const totalPages = participantsResponse?.meta?.totalPages ?? 1;
  const totalCount = participantsResponse?.meta?.total ?? 0;

  const countFilterBase = useMemo(
    () => ({
      schedule_id: scheduleId as string,
      page: 1,
      limit: 1,

      ...(queryParams.search ? { search: queryParams.search } : {}),
    }),
    [
      scheduleId,

      queryParams.search,
    ]
  );

  const skipCounts = !scheduleId;

  const { data: allCountResponse, isFetching: isAllCountLoading } =
    useGetScheduleParticipantsQuery(countFilterBase, { skip: skipCounts });
  const { data: presentCountResponse, isFetching: isPresentCountLoading } =
    useGetScheduleParticipantsQuery(
      { ...countFilterBase, attendance_status: "PRESENT" },
      { skip: skipCounts }
    );
  const { data: absentCountResponse, isFetching: isAbsentCountLoading } =
    useGetScheduleParticipantsQuery(
      { ...countFilterBase, attendance_status: "ABSENT" },
      { skip: skipCounts }
    );

  const attendanceCounts = useMemo(
    () => ({
      all: allCountResponse?.meta?.total ?? 0,
      PRESENT: presentCountResponse?.meta?.total ?? 0,
      ABSENT: absentCountResponse?.meta?.total ?? 0,
    }),
    [
      allCountResponse?.meta?.total,
      presentCountResponse?.meta?.total,
      absentCountResponse?.meta?.total,
    ]
  );

  const isCountsLoading =
    isAllCountLoading ||
    isPresentCountLoading ||
    isAbsentCountLoading ||
    false;

  const [broadcastInvitation, { isLoading: isBroadcasting }] =
    useBroadcastInvitationMutation();

  const handleResend = async (id: string) => {
    if (isScheduleInactive) return;
    try {
      await broadcastInvitation(id).unwrap();
      toast.success("Invitation resent successfully");
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to resend invitation");
    }
  };



  const filters: FilterField[] = useMemo(() => {
    const list: FilterField[] = [];


    list.push({
      key: "attendance_status",
      label: "Status",
      type: "select",
      placeholder: "All statuses",
      value: attendanceStatusFilter,
      onChange: setAttendanceStatusFilter,
      options: [
        { label: "All statuses", value: "all" },
        { label: "Present", value: "PRESENT" },
        { label: "Absent", value: "ABSENT" },
      ],
    });

    return list;
  }, [

    attendanceStatusFilter,
  ]);

  const columns: ColumnDef<EventParticipant>[] = [
    {
      accessorKey: "user.full_name",
      header: "Name",
      cell: ({ row }) => {
        const u = row.original.user;
        if (!u?.full_name) return <span className="text-muted-foreground">—</span>;
        return (
          <UserNameCell
            fullName={u.full_name}
            profileImage={u.profile_image}
          />
        );
      },
    },

    {
      accessorKey: "user.email",
      header: "Email",
      cell: ({ row }) => row.original.user?.email,
    },
    {
      accessorKey: "invitation_status",
      header: "Invitation",
      cell: ({ row }) => {
        const status = row.getValue("invitation_status") as string;
        return (
          <Badge
            variant={
              status === "CONFIRMED"
                ? "default"
                : status === "SENT"
                  ? "secondary"
                  : status === "CANCELLED"
                    ? "destructive"
                    : "outline"
            }
          >
            {status}
          </Badge>
        );
      },
    },
    {
      accessorKey: "is_checked_in",
      header: "Checked In",
      cell: ({ row }) => (
        <div className="flex items-center">
          {row.getValue("is_checked_in") ? (
            <Badge className="bg-green-500 text-white flex gap-1 items-center">
              <CheckCircle2 className="h-3 w-3" /> Yes
            </Badge>
          ) : (
            <Badge variant="outline">No</Badge>
          )}
        </div>
      ),
    },
    {
      accessorKey: "attendance_status",
      header: "Presence",
      cell: ({ row }) => {
        const status = row.getValue("attendance_status") as string;
        return (
          <Badge
            variant={
              status === "PRESENT"
                ? "default"
                : status === "ABSENT"
                  ? "destructive"
                  : "secondary"
            }
          >
            {status}
          </Badge>
        );
      },
    },

    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const p = row.original;
        const canResend = p.invitation_status === "PENDING";
        return (
          <Button
            variant="ghost"
            size="icon"
            title={
              canResend
                ? "Resend invitation"
                : "Invitation already sent — resend if delivery failed"
            }
            onClick={() => handleResend(p.participant_id)}
            disabled={isScheduleInactive || isBroadcasting}
          >
            <Mail className="h-4 w-4" />
          </Button>
        );
      },
    },
  ];

  const enhancedSideActions = useMemo(() => {
    const actions: ActionButton[] = [...(sideActions || [])];
    
    if (canGlobalResend && scheduleId && schedule?.status !== "CANCELLED") {
      actions.push({
        label: isFailedSmsLoading 
          ? "Checking Failed SMS..." 
          : failedSmsCount > 0 
            ? `Resend Failed SMS (${failedSmsCount})` 
            : "No failed SMS to resend",
        onClick: () => setIsResendDialogOpen(true),
        icon: <Mail className="h-4 w-4" />,
        disabled: isFailedSmsLoading || failedSmsCount === 0,
        variant: "outline",
      });
    }
    
    return actions;
  }, [sideActions, canGlobalResend, scheduleId, schedule?.status, isFailedSmsLoading, failedSmsCount]);

  return (
    <TableLayout
      title="Invitation Delivery"
      description={
        isLoading
          ? "Loading participants…"
          : `All users are invited automatically. ${totalCount} recipient${totalCount === 1 ? "" : "s"}. Resend only if delivery failed.`
      }
      sideActions={enhancedSideActions}
      filters={filters}
      filterColumnsPerRow={Math.min(3, Math.max(1, filters.length))}
    >
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex-1 min-w-0 w-full">
          <DataTable
            columns={columns}
            data={participants}
            totalPageCount={Math.max(1, totalPages)}
            currentIndex={pageIndex}
            tablePageSize={pageSize}
            handlePagination={handlePagination}
          />
        </div>

        <ParticipantAttendanceSummaryCard
          activeFilter={attendanceStatusFilter}
          filteredTotal={totalCount}
          counts={attendanceCounts}
          isLoading={isLoading || isCountsLoading}
        />
      </div>





      <ResendFailedSmsDialog
        scheduleId={scheduleId as string}
        eligibleCount={failedSmsCount}
        open={isResendDialogOpen}
        onOpenChange={setIsResendDialogOpen}
      />
    </TableLayout>
  );
};