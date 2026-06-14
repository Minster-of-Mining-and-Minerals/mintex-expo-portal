"use client";

import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EventSchedule } from "@/redux/types/event";
import { format, isValid } from "date-fns";
import {
  utcIsoToDatetimeLocal,
  parseDatetimeLocal,
} from "@/utils/datetime";
import {
  isSameCalendarDay,
  maxScheduleEnd,
  isValidScheduleWindow,
  MAX_SCHEDULE_DURATION_HOURS,
  toDatetimeLocalValue,
} from "./scheduleCalendarUtils";

const scheduleSchema = z.object({
  topic: z.string().trim().min(1, "Session topic is required"),
  presenter: z.string().trim().optional().or(z.literal("")),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().min(1, "End date is required"),
  session_link: z
    .string()
    .url("Enter a valid session URL")
    .optional()
    .or(z.literal("")),
  check_in_start: z.string().optional(),
  check_in_end: z.string().optional(),
  allow_late_check_in: z.boolean(),
  late_after_minutes: z.number().min(0),
}).refine((data) => {
  const start = parseDatetimeLocal(data.start_date);
  const end = parseDatetimeLocal(data.end_date);
  return end > start;
}, {
  message: "End time must be after start time",
  path: ["end_date"],
}).refine(
  (data) => {
    const start = parseDatetimeLocal(data.start_date);
    const end = parseDatetimeLocal(data.end_date);
    return isSameCalendarDay(start, end);
  },
  {
    message: "Session must start and end on the same calendar day",
    path: ["end_date"],
  }
).refine(
  (data) => {
    const start = parseDatetimeLocal(data.start_date);
    const end = parseDatetimeLocal(data.end_date);
    return isValidScheduleWindow(start, end);
  },
  {
    message: `Session cannot exceed ${MAX_SCHEDULE_DURATION_HOURS} hours or extend past the end of the day`,
    path: ["end_date"],
  }
);

type ScheduleFormValues = z.infer<typeof scheduleSchema>;

function formatSlotLabel(value: string, fallback?: Date): string {
  if (value) {
    const parsed = new Date(value);
    if (isValid(parsed)) return format(parsed, "PPP p");
  }
  if (fallback && isValid(fallback)) return format(fallback, "PPP p");
  return "—";
}

function buildDefaultValues(
  initialData?: EventSchedule | null,
  slotSelection?: { start: Date; end: Date } | null
): ScheduleFormValues {
  if (initialData) {
    return {
      topic: initialData.topic || initialData.title || "",
      presenter: initialData.presenter || "",
      start_date: utcIsoToDatetimeLocal(initialData.start_date),
      end_date: utcIsoToDatetimeLocal(initialData.end_date),
      session_link: initialData.session_link || "",
      check_in_start: initialData.check_in_start
        ? utcIsoToDatetimeLocal(initialData.check_in_start)
        : "",
      check_in_end: initialData.check_in_end
        ? utcIsoToDatetimeLocal(initialData.check_in_end)
        : "",
      allow_late_check_in: initialData.allow_late_check_in,
      late_after_minutes: initialData.late_after_minutes,
    };
  }
  if (slotSelection) {
    return {
      topic: "",
      presenter: "",
      start_date: toDatetimeLocalValue(slotSelection.start),
      end_date: toDatetimeLocalValue(slotSelection.end),
      session_link: "",
      check_in_start: "",
      check_in_end: "",
      allow_late_check_in: true,
      late_after_minutes: 15,
    };
  }
  return {
    topic: "",
    presenter: "",
    start_date: "",
    end_date: "",
    session_link: "",
    check_in_start: "",
    check_in_end: "",
    allow_late_check_in: true,
    late_after_minutes: 15,
  };
}

interface ScheduleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: EventSchedule | null;
  loading?: boolean;
  /** When set (calendar slot click), start/end are prefilled and date pickers are hidden for create. */
  slotSelection?: { start: Date; end: Date } | null;
}

export const ScheduleFormModal: React.FC<ScheduleFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  loading,
  slotSelection,
}) => {
  const lockDateFields = !initialData && Boolean(slotSelection);

  const formKey = useMemo(() => {
    if (!isOpen) return "closed";
    if (initialData) return `edit-${initialData.schedule_id}`;
    if (slotSelection) {
      return `slot-${slotSelection.start.getTime()}-${slotSelection.end.getTime()}`;
    }
    return "create";
  }, [isOpen, initialData, slotSelection]);

  const defaultValues = useMemo(
    () => buildDefaultValues(initialData, slotSelection),
    [initialData, slotSelection]
  );

  return (
    <ScheduleFormModalBody
      key={formKey}
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={onSubmit}
      initialData={initialData}
      loading={loading}
      slotSelection={slotSelection}
      lockDateFields={lockDateFields}
      defaultValues={defaultValues}
    />
  );
};

function ScheduleFormModalBody({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  loading,
  slotSelection,
  lockDateFields,
  defaultValues,
}: ScheduleFormModalProps & {
  lockDateFields: boolean;
  defaultValues: ScheduleFormValues;
}) {
  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues,
  });

  useEffect(() => {
    form.reset(defaultValues);
  }, [defaultValues, form]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Schedule" : "Add New Schedule"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="topic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Session Topic</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Land registration quarterly review" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="presenter"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Presenter (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Dr. Abebe Kebede" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {lockDateFields ? (
              <div className="rounded-md border bg-muted/40 p-4 text-sm space-y-2">
                <p className="font-medium text-foreground">Selected time slot</p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Start:</span>{" "}
                  {formatSlotLabel(form.watch("start_date"), slotSelection?.start)}
                </p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">End:</span>{" "}
                  {formatSlotLabel(form.watch("end_date"), slotSelection?.end)}
                </p>
                <input type="hidden" {...form.register("start_date")} />
                <input type="hidden" {...form.register("end_date")} />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="start_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Date & Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="end_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Date & Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormDescription>
                        Must be the same day as start, at most {MAX_SCHEDULE_DURATION_HOURS} hours,
                        and no later than midnight.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            <FormField
              control={form.control}
              name="session_link"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Session Link</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://meet.example.com/your-session"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Online meeting URL for this session (e.g. Teams, Zoom, Google Meet).
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="border-t pt-4 mt-4">
              <h4 className="text-sm font-medium mb-3">Check-In Settings</h4>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="check_in_start"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Check-In Opens (Optional)</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormDescription>Defaults to start time</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="check_in_end"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Check-In Closes (Optional)</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormDescription>Defaults to end time</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="flex items-end gap-4">
              <FormField
                control={form.control}
                name="allow_late_check_in"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 flex-1">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Allow Late Check-In</FormLabel>
                    </div>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="late_after_minutes"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormLabel>Late After (Minutes)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                        disabled={!form.watch("allow_late_check_in")}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : initialData ? "Update Schedule" : "Add Schedule"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
