import React from "react";
import { Shield } from "lucide-react";

export const PermissionHeader: React.FC = () => (
  <div className="flex mb-8 rounded-xl items-center justify-between p-6 border border-border bg-card text-slate-900">
    <div className="flex items-center space-x-3">
      <div className="p-3 bg-slate-100 border border-border rounded-xl text-primary">
        <Shield className="h-6 w-6" />
      </div>
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Permission Management
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage and configure system permissions
        </p>
      </div>
    </div>
  </div>
);
