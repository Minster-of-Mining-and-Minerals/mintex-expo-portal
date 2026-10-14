"use client";

import type { ReactNode } from "react";
import { BarChart3, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ChartEmptyState({ message = "No data available" }: { message?: string }) {
  return (
    <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/15 bg-white/5 px-6 py-10">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white/40">
        <BarChart3 className="h-5 w-5" />
      </div>
      <p className="text-sm text-white/40 text-center">{message}</p>
    </div>
  );
}

interface DashboardChartCardProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  isEmpty?: boolean;
  emptyMessage?: string;
  contentClassName?: string;
  className?: string;
}

export function DashboardChartCard({
  title,
  description,
  icon: Icon = BarChart3,
  children,
  isEmpty,
  emptyMessage,
  contentClassName,
  className,
}: DashboardChartCardProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden rounded-2xl border border-white/10 bg-[#0D1F3C]/80 shadow-xl backdrop-blur-sm",
        "transition-all duration-300 hover:shadow-2xl hover:border-golden-classic/30",
        className
      )}
    >
      <CardHeader className="border-b border-white/10 bg-transparent pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-golden-classic/30 bg-golden-classic/10 text-golden-classic shadow-sm">
            <Icon className="h-4 w-4" strokeWidth={2.25} />
          </div>
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-base font-semibold text-golden-classic">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="text-xs text-white/50 leading-relaxed">
                {description}
              </CardDescription>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className={cn("pt-5", contentClassName)}>
        {isEmpty ? (
          <ChartEmptyState message={emptyMessage} />
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
