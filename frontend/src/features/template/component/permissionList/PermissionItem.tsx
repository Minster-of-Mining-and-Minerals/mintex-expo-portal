import React from "react";
import { ToggleLeft, ToggleRight } from "lucide-react";
import { Permission } from "../../types/permission";

interface PermissionItemProps {
  permission: Permission;
  onToggle: (id: string) => Promise<void>;
  isToggling: boolean;
}

export const PermissionItem: React.FC<PermissionItemProps> = ({
  permission,
  onToggle,
  isToggling,
}) => {
  const isActive = !!permission.is_active;

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await onToggle(permission.permission_id);
  };

  return (
    <div className="flex items-center justify-between py-2 px-3.5 border border-[rgba(212,175,55,0.2)] bg-[#0D1829] rounded-xl hover:bg-[rgba(212,175,55,0.12)] transition-colors">
      <div className="flex items-center space-x-3 flex-1">
        <span className="text-sm font-medium text-white capitalize">
          {permission.action.replace("_", " ")}
        </span>
      </div>

      <button
        className={`p-0 transition-all duration-200 ${
          isActive ? "text-green-600" : "text-gray-400"
        }`}
        onClick={handleToggle}
        disabled={isToggling}
        title={isActive ? "Deactivate permission" : "Activate permission"}
      >
        {isToggling ? (
          <div className="w-10 h-10 flex items-center justify-center">
            <div className="h-6 w-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
          </div>
        ) : isActive ? (
          <ToggleRight className="h-10 w-10 text-green-600 hover:text-green-700" />
        ) : (
          <ToggleLeft className="h-10 w-10 text-gray-400 hover:text-gray-600" />
        )}
      </button>
    </div>
  );
};
