"use client";

import React from "react";
import * as LucideIcons from "lucide-react";

interface DynamicIconProps {
  name: string;
  className?: string;
}

const IconRecord = LucideIcons as unknown as Record<
  string,
  React.ComponentType<{ className?: string }>
>;

export function DynamicIcon({ name, className = "w-6 h-6" }: DynamicIconProps) {
  const pascalName = name.replace(/(^\w|-\w)/g, (clear) =>
    clear.replace("-", "").toUpperCase()
  );

  const IconComponent =
    IconRecord[pascalName] || IconRecord[name] || LucideIcons.ClipboardList;

  return <IconComponent className={className} />;
}
