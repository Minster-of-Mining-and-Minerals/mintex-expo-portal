import React from "react";
import { Shield } from "lucide-react";

interface CreateRoleHeaderProps {
  isEditMode: boolean;
}

export const CreateRoleHeader: React.FC<CreateRoleHeaderProps> = ({
  isEditMode,
}) => (
  <div className="flex rounded-2xl items-center justify-between p-6 border border-[rgba(212,175,55,0.25)] bg-[#0D1829] shadow-xl text-white mb-6">
    <div className="flex items-center space-x-3">
      <div className="p-3 bg-[rgba(212,175,55,0.15)] border border-[rgba(212,175,55,0.3)] text-[#F0D77A] rounded-xl">
        <Shield className="h-6 w-6" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          {isEditMode ? "Edit Role" : "Create New Role"}
        </h2>
        <p className="text-sm text-[#9CA3AF] mt-0.5">
          {isEditMode
            ? "Update role permissions and access levels"
            : "Define role permissions and access levels"}
        </p>
      </div>
    </div>
  </div>
);
