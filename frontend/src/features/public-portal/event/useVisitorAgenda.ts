"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";

/** Same storage key and messages the event page has always used. */
const STORAGE_KEY = "mintex_visitor_agenda";
const CHANGE_EVENT = "mintex-agenda-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** The visitor's saved programme ids, kept in localStorage (shared by all open tabs). */
export function useVisitorAgenda() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const agenda = useMemo(() => parse(raw), [raw]);

  const toggle = useCallback(
    (progId: string, title: string) => {
      let updated: string[];
      if (agenda.includes(progId)) {
        updated = agenda.filter((id) => id !== progId);
        toast.info(`Removed "${title}" from your personal agenda`);
      } else {
        updated = [...agenda, progId];
        toast.success(`Saved "${title}" to your personal agenda!`);
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Storage full or blocked: nothing more we can do.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [agenda]
  );

  const isSaved = useCallback((id: string) => agenda.includes(id), [agenda]);
  return { agenda, isSaved, toggle };
}
