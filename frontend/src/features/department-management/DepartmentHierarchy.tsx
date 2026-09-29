"use client";

import React, { useRef, useEffect, useState, useMemo } from "react";
import Tree, { RawNodeDatum } from "react-d3-tree";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectContent,
  SelectValue,
} from "@/components/ui/select";
import type { D3TreeNode } from "@/types/d3treeNode";
import { PermissionKey } from "@/lib/permissions";
import { buildDepartmentTree } from "@/utils/buildDepartmentTree";
import type { Department } from "@/redux/types/department";
import { PermissionGuard } from "@/utils/PermissionGuard";
import { CreateDepartmentModal } from "./modals/CreateDepartmentModal";
import { GitForkIcon } from "lucide-react";
import { useRouter } from "@/i18n/navigation";

function convertToD3Tree(node: Department): D3TreeNode {
  return {
    name: node.name || "Unnamed",
    attributes: {
      node_id: node.department_id,
      parent_id: node.parent_id ?? null,
      parent_name: node.parent?.name || null,
      level: node.level,
      is_active: node.is_active,
    },
    children: node.children?.length
      ? node.children.map(convertToD3Tree)
      : undefined,
  };
}

type CustomNodeProps = {
  nodeDatum: D3TreeNode & { __rd3t?: { collapsed?: boolean } };
  toggleNode: () => void;
  onAddChild?: (parentId: string) => void;
  onViewDetail?: (departmentId: string) => void;
  permissions?: PermissionKey[];
};

