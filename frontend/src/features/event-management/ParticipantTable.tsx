"use client";

import React, { useState } from "react";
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
import { ActionButton } from "@/types/tableLayout";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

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
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [structureFilter, setStructureFilter] = useState<string>("all");

  const { data: schedule } = useGetScheduleByIdQuery(scheduleId as string, {
    skip: !scheduleId,
  });
  const isScheduleInactive =
    schedule?.status === "CANCELLED" || schedule?.status === "COMPLETED";

  const { data: structures = [] } = useGetStructuresQuery(
    eventStructureId ? { parent_id: eventStructureId } : undefined,
    { skip: !eventStructureId }
  );

  const filterStructureId =
    structureFilter === "all" ? eventStructureId : structureFilter;

  const { data: participants = [], isLoading } = useGetScheduleParticipantsQuery(
    {
      schedule_id: scheduleId as string,
      ...(filterStructureId ? { structure_id: filterStructureId } : {}),
    },
    { skip: !scheduleId }
  );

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

  const columns: ColumnDef<EventParticipant>[] = [
    {
      accessorKey: "user.full_name",
      header: "Name",
      cell: ({ row }) => (
        <div className="font-medium text-primary">
          {row.original.user?.full_name}
        </div>
      ),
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
      description="Users in this sector and all sub-structures are invited automatically when a schedule is created. Resend only if an invitation was not delivered."
      sideActions={sideActions}
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2 min-w-[220px]">
          <Label htmlFor="sector-filter">Filter by sector</Label>
          <Select
            value={structureFilter}
            onValueChange={setStructureFilter}
          >
            <SelectTrigger id="sector-filter" className="w-full sm:w-[280px]">
              <SelectValue placeholder="All sectors" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sectors (full tree)</SelectItem>
              {structures.map((s) => (
                <SelectItem key={s.structure_id} value={s.structure_id}>
                  {"—".repeat(Math.max(0, (s.level || 1) - 1))}
                  {s.level && s.level > 1 ? " " : ""}
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground">
          {isLoading ? "Loading…" : `${participants.length} recipient(s)`}
        </p>
      </div>

      <DataTable
        columns={columns}
        data={participants}
        totalPageCount={1}
        currentIndex={currentIndex}
        tablePageSize={pageSize}
        handlePagination={(i, s) => {
          setCurrentIndex(i);
          setPageSize(s);
        }}
      />
    </TableLayout>
  );
};
