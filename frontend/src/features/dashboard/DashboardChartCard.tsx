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
    <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-slate-50 px-6 py-10">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500" aria-hidden="true">
        <BarChart3 className="h-5 w-5" />
      </div>
      <p className="text-center text-sm text-slate-600">{message}</p>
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
        "overflow-hidden",
        className
      )}
    >
      <CardHeader className="border-b border-border">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-primary" aria-hidden="true">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-base font-semibold text-slate-900">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="text-xs text-slate-600">
                {description}
              </CardDescription>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className={cn(contentClassName)}>
        {isEmpty ? (
          <ChartEmptyState message={emptyMessage} />
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
