"use client";

import { useState } from "react";
import { DataTable } from "@/features/template/component/tableList/DataTable";
import { TableLayout } from "@/features/template/component/tableList/TableLayout";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, Eye, Edit, Trash } from "lucide-react";

import type { FilterField, ActionButton } from "@/types/tableLayout";
import {
    useGetStructuresQuery,
    useDeleteStructureMutation
} from "@/redux/api/structureApi";
import { Structure } from "@/redux/types/structure";
import { formatStatus } from "@/utils/statusFormatter";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { CreateStructureModal } from "./modals/CreateStructureModal";
import StructureHierarchyD3Tree from "./StructureHierarchy";
import { usePaginatedTable } from "@/hooks/usePaginatedTable";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { useRouter } from "@/i18n/navigation";

export default function StructureTable() {
    const [toggleHierarchyView, setToggleHierarchyView] = useState(false);
    const [statusFilter, setStatusFilter] = useState("");
    const router = useRouter();

    const { data: session } = useSession();
    const userGovId = (session?.user?.structure && !Array.isArray(session.user.structure))
        ? session.user.structure.structure_id
        : undefined;

    const { searchQuery, pageIndex, pageSize, handlePagination, queryParams } =
        usePaginatedTable([statusFilter, userGovId ?? "", String(toggleHierarchyView)]);

    const [deleteStructure] = useDeleteStructureMutation();
    const [selectedStructure, setSelectedStructure] = useState<Structure | null>(null);
    const [initialParentId, setInitialParentId] = useState<string | null>(null);
    const [isModalOpen, setModalOpen] = useState(false);

    const isActiveParam =
        statusFilter === "active"
            ? true
            : statusFilter === "inactive"
                ? false
                : undefined;

    const listQuery = toggleHierarchyView
        ? { ...LIST_ALL_PARAMS, parent_id: userGovId, search: searchQuery || undefined, is_active: isActiveParam }
        : {
            ...queryParams,
            parent_id: userGovId,
            is_active: isActiveParam,
        };

    const {
        data: structuresResponse,
        isLoading,
    } = useGetStructuresQuery(listQuery);

    const structures = structuresResponse?.data ?? [];
    const totalPages = structuresResponse?.meta?.totalPages ?? 1;
    const totalCount = structuresResponse?.meta?.total ?? 0;

    const columns: ColumnDef<Structure>[] = [
        {
            accessorKey: "name",
            header: "Structure Name",
            cell: ({ row }) => (
                <span className="font-medium text-primary">
                    {row.getValue("name")}
                </span>
            ),
        },
        {
            accessorKey: "level",
            header: "Level",
            cell: ({ row }) => <div>Level {row.getValue("level")}</div>,
        },
        {
            accessorKey: "parent",
            header: "Parent Structure",
            cell: ({ row }) => (
                <div className="text-gray-500 italic">
                    {row.original.parent?.name || "N/A"}
                </div>
            ),
        },
        {
            accessorKey: "is_active",
            header: "Status",
            cell: ({ row }) => {
                const isActive = row.getValue("is_active") as boolean;
                return (
                    <Badge className="text-white" status={isActive ? "active" : "inactive"}>
                        {formatStatus(isActive ? "Active" : "Inactive")}
                    </Badge>
                );
            },
        },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => (
                <div className="flex items-center gap-1">
                    <Button
                        onClick={() => router.push(`/structures/${row.original.structure_id}`)}
                        variant="ghost"
                        size="icon"
                        title="View Details"
                    >
                        <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                        onClick={() => {
                            setSelectedStructure(row.original);
                            setModalOpen(true);
                        }}
                        variant="ghost"
                        size="icon"
                        title="Edit"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        onClick={() => {
                            setSelectedStructure(null);
                            setInitialParentId(row.original.structure_id);
                            setModalOpen(true);
                        }}
                        variant="ghost"
                        size="icon"
                        title="Add Child"
                    >
                        <Plus className="h-4 w-4" />
                    </Button>
                    <Button
                        onClick={() => handleDelete(row.original.structure_id)}
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700"
                        title="Delete"
                    >
                        <Trash className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to deactivate this structure?")) {
            try {
                await deleteStructure(id).unwrap();
                toast.success("Structure deactivated successfully");
            } catch {
                toast.error("Failed to deactivate structure");
            }
        }
    };

    const filters: FilterField[] = [
        {
            key: "status",
            label: "Status",
            type: "multiselect",
            placeholder: "Select status",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
                { label: "Active", value: "active" },
                { label: "Inactive", value: "inactive" },
            ],
        },
    ];

    const actions: ActionButton[] = [
        {
            label: "Add Structure",
            icon: <Plus className="h-4 w-4" />,
            variant: "default",
            onClick: () => {
                setSelectedStructure(null);
                setInitialParentId(null);
                setModalOpen(true);
            },
        },
    ];

    return (
        <>
            <TableLayout
                title="Structure"
                description={
                    isLoading
                        ? "Loading structures…"
                        : `${totalCount} structure${totalCount === 1 ? "" : "s"} total`
                }
                actions={actions}
                filters={filters}
                filterColumnsPerRow={1}
                showToggleHierarchyNode={true}
                toggleHierarchyNode={toggleHierarchyView}
                setToggleHierarchyNode={setToggleHierarchyView}
            >
                {!toggleHierarchyView ? (
                    <DataTable
                        columns={columns}
                        data={structures}
                        totalPageCount={Math.max(1, totalPages)}
                        handlePagination={handlePagination}
                        tablePageSize={pageSize}
                        currentIndex={pageIndex}
                    />
                ) : (
                    <StructureHierarchyD3Tree data={structures} />
                )}
            </TableLayout>
            <CreateStructureModal
                isOpen={isModalOpen}
                onClose={() => {
                    setModalOpen(false);
                    setSelectedStructure(null);
                    setInitialParentId(null);
                }}
                structure={selectedStructure}
                initialParentId={initialParentId}
            />
        </>
    );
}
