"use client";

import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { EventSchedule } from "@/redux/types/event";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash, Calendar, Users } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { scheduleDisplayTitle } from "./scheduleCalendarUtils";
import { format } from "date-fns";

interface ScheduleTableProps {
  data: EventSchedule[];
  totalPageCount: number;
  eventId: string;
  isEventInactive?: boolean;
  onEdit: (schedule: EventSchedule) => void;
  onDelete: (id: string) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onManageParticipants: (id: string) => void;
  currentIndex: number;
  tablePageSize: number;
  handlePagination: (index: number, pageSize: number) => void;
}

export const ScheduleTable: React.FC<ScheduleTableProps> = ({
  data,
  totalPageCount,
  eventId,
  isEventInactive,
  onEdit,
  onDelete,
  onUpdateStatus,
  onManageParticipants,
  currentIndex,
  tablePageSize,
  handlePagination,
}) => {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "UPCOMING": return <Badge variant="secondary">Upcoming</Badge>;
      case "ONGOING": return <Badge variant="default" className="bg-green-500">Ongoing</Badge>;
      case "COMPLETED": return <Badge variant="outline">Completed</Badge>;
      case "CANCELLED": return <Badge variant="destructive">Cancelled</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getClosureBadge = (closureStatus?: string) => {
    switch (closureStatus) {
      case "CLOSED": return <Badge variant="outline" className="ml-1">Session closed</Badge>;
      case "PENDING_CLOSURE": return <Badge variant="outline" className="ml-1 border-amber-500 text-amber-700">Pending closure</Badge>;
      default: return null;
    }
  };

  const columns: ColumnDef<EventSchedule>[] = [
    {
      accessorKey: "topic",
      header: "Session Topic",
      cell: ({ row }) => (
        <Link 
          href={`/events/${eventId}/schedules/${row.original.schedule_id}`}
          className="font-medium text-golden-600 hover:underline"
        >
          {scheduleDisplayTitle(row.original)}
        </Link>
      ),
    },
    {
      accessorKey: "presenter",
      header: "Presenter",
      cell: ({ row }) => row.original.presenter?.trim() || "—",
    },
    {
      accessorKey: "start_date",
      header: "Start Date",
      cell: ({ row }) => format(new Date(row.getValue("start_date")), "PPP p"),
    },
    {
      accessorKey: "end_date",
      header: "End Date",
      cell: ({ row }) => format(new Date(row.getValue("end_date")), "PPP p"),
    },
    {
      accessorKey: "session_link",
      header: "Session Link",
      cell: ({ row }) => {
        const link = row.getValue("session_link") as string | undefined;
        if (!link) return "N/A";
        return (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-golden-600 hover:underline truncate block max-w-[200px]"
          >
            {link}
          </a>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span className="inline-flex flex-wrap items-center gap-1">
          {getStatusBadge(row.getValue("status"))}
          {getClosureBadge(row.original.closure_status)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const schedule = row.original;
        const isScheduleInactive = schedule.status === "COMPLETED" || schedule.status === "CANCELLED";

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-8 w-8 p-0">
                <span className="sr-only">Open menu</span>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Actions</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => onManageParticipants(schedule.schedule_id)}>
                <Users className="mr-2 h-4 w-4" /> View Invitations
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => onEdit(schedule)}
                disabled={isEventInactive || isScheduleInactive}
              >
                <Edit className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => onUpdateStatus(schedule.schedule_id, "CANCELLED")} 
                className="text-red-500"
                disabled={isEventInactive || schedule.status === "COMPLETED" || schedule.status === "CANCELLED"}
              >
                Cancel Schedule
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(schedule.schedule_id)}
                className="text-red-600 focus:text-red-600"
                disabled={isEventInactive}
              >
                <Trash className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={data}
      currentIndex={currentIndex}
      tablePageSize={tablePageSize}
      handlePagination={handlePagination}
      totalPageCount={totalPageCount}
    />
  );
};
