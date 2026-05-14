"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useGetUsersQuery } from "@/redux/api/userApi";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { useRegisterParticipantsMutation } from "@/redux/api/eventParticipantApi";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Search, Loader2, Building2 } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AssignParticipantModalProps {
  isOpen: boolean;
  onClose: () => void;
  scheduleId: string;
}

export const AssignParticipantModal: React.FC<AssignParticipantModalProps> = ({
  isOpen,
  onClose,
  scheduleId,
}) => {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedStructureId, setSelectedStructureId] = useState<string | undefined>(currentUser?.structure_id || undefined);

  const { data: structures = [], isLoading: isLoadingStructures } = useGetStructuresQuery(
    currentUser?.structure?.structure_id ? { parent_id: currentUser.structure.structure_id } : undefined
  );

  const filteredStructures = structures; // API already handles recursive filtering via parent_id

  const { data: usersData, isLoading: isLoadingUsers } = useGetUsersQuery({
    search,
    limit: 100,
    structure_id: selectedStructureId,
  }, { skip: !selectedStructureId && currentUser?.structure_id });

  const [registerParticipants, { isLoading: isRegistering }] = useRegisterParticipantsMutation();

  const handleToggleUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (usersData) {
      const allIds = usersData.map((u: any) => u.user_id);
      if (selectedUserIds.length === allIds.length) {
        setSelectedUserIds([]);
      } else {
        setSelectedUserIds(allIds);
      }
    }
  };

  const handleSubmit = async () => {
    if (selectedUserIds.length === 0) {
      toast.error("Please select at least one user");
      return;
    }

    try {
      await registerParticipants({
        schedule_id: scheduleId,
        user_ids: selectedUserIds,
      }).unwrap();
      toast.success("Participants assigned successfully");
      onClose();
      setSelectedUserIds([]);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to assign participants");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Assign Participants</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Building2 className="h-4 w-4 text-gray-500" />
              Select Structure
            </label>
            <Select
              value={selectedStructureId}
              onValueChange={(val) => {
                setSelectedStructureId(val);
                setSelectedUserIds([]); // Clear selection when structure changes
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a government structure" />
              </SelectTrigger>
              <SelectContent>
                {filteredStructures.map((s: any) => (
                  <SelectItem key={s.structure_id} value={s.structure_id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              disabled={!selectedStructureId}
            />
          </div>

          <div className="flex items-center justify-between px-2">
            <span className="text-sm text-gray-500">
              {selectedUserIds.length} users selected
            </span>
            <Button variant="ghost" size="sm" onClick={handleSelectAll}>
              {usersData && selectedUserIds.length === usersData.length ? "Deselect All" : "Select All"}
            </Button>
          </div>

          <ScrollArea className="h-[300px] border rounded-md p-2">
            {!selectedStructureId ? (
              <div className="flex flex-col items-center justify-center h-full text-sm text-gray-500 space-y-2">
                <Building2 className="h-8 w-8 opacity-20" />
                <p>Please select a structure first</p>
              </div>
            ) : isLoadingUsers ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
              </div>
            ) : usersData && usersData.length > 0 ? (
              <div className="space-y-2">
                {usersData.map((user: any) => (
                  <div
                    key={user.user_id}
                    className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-md cursor-pointer transition-colors"
                    onClick={() => handleToggleUser(user.user_id)}
                  >
                    <Checkbox
                      checked={selectedUserIds.includes(user.user_id)}
                      onCheckedChange={() => handleToggleUser(user.user_id)}
                    />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{user.full_name}</span>
                      <span className="text-xs text-gray-500">{user.email}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-gray-500">
                No users found in this structure
              </div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isRegistering || selectedUserIds.length === 0}>
            {isRegistering ? "Assigning..." : "Assign Participants"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
