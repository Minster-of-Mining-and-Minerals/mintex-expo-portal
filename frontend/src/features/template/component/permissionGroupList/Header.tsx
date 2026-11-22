import React from "react";
import { Shield } from "lucide-react";

interface CreatePermissionGroupHeaderProps {
  isEditMode: boolean;
}

export const CreatePermissionGroupHeader: React.FC<CreatePermissionGroupHeaderProps> = ({
  isEditMode,
}) => (
  <div className="flex rounded-xl items-center justify-between p-6 border border-border bg-card text-slate-900 mb-6">
    <div className="flex items-center space-x-3">
      <div className="p-3 bg-slate-100 border border-border text-primary rounded-xl">
        <Shield className="h-6 w-6" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isEditMode ? "Edit Permission Group" : "Create New Permission Group"}
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          {isEditMode
            ? "Update permission group settings and access levels"
            : "Define permission group settings and access levels"}
        </p>
      </div>
    </div>
  </div>
);
