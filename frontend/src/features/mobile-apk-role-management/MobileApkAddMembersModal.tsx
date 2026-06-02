"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useGetUsersQuery } from "@/redux/api/userApi";
import { useAddUsersToMobileApkRoleMutation } from "@/redux/api/mobileApkRoleApi";
import type { MobileApkRoleCode } from "@/redux/types/mobileApkRole";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { UserNameCell } from "@/components/common/UserNameCell";

interface MobileApkAddMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  roleCode: MobileApkRoleCode;
  existingUserIds: string[];
}

export function MobileApkAddMembersModal({
  isOpen,
  onClose,
  roleCode,
  existingUserIds,
}: MobileApkAddMembersModalProps) {
  const [userSearch, setUserSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const { data: usersResponse, isLoading } = useGetUsersQuery({
    search: userSearch || undefined,
    page: 1,
    limit: 500,
  });

  const [addUsers, { isLoading: isAdding }] = useAddUsersToMobileApkRoleMutation();

  const allUsers = usersResponse?.data ?? [];
  const filteredUsers = allUsers.filter((u) => !existingUserIds.includes(u.user_id));

  const toggleUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSave = async () => {
    if (!selectedUserIds.length) {
      toast.error("Select at least one user");
      return;
    }
    try {
      await addUsers({ code: roleCode, user_ids: selectedUserIds }).unwrap();
      toast.success("Users assigned to role");
      handleClose();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to assign users"
      );
    }
  };

  const handleClose = () => {
    setSelectedUserIds([]);
    setUserSearch("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl bg-white max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-golden-dark text-xl font-bold">
            Add users to role
          </DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search users…"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex-1 overflow-y-auto min-h-[240px] border rounded-lg">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground text-center">
              No users available to add.
            </p>
          ) : (
            <ul className="divide-y">
              {filteredUsers.map((user) => {
                const selected = selectedUserIds.includes(user.user_id);
                return (
                  <li key={user.user_id}>
                    <button
                      type="button"
                      onClick={() => toggleUser(user.user_id)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-left hover:bg-muted/50 ${
                        selected ? "bg-golden-soft/20" : ""
                      }`}
                    >
                      <UserNameCell
                        fullName={user.full_name}
                        profileImage={user.profile_image}
                      />
                      <span className="text-xs text-muted-foreground">
                        {user.apk_role ? `Current: ${user.apk_role}` : "Unassigned"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isAdding || selectedUserIds.length === 0}
          >
            {isAdding ? "Adding…" : `Add ${selectedUserIds.length || ""} user(s)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
