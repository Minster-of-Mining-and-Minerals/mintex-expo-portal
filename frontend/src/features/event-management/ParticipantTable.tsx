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
import { Mail, ExternalLink, CheckCircle2 } from "lucide-react";
import {
  useGetScheduleParticipantsQuery,
  useBroadcastInvitationMutation,
} from "@/redux/api/eventParticipantApi";
import { useGetScheduleByIdQuery } from "@/redux/api/eventScheduleApi";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { toast } from "sonner";
import { ActionButton, FilterField } from "@/types/tableLayout";
import Link from "next/link";
import { UserNameCell } from "@/components/common/UserNameCell";

interface ParticipantTableProps {
  scheduleId?: string;
  eventStructureId?: string;
  sideActions?: ActionButton[];
}

export const ParticipantTable: React.FC<ParticipantTableProps> = ({
  scheduleId,
  eventStructureId,
  sideActions,
}) => {
  const [structureFilter, setStructureFilter] = useState<string>("all");
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([
    structureFilter,
    scheduleId ?? "",
  ]);

  const { data: schedule } = useGetScheduleByIdQuery(scheduleId as string, {
    skip: !scheduleId,
  });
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
    },
    { skip: !scheduleId }
  );
  const participants = participantsResponse?.data ?? [];
  const totalPages = participantsResponse?.meta?.totalPages ?? 1;
  const totalCount = participantsResponse?.meta?.total ?? 0;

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

  const filters: FilterField[] = useMemo(() => {
    if (!eventStructureId) return [];
    return [
      {
        key: "sector",
        label: "Sector",
        type: "select",
        placeholder: "All sectors",
        value: structureFilter,
        onChange: setStructureFilter,
        options: sectorFilterOptions,
      },
    ];
  }, [eventStructureId, structureFilter, sectorFilterOptions]);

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
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const p = row.original;
        const canResend = p.invitation_status === "PENDING";
        return (
          <div className="flex items-center gap-1">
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
            <Button variant="ghost" size="icon" title="View Public Card" asChild>
              <Link href={`/event-card/${p.qr_token}`} target="_blank">
                <ExternalLink className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <TableLayout
      title="Invitation Delivery"
      description={
        isLoading
          ? "Loading participants…"
          : `Users in this sector and sub-structures are invited automatically. ${totalCount} recipient${totalCount === 1 ? "" : "s"}. Resend only if delivery failed.`
      }
      sideActions={sideActions}
      filters={filters}
      filterColumnsPerRow={1}
    >
      <DataTable
        columns={columns}
        data={participants}
        totalPageCount={Math.max(1, totalPages)}
        currentIndex={pageIndex}
        tablePageSize={pageSize}
        handlePagination={handlePagination}
      />
    </TableLayout>
  );
};
