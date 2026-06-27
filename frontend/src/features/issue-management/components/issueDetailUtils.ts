import type { ReactNode } from "react";

export function hasDisplayValue(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 && trimmed !== "—";
  }
  return true;
}

export function isEmptyContent(children: ReactNode): boolean {
  if (children == null) return true;
  if (typeof children === "string") return children.trim().length === 0;
  return false;
}
