"use client";

import { useEffect, useState } from "react";
import { Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface SlaCountdownProps {
  slaDueAt?: string | null;
  status: string;
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Breached";
  const hours = Math.floor(ms / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h remaining`;
  }
  return `${hours}h ${minutes}m remaining`;
}

export function SlaCountdown({ slaDueAt, status }: SlaCountdownProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (!slaDueAt || ["CLOSED", "RESOLVED"].includes(status)) {
    return null;
  }

  const due = new Date(slaDueAt).getTime();
  const remaining = due - now;
  const breached = remaining <= 0;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-md px-3 py-2 text-sm",
        breached
          ? "bg-red-50 text-red-700 border border-red-200"
          : "bg-amber-50 text-amber-800 border border-amber-200"
      )}
    >
      {breached ? (
        <AlertTriangle className="h-4 w-4 shrink-0" />
      ) : (
        <Clock className="h-4 w-4 shrink-0" />
      )}
      <span>
        SLA: {breached ? "Breached" : formatRemaining(remaining)} (
        {new Date(slaDueAt).toLocaleString()})
      </span>
    </div>
  );
}
