"use client";

import { useEffect, useState } from "react";

export type CountdownState = "UPCOMING" | "LIVE" | "COMPLETED";

export interface Countdown {
  state: CountdownState;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** 1-based day of the event while it is live. */
  liveDay: number;
}

const DAY_MS = 86_400_000;

function compute(target: number, end: number, now: number): Countdown {
  if (now < target) {
    const diff = target - now;
    return {
      state: "UPCOMING",
      days: Math.floor(diff / DAY_MS),
      hours: Math.floor((diff % DAY_MS) / 3_600_000),
      minutes: Math.floor((diff % 3_600_000) / 60_000),
      seconds: Math.floor((diff % 60_000) / 1000),
      liveDay: 0,
    };
  }
  const zero = { days: 0, hours: 0, minutes: 0, seconds: 0 };
  if (now < end) return { state: "LIVE", ...zero, liveDay: Math.floor((now - target) / DAY_MS) + 1 };
  return { state: "COMPLETED", ...zero, liveDay: 0 };
}

/**
 * Ticks every second. Same rules as before: the event ends at end_datetime,
 * or six days after the start when no end is given. Null until a start is known.
 */
export function useEventCountdown(targetIso?: string | null, endIso?: string | null): Countdown | null {
  const [value, setValue] = useState<Countdown | null>(null);

  useEffect(() => {
    if (!targetIso) return;
    const target = new Date(targetIso).getTime();
    const end = endIso ? new Date(endIso).getTime() : target + 6 * DAY_MS;
    const tick = () => setValue(compute(target, end, Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetIso, endIso]);

  return targetIso ? value : null;
}
