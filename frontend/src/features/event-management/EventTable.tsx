"use client";

import React from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Event } from "@/redux/types/event";
import { DataTable } from "@/features/template/component/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Edit, Trash, ToggleLeft, ToggleRight, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface EventTableProps {
  data: Event[];
  totalPageCount: number;
  onEdit: (event: Event) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string, isActive: boolean) => void;
  currentIndex: number;
  tablePageSize: number;
  handlePagination: (index: number, pageSize: number) => void;
}

export const EventTable: React.FC<EventTableProps> = ({
  data,
  totalPageCount,
  onEdit,
  onDelete,
  onToggleStatus,
  currentIndex,
  tablePageSize,
  handlePagination,
}) => {
  const router = useRouter();
  const columns: ColumnDef<Event>[] = [
    {
      accessorKey: "title",
      header: "Event Title",
      cell: ({ row }) => (
        <Link 
          href={`/admin/events/${row.original.event_id}`}
          className="font-medium text-primary hover:underline transition-all"
        >
          {row.getValue("title")}
        </Link>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => {
        const description = row.getValue("description") as string;
        return (
          <div className="max-w-[300px] truncate" title={description}>
            {description || "No description"}
          </div>
        );
      },
    },
    {
      accessorKey: "structure",
      header: "Structure",
      cell: ({ row }) => {
        const structure = row.original.structure;
        return <div>{structure?.name || "N/A"}</div>;
      },
    },
    {
      accessorKey: "is_active",
      header: "Status",
      cell: ({ row }) => {
        const isActive = row.getValue("is_active") as boolean;
        return (
          <Badge variant={isActive ? "default" : "secondary"}>
            {isActive ? "Active" : "Inactive"}
          </Badge>
        );
      },
    },
    {
      accessorKey: "created_at",
      header: "Created At",
      cell: ({ row }) => {
        return new Date(row.getValue("created_at")).toLocaleDateString();
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const event = row.original;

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
              <DropdownMenuItem onClick={() => router.push(`/admin/events/${event.event_id}`)}>
                <Info className="mr-2 h-4 w-4" /> View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(event)}>
                <Edit className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onToggleStatus(event.event_id, !event.is_active)}>
                {event.is_active ? (
                  <>
                    <ToggleRight className="mr-2 h-4 w-4 text-green-500" /> Deactivate
                  </>
                ) : (
                  <>
                    <ToggleLeft className="mr-2 h-4 w-4 text-slate-500" /> Activate
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onDelete(event.event_id)}
                className="text-red-600 focus:text-red-600"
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
