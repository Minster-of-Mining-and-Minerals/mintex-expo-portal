"use client";

import { useState } from "react";
import { UserPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useGetDepartmentsQuery } from "@/redux/api/departmentApi";
import { useUpdateUserMutation } from "@/redux/api/userApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import type { User } from "@/redux/types/user";

interface AssignUserDepartmentButtonProps {
  user: User;
  structureId?: string;
}

export function AssignUserDepartmentButton({
  user,
  structureId,
}: AssignUserDepartmentButtonProps) {
  const [open, setOpen] = useState(false);
  const effectiveStructureId = user.structure_id || structureId;

  const { data: departmentsResponse, isLoading: departmentsLoading } =
    useGetDepartmentsQuery(
      {
        ...LIST_ALL_PARAMS,
        structure_id: effectiveStructureId!,
        is_active: true,
      },
      { skip: !open || !effectiveStructureId }
    );

  const [updateUser, { isLoading: isAssigning }] = useUpdateUserMutation();

  if (user.department_id || user.department?.name) {
    return null;
  }

  if (!effectiveStructureId) {
    return null;
  }

  const departments = departmentsResponse?.data ?? [];

  const handleAssign = async (departmentId: string) => {
    try {
      await updateUser({
        id: user.user_id,
        data: { department_id: departmentId },
      }).unwrap();
      toast.success("User assigned to department");
      setOpen(false);
    } catch (error: unknown) {
      const message =
        (error as { data?: { message?: string } })?.data?.message ||
        "Failed to assign department";
      toast.error(message);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-amber-700 hover:text-amber-800 hover:bg-amber-50"
          title="Assign to department"
          onClick={(e) => e.stopPropagation()}
        >
          <UserPlus className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-72 p-0"
        align="start"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b px-3 py-2">
          <p className="text-sm font-medium text-foreground">Assign department</p>
          <p className="text-xs text-muted-foreground truncate">
            {user.full_name}
          </p>
        </div>
        <div className="max-h-56 overflow-y-auto p-1">
          {departmentsLoading ? (
            <div className="flex items-center justify-center py-6 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : departments.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted-foreground text-center">
              No departments in this structure.
            </p>
          ) : (
            departments.map((dept) => (
              <button
                key={dept.department_id}
                type="button"
                disabled={isAssigning}
                className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted disabled:opacity-50"
                onClick={() => handleAssign(dept.department_id)}
              >
                <span className="font-medium">{dept.name}</span>
                {dept.parent?.name && (
                  <span className="block text-xs text-muted-foreground">
                    {dept.parent.name}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
