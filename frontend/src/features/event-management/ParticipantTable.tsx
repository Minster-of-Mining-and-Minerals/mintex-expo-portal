"use client";

import React, { useMemo, useState } from "react";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { ColumnDef } from "@tanstack/react-table";
import { EventParticipant } from "@/redux/types/event";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Eye, Download, QrCode } from "lucide-react";
import {
  useGetScheduleParticipantsQuery,
} from "@/redux/api/eventParticipantApi";
import { useGetScheduleByIdQuery } from "@/redux/api/eventScheduleApi";

import { ActionButton, FilterField } from "@/types/tableLayout";
import { UserNameCell } from "@/components/common/UserNameCell";
import { ParticipantAttendanceSummaryCard } from "./ParticipantAttendanceSummaryCard";
import Link from "next/link";

interface ParticipantTableProps {
  scheduleId?: string;
  sideActions?: ActionButton[];
}

export const ParticipantTable: React.FC<ParticipantTableProps> = ({
  scheduleId,
  sideActions,
}) => {
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<string>("all");
  const { pageIndex, pageSize, handlePagination, queryParams } = usePaginatedTable([
    attendanceStatusFilter,
    scheduleId ?? "",
  ]);

  const { data: schedule } = useGetScheduleByIdQuery(scheduleId as string, {
    skip: !scheduleId,
  });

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
    [scheduleId, queryParams.search]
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

  const isCountsLoading = isAllCountLoading || isPresentCountLoading || isAbsentCountLoading || false;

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
  }, [attendanceStatusFilter]);

  const columns: ColumnDef<EventParticipant>[] = [
    {
      accessorKey: "full_name",
      header: "Name",
      cell: ({ row }) => {
        const name = row.original.full_name;
        if (!name) return <span className="text-muted-foreground">—</span>;
        return (
          <UserNameCell
            fullName={name}
            profileImage={row.original.profile_picture}
          />
        );
      },
    },
    {
      accessorKey: "phone",
      header: "Phone Number",
      cell: ({ row }) => row.original.phone || "—",
    },
    {
      accessorKey: "attendance_code",
      header: "Registration Code",
      cell: ({ row }) => (
        <span className="font-mono text-xs">{row.original.attendance_code}</span>
      ),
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
        return (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="icon"
              title="View Registration/QR"
              asChild
            >
              <Link href={`/public/participant/${p.qr_token}`} target="_blank">
                <QrCode className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <TableLayout
      title="Public Registrations"
      description={
        isLoading
          ? "Loading participants…"
          : `${totalCount} public participant${totalCount === 1 ? "" : "s"} registered for this session.`
      }
      sideActions={sideActions}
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
    </TableLayout>
  );
};