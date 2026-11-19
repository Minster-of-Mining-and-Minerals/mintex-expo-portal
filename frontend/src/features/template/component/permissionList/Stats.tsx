import React from "react";
import { Shield, Activity, Settings } from "lucide-react";
import { PermissionStats as StatsType } from "../../types/permission";

interface PermissionStatsProps {
  stats: StatsType;
}

export const PermissionStats: React.FC<PermissionStatsProps> = ({ stats }) => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
    {/* Total Card */}
    <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl shadow-xl text-white">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[#9CA3AF]">
              Total Permissions
            </p>
            <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
          </div>
          <div className="p-3 bg-[rgba(212,175,55,0.15)] border border-[rgba(212,175,55,0.3)] text-[#F0D77A] rounded-xl">
            <Shield className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>

    {/* Active Card */}
    <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl shadow-xl text-white">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[#9CA3AF]">Active</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{stats.active}</p>
          </div>
          <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl">
            <Activity className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>

    {/* Inactive Card */}
    <div className="bg-[#0D1829] border border-[rgba(212,175,55,0.25)] rounded-2xl shadow-xl text-white">
      <div className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[#9CA3AF]">Inactive</p>
            <p className="text-2xl font-bold text-rose-400 mt-1">{stats.inactive}</p>
          </div>
          <div className="p-3 bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-xl">
            <Settings className="h-6 w-6" />
          </div>
        </div>
      </div>
    </div>
  </div>
);
