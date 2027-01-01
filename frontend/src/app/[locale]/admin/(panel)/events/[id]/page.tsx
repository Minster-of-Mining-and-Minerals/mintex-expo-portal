"use client";

import React from "react";
import { useParams } from "next/navigation";
import EventDetail from "@/features/event-management/EventDetail";

export default function EventDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="w-full">
      <EventDetail id={id} />
    </div>
  );
}
