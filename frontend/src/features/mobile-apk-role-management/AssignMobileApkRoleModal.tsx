"use client";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import {
  useAssignMobileApkRoleMutation,
  useGetMobileApkRolesQuery,
} from "@/redux/api/mobileApkRoleApi";
import type { User } from "@/redux/types/user";
import type { MobileApkRoleCode } from "@/redux/types/mobileApkRole";
import { UserNameCell } from "@/components/common/UserNameCell";

interface AssignMobileApkRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  defaultRole?: MobileApkRoleCode;
}

export function AssignMobileApkRoleModal({
  isOpen,
  onClose,
  user,
  defaultRole,
}: AssignMobileApkRoleModalProps) {
  const { data: roles = [] } = useGetMobileApkRolesQuery();
  const [selectedRole, setSelectedRole] = useState<MobileApkRoleCode | "">("");
  const [assignRole, { isLoading }] = useAssignMobileApkRoleMutation();

  useEffect(() => {
    if (!isOpen) return;
    const initial =
      defaultRole ||
      (user?.apk_role as MobileApkRoleCode | undefined) ||
      "";
    setSelectedRole(initial);
  }, [isOpen, user, defaultRole]);

  const handleSave = async () => {
    if (!user || !selectedRole) {
      toast.error("Please select a mobile APK role");
      return;
    }
    try {
      await assignRole({
        userId: user.user_id,
        apk_role: selectedRole as MobileApkRoleCode,
      }).unwrap();
      toast.success("Mobile APK role assigned");
      onClose();
    } catch (e: unknown) {
      toast.error(
        (e as { data?: { message?: string } })?.data?.message ||
          "Failed to assign role"
      );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader>
          <DialogTitle className="text-golden-dark text-xl font-bold">
            Assign Mobile APK Role
          </DialogTitle>
        </DialogHeader>

        {user && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-3 rounded-lg border p-3 bg-muted/30">
              <UserNameCell
                fullName={user.full_name}
                profileImage={user.profile_image}
              />
              <div className="text-xs text-muted-foreground font-mono">
                {user.user_id}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Mobile APK role</Label>
              <Select
                value={selectedRole}
                onValueChange={(v) => setSelectedRole(v as MobileApkRoleCode)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r.code} value={r.code}>
                      {r.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Each user can have only one mobile APK role. Assigning a new role
                replaces the previous one.
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={isLoading || !selectedRole}
          >
            {isLoading ? "Saving…" : "Save role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
