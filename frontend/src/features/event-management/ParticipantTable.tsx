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
  GrantAbsencePermissionDialog,
  ViewAbsencePermissionDialog,
} from "./AbsencePermissionDialogs";
import "@/redux/api/absencePermissionApi";
import {
  useGetScheduleParticipantsQuery,
  useBroadcastInvitationMutation,
} from "@/redux/api/eventParticipantApi";
import { useGetScheduleByIdQuery, useGetFailedSmsCountQuery } from "@/redux/api/eventScheduleApi";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { toast } from "sonner";
import { ActionButton, FilterField } from "@/types/tableLayout";
import { UserNameCell } from "@/components/common/UserNameCell";
import { ParticipantAttendanceSummaryCard } from "./ParticipantAttendanceSummaryCard";
import { ResendFailedSmsDialog } from "./ResendFailedSmsDialog";

interface ParticipantTableProps {
  scheduleId?: string;
  eventStructureId?: string;
  sideActions?: ActionButton[];
}

/** Fixed width so Present / Permitted / Not permitted chips align in the column */
const PERMISSION_CHIP =
  "inline-flex w-[11.5rem] items-center justify-between gap-2 rounded-md border px-2.5 py-1.5";

export const ParticipantTable: React.FC<ParticipantTableProps> = ({
  scheduleId,
  eventStructureId,
  sideActions,
}) => {
  const [structureFilter, setStructureFilter] = useState<string>("all");
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<string>("all");
  const [absencePermissionFilter, setAbsencePermissionFilter] =
    useState<string>("all");
  const [grantTarget, setGrantTarget] = useState<EventParticipant | null>(null);
  const [viewTarget, setViewTarget] = useState<EventParticipant | null>(null);
  const [isResendDialogOpen, setIsResendDialogOpen] = useState(false);
  const { hasPermission } = useAuth();
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([
    structureFilter,
    attendanceStatusFilter,
    absencePermissionFilter,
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
  const canGrantAbsence =
    isScheduleCompleted && hasPermission("ABSENCE_PERMISSION:GRANT");
  const canViewAbsence =
    isScheduleCompleted &&
    (hasPermission("ABSENCE_PERMISSION:READ") ||
      hasPermission("ABSENCE_PERMISSION:GRANT"));
  const isScheduleInactive =
    schedule?.status === "CANCELLED" || schedule?.status === "COMPLETED";

  const { data: structuresResponse } = useGetStructuresQuery(
    eventStructureId
      ? { ...LIST_ALL_PARAMS, parent_id: eventStructureId }
      : undefined,
    { skip: !eventStructureId }
  );
  const structures = structuresResponse?.data ?? [];

  const filterStructureId =
    structureFilter === "all" ? eventStructureId : structureFilter;

  const { data: participantsResponse, isLoading } = useGetScheduleParticipantsQuery(
    {
      schedule_id: scheduleId as string,
      ...queryParams,
      ...(filterStructureId ? { structure_id: filterStructureId } : {}),
      ...(attendanceStatusFilter !== "all"
        ? { attendance_status: attendanceStatusFilter }
        : {}),
      ...(absencePermissionFilter === "permitted" ||
      absencePermissionFilter === "not_permitted"
        ? {
            absence_permission_status: absencePermissionFilter as
              | "permitted"
              | "not_permitted",
          }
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
      ...(filterStructureId ? { structure_id: filterStructureId } : {}),
      ...(queryParams.search ? { search: queryParams.search } : {}),
      ...(absencePermissionFilter === "permitted" ||
      absencePermissionFilter === "not_permitted"
        ? {
            absence_permission_status: absencePermissionFilter as
              | "permitted"
              | "not_permitted",
          }
        : {}),
    }),
    [
      scheduleId,
      filterStructureId,
      queryParams.search,
      absencePermissionFilter,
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
  const { data: lateCountResponse, isFetching: isLateCountLoading } =
    useGetScheduleParticipantsQuery(
      { ...countFilterBase, attendance_status: "LATE" },
      { skip: skipCounts }
    );

  const attendanceCounts = useMemo(
    () => ({
      all: allCountResponse?.meta?.total ?? 0,
      PRESENT: presentCountResponse?.meta?.total ?? 0,
      ABSENT: absentCountResponse?.meta?.total ?? 0,
      LATE: lateCountResponse?.meta?.total ?? 0,
    }),
    [
      allCountResponse?.meta?.total,
      presentCountResponse?.meta?.total,
      absentCountResponse?.meta?.total,
      lateCountResponse?.meta?.total,
    ]
  );

  const isCountsLoading =
    isAllCountLoading ||
    isPresentCountLoading ||
    isAbsentCountLoading ||
    isLateCountLoading;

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

  const sectorFilterOptions = useMemo(
    () => [
      { label: "All sectors (full tree)", value: "all" },
      ...structures.map((s) => ({
        label: `${"—".repeat(Math.max(0, (s.level || 1) - 1))}${s.level && s.level > 1 ? " " : ""}${s.name}`,
        value: s.structure_id,
      })),
    ],
    [structures]
  );

  const showPermissionColumn = canViewAbsence;

  const filters: FilterField[] = useMemo(() => {
    const list: FilterField[] = [];

    if (eventStructureId) {
      list.push({
        key: "sector",
        label: "Sector",
        type: "select",
        placeholder: "All sectors",
        value: structureFilter,
        onChange: setStructureFilter,
        options: sectorFilterOptions,
      });
    }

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
        { label: "Late", value: "LATE" },
      ],
    });

    if (showPermissionColumn) {
      list.push({
        key: "absence_permission",
        label: "Permission",
        type: "select",
        placeholder: "All permissions",
        value: absencePermissionFilter,
        onChange: setAbsencePermissionFilter,
        options: [
          { label: "All permissions", value: "all" },
          { label: "Permitted", value: "permitted" },
          { label: "Not permitted", value: "not_permitted" },
        ],
      });
    }

    return list;
  }, [
    eventStructureId,
    structureFilter,
    sectorFilterOptions,
    attendanceStatusFilter,
    absencePermissionFilter,
    showPermissionColumn,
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
      id: "sector",
      header: "Sector",
      cell: ({ row }) => (
        <span className="text-sm text-gray-700">
          {row.original.user?.structure?.name || "—"}
        </span>
      ),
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
    ...(showPermissionColumn
      ? [
          {
            id: "permission",
            header: "Permission",
            cell: ({ row }: { row: { original: EventParticipant } }) => {
              const p = row.original;
              const status = p.attendance_status;

              if (status === "PRESENT" || status === "LATE") {
                const label = status === "LATE" ? "Late" : "Present";
                return (
                  <div
                    className={`${PERMISSION_CHIP} bg-green-50 text-green-800 border-green-200/80`}
                  >
                    <span className="text-sm font-medium">{label}</span>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
                  </div>
                );
              }

              if (status === "ABSENT") {
                if (p.is_absence_permitted || p.absence_permission) {
                  return (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={`${PERMISSION_CHIP} h-auto text-emerald-800 hover:bg-emerald-50 hover:text-emerald-900 border-emerald-200/80 bg-emerald-50`}
                      title="View absence permission"
                      onClick={() => setViewTarget(p)}
                    >
                      <span className="text-sm font-medium">Permitted</span>
                      <Eye className="h-4 w-4 shrink-0" />
                    </Button>
                  );
                }
                if (canGrantAbsence) {
                  return (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className={`${PERMISSION_CHIP} h-auto text-amber-900 hover:bg-amber-50 hover:text-amber-950 border-amber-200/80 bg-amber-50`}
                      title="Grant absence permission"
                      onClick={() => setGrantTarget(p)}
                    >
                      <span className="text-sm font-medium">Not permitted</span>
                      <Pencil className="h-4 w-4 shrink-0" />
                    </Button>
                  );
                }
                return (
                  <div
                    className={`${PERMISSION_CHIP} bg-amber-50 text-amber-900 border-amber-200/80`}
                  >
                    <span className="text-sm font-medium">Not permitted</span>
                    <span className="w-4 shrink-0" aria-hidden />
                  </div>
                );
              }

              return <span className="text-xs text-gray-400">—</span>;
            },
          } as ColumnDef<EventParticipant>,
        ]
      : []),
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
          : `Users in this sector and sub-structures are invited automatically. ${totalCount} recipient${totalCount === 1 ? "" : "s"}. Resend only if delivery failed.`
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
          permissionFilter={absencePermissionFilter}
          isLoading={isLoading || isCountsLoading}
        />
      </div>

      <GrantAbsencePermissionDialog
        participant={grantTarget}
        open={Boolean(grantTarget)}
        onOpenChange={(open) => !open && setGrantTarget(null)}
      />

      <ViewAbsencePermissionDialog
        participant={viewTarget}
        open={Boolean(viewTarget)}
        onOpenChange={(open) => !open && setViewTarget(null)}
        canEdit={canGrantAbsence}
        onEdit={() => {
          if (viewTarget) {
            setGrantTarget(viewTarget);
            setViewTarget(null);
          }
        }}
      />

      <ResendFailedSmsDialog
        scheduleId={scheduleId as string}
        eligibleCount={failedSmsCount}
        open={isResendDialogOpen}
        onOpenChange={setIsResendDialogOpen}
      />
    </TableLayout>
  );
};