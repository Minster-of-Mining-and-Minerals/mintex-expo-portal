"use client";

import { Clock } from "lucide-react";

interface TimelineOpenerProps {
  onOpen: () => void;
}

export function TimelineOpener({ onOpen }: TimelineOpenerProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="inline-flex items-center gap-2 rounded-lg border border-[#BFD7EA] bg-white px-3 py-1.5 text-sm font-medium text-[#1E516A] hover:bg-[#E7F3FF] transition-colors"
    >
      <Clock className="h-4 w-4" />
      View timeline
    </button>
  );
}
