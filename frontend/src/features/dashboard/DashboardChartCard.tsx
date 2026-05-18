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
    <div className="flex h-full min-h-[200px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-muted-foreground/20 bg-muted/30 px-6 py-10">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <BarChart3 className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="text-sm text-muted-foreground text-center">{message}</p>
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
        "overflow-hidden rounded-2xl border border-white/60 bg-white/80 shadow-md backdrop-blur-sm",
        "transition-all duration-300 hover:shadow-lg hover:border-[#094C81]/10",
        className
      )}
    >
      <CardHeader className="border-b border-muted/40 bg-gradient-to-r from-muted/30 to-transparent pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#094C81] to-[#0ea5e9] shadow-sm">
            <Icon className="h-4 w-4 text-white" strokeWidth={2.25} />
          </div>
          <div className="min-w-0 space-y-0.5">
            <CardTitle className="text-base font-semibold text-golden-dark">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="text-xs leading-relaxed">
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
