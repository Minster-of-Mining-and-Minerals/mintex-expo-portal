"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface IssueDetailCollapsibleProps {
  title: string;
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}

export function IssueDetailCollapsible({
  title,
  count,
  defaultOpen = false,
  children,
  className,
}: IssueDetailCollapsibleProps) {
  return (
    <Collapsible
      defaultOpen={defaultOpen}
      className={cn("rounded-lg border border-border bg-card", className)}
    >
      <CollapsibleTrigger className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors [&[data-state=open]>svg]:rotate-180">
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
        <span className="flex-1 font-semibold text-foreground">{title}</span>
        {count != null && count > 0 && (
          <Badge variant="secondary" className="tabular-nums">
            {count}
          </Badge>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-border px-4 py-4 space-y-3">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
