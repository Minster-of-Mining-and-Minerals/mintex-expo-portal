"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import {
  useAssignUsersToDepartmentMutation,
  useGetDepartmentByIdQuery,
} from "@/redux/api/departmentApi";
import { useGetUsersQuery } from "@/redux/api/userApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { Department } from "@/redux/types/department";

interface AssignUsersToDepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  department: Department | null;
  structureId: string;
}

export function AssignUsersToDepartmentModal({
  isOpen,
  onClose,
  department,
  structureId,
}: AssignUsersToDepartmentModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const departmentId = department?.department_id;

  const { data: departmentDetail } = useGetDepartmentByIdQuery(
    departmentId ?? "",
    { skip: !isOpen || !departmentId }
  );

  const { data: usersResponse, isLoading } = useGetUsersQuery(
    { ...LIST_ALL_PARAMS, structure_id: structureId },
    { skip: !isOpen || !structureId }
  );
  const [assignUsers, { isLoading: isAssigning }] =
    useAssignUsersToDepartmentMutation();

  const assignedUserIds = useMemo(() => {
    const assigned = departmentDetail?.users ?? department?.users ?? [];
    return new Set(assigned.map((u) => u.user_id));
  }, [departmentDetail?.users, department?.users]);

  const eligibleUsers = useMemo(() => {
    const list = usersResponse?.data ?? [];
    return list.filter(
      (u) =>
        u.is_active &&
        u.department_id !== department?.department_id &&
        !assignedUserIds.has(u.user_id)
    );
  }, [usersResponse?.data, department?.department_id, assignedUserIds]);

  const toggle = (userId: string) => {
    setSelected((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const onSubmit = async () => {
    if (!department || !selected.length) {
      toast.error("Select at least one user");
      return;
    }
    try {
      await assignUsers({
        department_id: department.department_id,
        user_ids: selected,
      }).unwrap();
      toast.success("Users assigned to department");
      setSelected([]);
      onClose();
    } catch (error: unknown) {
      const err = error as { data?: { message?: string } };
      toast.error(err?.data?.message || "Failed to assign users");
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSelected([]);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign users to {department?.name}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Only active structure users who are not already in this department are
          shown. Users assigned elsewhere can be moved here.
        </p>
        {isLoading ? (
          <p className="py-4 text-sm text-muted-foreground">Loading users…</p>
        ) : eligibleUsers.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            No users available to assign. Everyone in this structure is already
            in this department or inactive.
          </p>
        ) : (
          <ul className="max-h-64 space-y-2 overflow-y-auto py-2">
            {eligibleUsers.map((user) => (
              <li
                key={user.user_id}
                className="flex items-center gap-3 rounded-md border px-3 py-2"
              >
                <Checkbox
                  checked={selected.includes(user.user_id)}
                  onCheckedChange={() => toggle(user.user_id)}
                />
                <div>
                  <p className="text-sm font-medium">{user.full_name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={isAssigning || !selected.length}>
            Assign
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
