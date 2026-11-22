import React from "react";
import { Shield, Activity, Settings } from "lucide-react";
import { PermissionStats as StatsType } from "../../types/permission";

interface PermissionStatsProps {
  stats: StatsType;
}

export const PermissionStats: React.FC<PermissionStatsProps> = ({ stats }) => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
    {/* Total Card */}
    <div className="bg-card border border-border rounded-xl text-slate-900">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">
              Total Permissions
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="p-3 bg-slate-100 border border-border text-primary rounded-xl">
            <Shield className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>

    {/* Active Card */}
    <div className="bg-card border border-border rounded-xl text-slate-900">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Active</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">{stats.active}</p>
          </div>
          <div className="p-2 bg-green-100 text-green-800 rounded-lg" aria-hidden="true">
            <Activity className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>

    {/* Inactive Card */}
    <div className="bg-card border border-border rounded-xl text-slate-900">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">Inactive</p>
            <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">{stats.inactive}</p>
          </div>
          <div className="p-2 bg-slate-100 text-slate-700 rounded-lg" aria-hidden="true">
            <Settings className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  </div>
);
