"use client";

import React, { useState, useEffect } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { EventParticipant } from "@/redux/types/event";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserPlus, Trash, Mail, ExternalLink, CheckCircle2 } from "lucide-react";
import { 
  useGetScheduleParticipantsQuery, 
  useRemoveParticipantMutation,
  useUpdateInvitationStatusMutation,
  useBroadcastInvitationMutation
} from "@/redux/api/eventParticipantApi";
import { useGetScheduleByIdQuery } from "@/redux/api/eventScheduleApi";
import { toast } from "sonner";
import { ActionButton } from "@/types/tableLayout";
import { AssignParticipantModal } from "./AssignParticipantModal";
import Link from "next/link";

interface ParticipantTableProps {
  scheduleId?: string;
  eventId?: string;
  sideActions?: ActionButton[];
}

export const ParticipantTable: React.FC<ParticipantTableProps> = ({
  scheduleId,
  eventId,
  sideActions,
}) => {
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const { data: schedule } = useGetScheduleByIdQuery(scheduleId as string, { skip: !scheduleId });
  const isScheduleInactive = schedule?.status === "CANCELLED" || schedule?.status === "COMPLETED";

  const { data: participants = [], isLoading, refetch } = useGetScheduleParticipantsQuery({
    schedule_id: scheduleId,
  }, { skip: !scheduleId });

  const [removeParticipant] = useRemoveParticipantMutation();
  const [updateStatus] = useUpdateInvitationStatusMutation();
  const [broadcastInvitation, { isLoading: isBroadcasting }] = useBroadcastInvitationMutation();

  const handleRemove = async (id: string) => {
    if (isScheduleInactive) return;
    if (window.confirm("Are you sure you want to remove this participant?")) {
      try {
        await removeParticipant(id).unwrap();
        toast.success("Participant removed successfully");
      } catch (error: any) {
        toast.error(error?.data?.message || "Failed to remove participant");
      }
    }
  };

  const handleBroadcast = async (id: string) => {
    if (isScheduleInactive) return;
    try {
      await broadcastInvitation(id).unwrap();
      toast.success("Invitation broadcasted successfully");
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to broadcast invitation");
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    if (isScheduleInactive) return;
    try {
      await updateStatus({ id, invitation_status: status }).unwrap();
      toast.success(`Invitation status updated to ${status}`);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to update status");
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
          <Badge variant={
            status === "CONFIRMED" ? "default" : 
            status === "SENT" ? "secondary" : 
            status === "CANCELLED" ? "destructive" : "outline"
          }>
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
          <Badge variant={
            status === "PRESENT" ? "default" : 
            status === "ABSENT" ? "destructive" : "secondary"
          }>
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
        return (
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              title="Send/Resend Invitation"
              onClick={() => handleBroadcast(p.participant_id)}
              disabled={isScheduleInactive || isBroadcasting}
            >
              <Mail className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="View Public Card" asChild>
              <Link href={`/event-card/${p.qr_token}`} target="_blank">
                <ExternalLink className="h-4 w-4" />
              </Link>
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-red-500 hover:text-red-600"
              onClick={() => handleRemove(p.participant_id)}
              disabled={isScheduleInactive}
            >
              <Trash className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const actions: ActionButton[] = [
    {
      label: "Assign Users",
      icon: <UserPlus className="h-4 w-4" />,
      variant: "default",
      onClick: () => setIsAssignModalOpen(true),
      disabled: !scheduleId || isScheduleInactive,
    },
  ];

  return (
    <>
      <TableLayout
        title="Schedule Participants"
        description="Manage users assigned to this schedule."
        actions={actions}
        sideActions={sideActions}
      >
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

      {scheduleId && (
        <AssignParticipantModal
          isOpen={isAssignModalOpen}
          onClose={() => setIsAssignModalOpen(false)}
          scheduleId={scheduleId}
        />
      )}
    </>
  );
};
