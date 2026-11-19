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
    <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-golden-classic/25 bg-white/5 px-6 py-10">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-golden-classic/10 text-golden-classic">
        <BarChart3 className="h-5 w-5" />
      </div>
      <p className="text-sm text-amber-200/70 text-center font-medium">{message}</p>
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
        "overflow-hidden rounded-2xl border border-golden-classic/20 bg-[#0D1F3C]/90 shadow-xl backdrop-blur-sm",
        "transition-all duration-300 hover:shadow-2xl hover:border-golden-classic/60 hover:bg-[#0D1F3C]",
        className
      )}
    >
      <CardHeader className="border-b border-golden-classic/15 bg-transparent pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-golden-classic/40 bg-golden-classic/15 text-golden-classic shadow-sm">
            <Icon className="h-4 w-4" strokeWidth={2.25} />
          </div>
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-base font-semibold text-golden-classic">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="text-xs text-amber-100/80 leading-relaxed font-medium">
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
