import React from "react";
import { Shield } from "lucide-react";

export const PermissionHeader: React.FC = () => (
  <div className="flex mb-8 rounded-2xl items-center justify-between p-6 border border-[rgba(212,175,55,0.25)] bg-[#0D1829] shadow-xl text-white">
    <div className="flex items-center space-x-3">
      <div className="p-3 bg-[rgba(212,175,55,0.15)] border border-[rgba(212,175,55,0.3)] rounded-xl text-[#F0D77A]">
        <Shield className="h-6 w-6" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Permission Management
        </h2>
        <p className="text-sm text-[#9CA3AF] mt-0.5">
          Manage and configure system permissions
        </p>
      </div>
    </div>
  </div>
);
