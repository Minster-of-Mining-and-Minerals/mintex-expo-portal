"use client";

import React, { useEffect } from "react";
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
import { EventSchedule, CreateSchedulePayload, UpdateSchedulePayload } from "@/redux/types/event";
import { format } from "date-fns";

const scheduleSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").optional().or(z.literal("")),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().min(1, "End date is required"),
  session_link: z
    .string()
    .url("Enter a valid session URL")
    .optional()
    .or(z.literal("")),
  check_in_start: z.string().optional(),
  check_in_end: z.string().optional(),
  allow_late_check_in: z.boolean().default(true),
  late_after_minutes: z.number().min(0).default(15),
}).refine((data) => new Date(data.end_date) > new Date(data.start_date), {
  message: "End date must be after start date",
  path: ["end_date"],
});

type ScheduleFormValues = z.infer<typeof scheduleSchema>;

interface ScheduleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  initialData?: EventSchedule | null;
  loading?: boolean;
}

export const ScheduleFormModal: React.FC<ScheduleFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  loading,
}) => {
  const form = useForm<ScheduleFormValues>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      title: "",
      start_date: "",
      end_date: "",
      session_link: "",
      check_in_start: "",
      check_in_end: "",
      allow_late_check_in: true,
      late_after_minutes: 15,
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        title: initialData.title || "",
        start_date: format(new Date(initialData.start_date), "yyyy-MM-dd'T'HH:mm"),
        end_date: format(new Date(initialData.end_date), "yyyy-MM-dd'T'HH:mm"),
        session_link: initialData.session_link || "",
        check_in_start: initialData.check_in_start ? format(new Date(initialData.check_in_start), "yyyy-MM-dd'T'HH:mm") : "",
        check_in_end: initialData.check_in_end ? format(new Date(initialData.check_in_end), "yyyy-MM-dd'T'HH:mm") : "",
        allow_late_check_in: initialData.allow_late_check_in,
        late_after_minutes: initialData.late_after_minutes,
      });
    } else {
      form.reset({
        title: "",
        start_date: "",
        end_date: "",
        session_link: "",
        check_in_start: "",
        check_in_end: "",
        allow_late_check_in: true,
        late_after_minutes: 15,
      });
    }
  }, [initialData, form, isOpen]);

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
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Schedule Title (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Day 1 Session" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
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
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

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
};
