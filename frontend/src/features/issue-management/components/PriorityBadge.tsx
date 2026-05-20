"use client";

import { Badge } from "@/components/ui/badge";
import type { IssuePriority } from "@/redux/types/issue";

export function PriorityBadge({ priority }: { priority?: IssuePriority | null }) {
  if (!priority) {
    return <Badge variant="outline">No priority</Badge>;
  }
  return (
    <Badge
      className="text-white border-0"
      style={{ backgroundColor: priority.color }}
    >
      {priority.name}
    </Badge>
  );
}