const CustomNode: React.FC<CustomNodeProps> = ({
  nodeDatum,
  toggleNode,
  onAddChild,
  onViewDetail,
  permissions = [],
}) => {
  const nodeId = nodeDatum.attributes?.node_id as string | undefined;
  const isVirtualRoot = nodeId === "__root__";
  const hasChildren = !!nodeDatum.children?.length;
  const isActive = nodeDatum.attributes?.is_active ?? true;
  const isCollapsed = nodeDatum.__rd3t?.collapsed ?? false;

  const handleViewDetail = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onViewDetail && nodeId && !isVirtualRoot) {
      onViewDetail(nodeId);
    }
  };

  const handleAddChild = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onAddChild && nodeId && !isVirtualRoot) {
      onAddChild(nodeId);
    }
  };

  if (isVirtualRoot) {
    return (
      <g>
        {hasChildren && (
          <g transform="translate(-160, -70)">
            <foreignObject x={-10} y={-10} width={20} height={20}>
              <button
                type="button"
                onClick={toggleNode}
                className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#073954] text-sm font-semibold text-white hover:bg-[#0a4d70]"
              >
                {isCollapsed ? "+" : "−"}
              </button>
            </foreignObject>
          </g>
        )}
        <foreignObject x={-80} y={-30} width={160} height={60}>
          <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white/90 px-3 text-center text-sm font-semibold text-[#073954]">
            {nodeDatum.name}
          </div>
        </foreignObject>
      </g>
    );
  }

  return (
    <g>
      {hasChildren && (
        <g transform="translate(-160, -70)">
          <foreignObject x={-10} y={-10} width={20} height={20}>
            <button
              type="button"
              onClick={toggleNode}
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#073954] text-sm font-semibold text-white hover:bg-[#0a4d70]"
            >
              {isCollapsed ? "+" : "−"}
            </button>
          </foreignObject>
        </g>
      )}
      <foreignObject x={-150} y={-90} width={300} height={150}>
        <div className="flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-lg transition-all hover:border-[#073954] hover:shadow-xl">
          <div className="mb-3 flex items-start justify-between">
            <h3 className="line-clamp-2 flex-1 pr-2 text-base font-semibold text-[#073954]">
              {nodeDatum.name}
            </h3>
            <span
              className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                isActive ? "bg-green-100 text-green-900" : "bg-red-100 text-red-900"
              }`}
            >
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>
          {nodeDatum.attributes?.parent_name && (
            <div className="mb-2 flex w-fit items-center gap-1.5 rounded-md bg-golden-50 px-2 py-0.5 text-[11px] text-[#073954]/70">
              <GitForkIcon className="h-3 w-3 rotate-180" />
              <span>Parent: {nodeDatum.attributes.parent_name}</span>
            </div>
          )}
          <p className="mb-2 text-xs text-muted-foreground">
            Level {nodeDatum.attributes?.level}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleViewDetail}
              className="flex-1 rounded-lg bg-gray-100 py-2 text-xs font-semibold text-[#073954] transition-colors hover:bg-gray-200"
            >
              View
            </button>
            <PermissionGuard requireAll={permissions}>
              <button
                type="button"
                onClick={handleAddChild}
                className="flex-1 rounded-lg bg-[#073954] py-2 text-xs font-semibold text-white hover:bg-[#0a4d70]"
              >
                Add child
              </button>
            </PermissionGuard>
          </div>
        </div>
      </foreignObject>
    </g>
  );
};

interface DepartmentHierarchyProps {
  structureId: string;
  data: Department[];
  isLoading?: boolean;
}

export default function DepartmentHierarchy({
  structureId,
  data,
  isLoading = false,
}: DepartmentHierarchyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [selectedRootId, setSelectedRootId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedParentId, setSelectedParentId] = useState("");

  const handleViewDetail = (departmentId: string) => {
    router.push(`/structures/${structureId}/departments/${departmentId}`);
  };

  const handleAddChild = (parentId: string) => {
    setSelectedParentId(parentId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedParentId("");
  };

  const rootNodes = useMemo(() => buildDepartmentTree(data ?? []), [data]);
  const d3TreeData = useMemo(() => rootNodes.map(convertToD3Tree), [rootNodes]);

  const rootOptions = useMemo(
    () =>
      rootNodes.map((n) => ({
        value: n.department_id,
        label: n.name,
      })),
    [rootNodes]
  );

  useEffect(() => {
    if (
      rootOptions.length > 0 &&
      (!selectedRootId ||
        !rootOptions.find((opt) => opt.value === selectedRootId))
    ) {
      setSelectedRootId(rootOptions[0].value);
    }
  }, [rootOptions, selectedRootId]);

  const selectedTree = useMemo((): D3TreeNode[] | null => {
    if (!d3TreeData.length) return null;

    if (d3TreeData.length === 1) {
      return [d3TreeData[0]];
    }

    if (selectedRootId) {
      const node = d3TreeData.find(
        (n) => n.attributes?.node_id === selectedRootId
      );
      if (node) return [node];
    }

    return [
      {
        name: "All departments",
        attributes: {
          node_id: "__root__",
          parent_id: null,
          level: 0,
          is_active: true,
        },
        children: d3TreeData,
      },
    ];
  }, [d3TreeData, selectedRootId]);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setDimensions({ width, height });
        setTranslate({ x: width / 2, y: 80 });
      }
    };
    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, [selectedTree]);

  const createPermission: PermissionKey[] = ["DEPARTMENTS:CREATE"];

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center py-12">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-[#073954]" />
          <p className="text-lg text-[#073954]">Loading department tree…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full space-y-4">
        <div
          ref={containerRef}
          className="relative min-h-[600px] w-full overflow-hidden rounded-lg border border-gray-200 bg-[#F9FBFC]"
          style={{ position: "relative" }}
        >
          {rootOptions.length > 1 && (
            <div className="pointer-events-none absolute left-0 top-0 z-10 flex w-full items-center justify-between p-4">
              <div className="pointer-events-auto w-[350px] rounded-lg border border-gray-100 bg-white/80 p-4 shadow-sm backdrop-blur-sm">
                <Label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-secondary">
                  Select root department
                </Label>
                <Select value={selectedRootId} onValueChange={setSelectedRootId}>
                  <SelectTrigger className="h-10 w-full rounded-md border border-gray-200 bg-white px-4 py-3">
                    <SelectValue placeholder="Select root" />
                  </SelectTrigger>
                  <SelectContent>
                    {rootOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <style>{`.rd3t-link { stroke: #CBD5E1 !important; stroke-width: 2.5px !important; fill: none !important; }`}</style>

          {selectedTree && selectedTree.length > 0 ? (
            <div
              className="h-full w-full"
              style={{ width: "100%", height: dimensions.height || 600 }}
            >
              <Tree
                data={selectedTree as unknown as RawNodeDatum[]}
                translate={translate}
                orientation="vertical"
                pathFunc="straight"
                separation={{ siblings: 2.5, nonSiblings: 2 }}
                nodeSize={{ x: 220, y: 250 }}
                zoom={0.75}
                scaleExtent={{ min: 0.1, max: 2 }}
                enableLegacyTransitions
                transitionDuration={300}
                renderCustomNodeElement={(props) => (
                  <CustomNode
                    nodeDatum={
                      props.nodeDatum as unknown as D3TreeNode & {
                        __rd3t?: { collapsed?: boolean };
                      }
                    }
                    toggleNode={props.toggleNode}
                    onViewDetail={handleViewDetail}
                    onAddChild={handleAddChild}
                    permissions={createPermission}
                  />
                )}
              />
            </div>
          ) : (
            <div className="flex min-h-[400px] items-center justify-center py-12">
              <p className="text-lg font-medium text-muted-foreground">
                No departments yet. Create a root department to get started.
              </p>
            </div>
          )}
        </div>
      </div>

      {isModalOpen && selectedParentId && (
        <CreateDepartmentModal
          key={`addChild-${selectedParentId}`}
          isOpen
          onClose={handleCloseModal}
          structureId={structureId}
          mode="addChild"
          parentId={selectedParentId}
        />
      )}
    </>
  );
}
