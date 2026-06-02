"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import type { MobileApkRole } from "@/redux/types/mobileApkRole";

interface MobileApkRoleListProps {
  roles: MobileApkRole[];
  isLoading?: boolean;
  onViewRole: (code: string) => void;
}

export function MobileApkRoleList({
  roles,
  isLoading,
  onViewRole,
}: MobileApkRoleListProps) {
  const columns: ColumnDef<MobileApkRole>[] = [
    {
      accessorKey: "display_name",
      header: "Mobile APK Role",
      cell: ({ row }) => (
        <span className="font-medium text-[#094C81]">
          {row.original.display_name}
        </span>
      ),
    },
    {
      accessorKey: "code",
      header: "Role code",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.code}
        </span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => row.original.description || "—",
    },
    {
      accessorKey: "member_count",
      header: "Members",
      cell: ({ row }) => (
        <Badge variant="secondary">{row.original.member_count ?? 0}</Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onViewRole(row.original.code)}
          title="View role details"
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <TableLayout
      title="Mobile APK Roles"
      description="Static roles for mobile APK users. Open a role to manage permissions and members."
    >
      <DataTable
        columns={columns}
        data={roles}
        totalPageCount={1}
        handlePagination={() => {}}
        tablePageSize={roles.length || 3}
        currentIndex={0}
        isLoading={isLoading}
      />
    </TableLayout>
  );
}
