"use client";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import React, { useState } from "react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useGetRolesQuery } from "@/redux/api/roleApi";
import {
  useCreateUserMutation,
} from "@/redux/api/userApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { CreateUserPayload, UserGender } from "@/redux/types/user";
import { Check, ChevronDown, XIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

const NO_DEPARTMENT_VALUE = "__none__";

interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
}
export const CreateUserModal: React.FC<CreateUserModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [fullName, setFullName] = useState("");
  const [gender, setGender] = useState<UserGender | "">("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const { data: rolesResponse } = useGetRolesQuery({ ...LIST_ALL_PARAMS, is_active: true });
  const roles = rolesResponse?.data ?? [];

  const [createUser, { isLoading }] = useCreateUserMutation();

  const handleSubmit = async () => {
    if (!fullName || !email || !gender || !selectedRoles.length) {
      toast.error("Please fill all required fields");
      return;
    }

    const payload: CreateUserPayload = {
      full_name: fullName,
      gender,
      email,
      role_ids: selectedRoles,
      phone_number: phoneNumber || undefined,
    };

    try {
      await createUser(payload).unwrap();
      toast.success("User created successfully!");
      handleClose();
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to create user");
    }
  };

  const handleClose = () => {
    setFullName("");
    setGender("");
    setEmail("");
    setPhoneNumber("");
    setSelectedRoles([]);
    setSelectedRoles([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AdminDialog size="lg" title="Create User" onClose={handleClose}>
        {/* Content */}
        <div className="w-full flex flex-col space-y-4">
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="mb-1.5">
                Full Name <span className="text-red-500">*</span>
              </Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="John Doe"
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              <Label className="mb-1.5">
                Phone Number
              </Label>
              <Input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+251 9xxxxxxx"
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              <Label className="mb-1.5">
                Gender <span className="text-red-500">*</span>
              </Label>
              <Select
                value={gender}
                onValueChange={(val) => setGender(val as UserGender)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border text-slate-900">
                  <SelectItem value="MALE" className="text-slate-900 hover:bg-slate-50 hover:text-slate-900">Male</SelectItem>
                  <SelectItem value="FEMALE" className="text-slate-900 hover:bg-slate-50 hover:text-slate-900">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="mb-1.5">
                Email <span className="text-red-500">*</span>
              </Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full"
              />
            </div>

            <div className="w-full space-y-2">
              <Label className="mb-1.5">
                Role <span className="text-red-500">*</span>
              </Label>
              <Popover modal>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="w-full max-h-28 min-h-9 h-fit border border-border p-2 rounded-md text-slate-900 bg-card hover:bg-slate-50 focus:outline-none focus:ring-1 focus:ring-ring transition-all duration-200"
                  >
                    <div className="flex flex-wrap items-center gap-2 w-full">
                      {selectedRoles.length === 0 && (
                        <span className="text-sm w-full justify-between text-slate-500 flex items-center gap-2">
                          Select Role
                          <ChevronDown className="h-4 w-4 ml-auto" />
                        </span>
                      )}

                      {selectedRoles.map((roleId) => {
                        const r = roles.find(
                          (rr: any) => rr.role_id === roleId
                        );
                        if (!r) return null;

                        return (
                          <span
                            key={roleId}
                            className="inline-flex items-center gap-1 rounded-md justify-center bg-slate-100 text-primary border border-border pl-2 text-xs"
                          >
                            <span className="truncate max-w-[120px] py-1">
                              {r.name}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRoles((prev) =>
                                  prev.filter((id) => id !== roleId)
                                );
                              }}
                              className="flex px-1 rounded-r-md items-center justify-center py-1 hover:text-red-800 hover:bg-red-100 transition-colors"
                            >
                              <XIcon className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })}
                      {selectedRoles.length > 0 && (
                        <ChevronDown className="h-4 w-4 ml-auto text-slate-500" />
                      )}
                    </div>
                  </button>
                </PopoverTrigger>

                <PopoverContent
                  className="w-[300px] p-2 bg-card border border-border text-slate-900"
                  align="start"
                >
                  <div className="max-h-64 overflow-y-auto">
                    {roles
                      .filter((r: any) => !selectedRoles.includes(r.role_id))
                      .map((r: any) => (
                        <button
                          key={r.role_id}
                          type="button"
                          onClick={() => {
                            setSelectedRoles((prev) => [...prev, r.role_id]);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded-md cursor-pointer transition-colors"
                        >
                          <span className="block truncate">{r.name}</span>
                        </button>
                      ))}
                    {roles.filter(
                      (r: any) => !selectedRoles.includes(r.role_id)
                    ).length === 0 && (
                        <div className="px-3 py-2 text-sm text-slate-500 text-center">
                          All roles selected
                        </div>
                      )}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        <DialogActions className="mt-6">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={isLoading} className="min-w-24">
            {isLoading ? "Creating..." : "Create"}
          </Button>
        </DialogActions>
    </AdminDialog>
  );
};
