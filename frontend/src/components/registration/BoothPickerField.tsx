"use client";

import { useEffect, useMemo, useState } from "react";
import { useGetPublicFloorPlanQuery } from "@/redux/api/eventManagementApi";
import { cn } from "@/lib/utils";

/** Money as shown to exhibitors, e.g. "ETB 45,000". */
export const formatBoothPrice = (amount?: number | string | null, currency?: string) => {
  const n = Number(amount);
  if (!amount || Number.isNaN(n) || n <= 0) return null;
  return `${currency || "ETB"} ${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
};

/**
 * "Booth" field on registration forms: the exhibitor picks one available booth.
 * The value is the booth code (e.g. "A-07"). On submit the server holds the booth (RESERVED)
 * until the registration is approved (allocated) or rejected (released).
 */
export function BoothPickerField({
  fieldKey,
  value,
  onChange,
  error,
  disabled,
}: {
  fieldKey: string;
  value: string;
  onChange: (code: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  const { data, isLoading, isError, refetch } = useGetPublicFloorPlanQuery(undefined, { refetchOnMountOrArgChange: true });
  const areas = useMemo(() => data?.data?.areas ?? [], [data]);

  // When the server says the booth was just taken, reload so the list is current
  useEffect(() => {
    if (error) void refetch();
  }, [error, refetch]);

  const all = useMemo(
    () => areas.flatMap((a) => a.slots.map((s) => ({ ...s, areaId: a.id, areaName: a.name }))),
    [areas]
  );
  const selected = all.find((s) => s.slot_code.toLowerCase() === value.trim().toLowerCase());
  const selectedIsFree = selected?.status === "AVAILABLE";

  const [pickedArea, setPickedArea] = useState("");
  const [open, setOpen] = useState(!value);
  const areaId = pickedArea || selected?.areaId || areas.find((a) => a.slots.some((s) => s.status === "AVAILABLE"))?.id || areas[0]?.id || "";
  const options = all
    .filter((s) => s.areaId === areaId && s.status === "AVAILABLE")
    .sort((a, b) => a.slot_code.localeCompare(b.slot_code, undefined, { numeric: true }));
  const freeIn = (id: string) => all.filter((s) => s.areaId === id && s.status === "AVAILABLE").length;
  const hintId = `${fieldKey}-booth-hint`;

  if (isLoading) return <p className="text-sm text-slate-500">Loading booths…</p>;
  if (isError)
    return (
      <p role="alert" className="text-sm text-red-700">
        Booths could not be loaded.{" "}
        <button type="button" onClick={() => void refetch()} className="font-semibold underline">
          Try again
        </button>
      </p>
    );
  if (all.length === 0) return <p className="text-sm text-slate-600">No booths have been published yet. Leave this empty and our team will contact you.</p>;

  return (
    <div className="space-y-3">
      <p id={hintId} className="text-sm text-slate-600">
        Only available booths are shown. Your booth is held as soon as you submit, and confirmed when your registration is approved.
      </p>

      {value && selected && selectedIsFree && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-3">
          <span className="font-mono text-2xl font-bold text-[#052B40]">{selected.slot_code}</span>
          <span className="flex min-w-[180px] flex-1 flex-col">
            <span className="font-semibold text-[#052B40]">{selected.areaName}</span>
            <span className="text-sm text-slate-700">
              {[selected.dimensions, selected.slot_type, formatBoothPrice(selected.price_amount, selected.currency)].filter(Boolean).join(" · ")}
            </span>
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={`${fieldKey}-booth-picker`}
            className="min-h-11 rounded-full border-[1.5px] border-[#073A55] bg-white px-4 text-sm font-bold text-[#073A55] hover:bg-[#E8F0F4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]"
          >
            {open ? "Done" : "Change booth"}
          </button>
        </div>
      )}

      {value && !selectedIsFree && (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Booth {value} is no longer available. Please choose another booth below.
        </p>
      )}

      {(open || !selectedIsFree) && (
        <div id={`${fieldKey}-booth-picker`} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
          {areas.length > 1 && (
            <div role="group" aria-label="Hall" className="flex flex-wrap gap-2">
              {areas.map((a) => {
                const on = a.id === areaId;
                return (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPickedArea(a.id)}
                    className={cn(
                      "min-h-10 rounded-full border px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55]",
                      on ? "border-[#073A55] bg-[#073A55] text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    {a.name} <span className="font-medium opacity-75">{freeIn(a.id)} free</span>
                  </button>
                );
              })}
            </div>
          )}

          {options.length === 0 ? (
            <p className="py-4 text-center text-sm text-slate-600">No booths are free in this hall. Try another hall.</p>
          ) : (
            <div role="radiogroup" aria-label="Available booths" aria-describedby={hintId} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {options.map((s) => {
                const on = s.slot_code === selected?.slot_code;
                return (
                  <label
                    key={s.id}
                    className={cn(
                      "relative flex cursor-pointer flex-col gap-1 rounded-xl bg-white p-3 focus-within:ring-2 focus-within:ring-[#E8C468] focus-within:ring-offset-2",
                      on ? "border-2 border-emerald-600 shadow-[0_0_0_3px_#ECFDF5]" : "border border-slate-300 hover:border-emerald-600"
                    )}
                  >
                    <input
                      type="radio"
                      name={`${fieldKey}-booth`}
                      value={s.slot_code}
                      checked={on}
                      disabled={disabled}
                      onChange={() => {
                        onChange(s.slot_code);
                        setOpen(false);
                      }}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-mono text-base font-bold text-[#052B40]">{s.slot_code}</span>
                      <span
                        aria-hidden="true"
                        className={cn("h-[18px] w-[18px] rounded-full", on ? "border-[6px] border-emerald-600" : "border-2 border-slate-400")}
                      />
                    </span>
                    <span className="text-xs text-slate-700">{[s.dimensions, s.slot_type].filter(Boolean).join(" · ")}</span>
                    {formatBoothPrice(s.price_amount, s.currency) && (
                      <span className="text-sm font-bold text-[#052B40]">{formatBoothPrice(s.price_amount, s.currency)}</span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
