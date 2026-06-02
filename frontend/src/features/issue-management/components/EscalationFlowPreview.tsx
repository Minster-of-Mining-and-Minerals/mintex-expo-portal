"use client";

import { ArrowDown, Building2, GitBranch, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EscalationPreviewData } from "@/redux/types/issue";

export type { EscalationPreviewStep, EscalationPreviewData } from "@/redux/types/issue";

interface EscalationFlowPreviewProps {
  data?: EscalationPreviewData | null;
  isLoading?: boolean;
  className?: string;
}

export function EscalationFlowPreview({
  data,
  isLoading,
  className,
}: EscalationFlowPreviewProps) {
  if (isLoading) {
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 rounded-lg border bg-muted/30 p-6 text-sm text-muted-foreground",
          className
        )}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Simulating escalation path…
      </div>
    );
  }

  if (!data) {
    return (
      <div
        className={cn(
          "rounded-lg border border-dashed p-6 text-sm text-muted-foreground text-center",
          className
        )}
      >
        Select a start structure and department, then click Preview to visualize the
        escalation path.
      </div>
    );
  }

  const startLabel = data.start
    ? `${data.start.department_name || "Department"} · ${data.start.structure_name || "Structure"}`
    : "Complaint origin";

  return (
    <div className={cn("rounded-lg border bg-white p-4 space-y-4", className)}>
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#094C81] text-white text-xs font-bold">
          1
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-muted-foreground">
            Complaint starts at
          </p>
          <p className="font-semibold text-[#094C81]">{startLabel}</p>
        </div>
      </div>

      {data.path.length === 0 ? (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md p-3">
          No further upward escalation steps from this location with the current
          rules (may already be at top level).
        </p>
      ) : (
        <ol className="space-y-0">
          {data.path.map((step, index) => (
            <li key={`${step.to_structure_id}-${index}`}>
              <div className="flex justify-center py-1">
                <ArrowDown className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white text-xs font-bold">
                  {index + 2}
                </div>
                <div className="flex-1 rounded-md border p-3 bg-muted/20">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <GitBranch className="h-4 w-4 text-[#094C81]" />
                    <span className="font-medium">
                      {step.to_department_name || "Department"}
                    </span>
                    {step.cross_structure && (
                      <span className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                        Cross-structure
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Building2 className="h-3 w-3" />
                    {step.to_structure_name || "Structure"}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {data.snapshot && (
        <div className="text-xs text-muted-foreground border-t pt-3">
          Mode:{" "}
          <span className="font-medium text-foreground">
            {String(data.snapshot.escalation_mode || "NORMAL_FLOW")}
          </span>
          {Boolean(data.snapshot.auto_escalate_enabled) && (
            <span className="ml-2">
              · Auto after {String(data.snapshot.auto_escalate_after_hours || "?")}h
            </span>
          )}
        </div>
      )}
    </div>
  );
}

