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
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Event, CreateEventPayload, UpdateEventPayload } from "@/redux/types/event";
import { useGetStructuresQuery } from "@/redux/api/structureApi";
import { LIST_ALL_PARAMS } from "@/redux/utils/paginatedResponse";
import { useAuth } from "@/hooks/use-auth";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const createEventSchema = (hasStructure: boolean) => z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  structure_id: hasStructure ? z.string().optional() : z.string().uuid("Please select a valid structure"),
});

type EventFormValues = z.infer<ReturnType<typeof createEventSchema>>;

interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateEventPayload | UpdateEventPayload) => void;
  initialData?: Event | null;
  loading?: boolean;
}

export const EventFormModal: React.FC<EventFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  loading,
}) => {
  const { user: currentUser } = useAuth();
  const { data: structuresResponse } = useGetStructuresQuery(LIST_ALL_PARAMS, {
    skip: !isOpen,
  });
  const structures = structuresResponse?.data;

  const form = useForm<EventFormValues>({
    resolver: zodResolver(createEventSchema(!!currentUser?.structure_id)),
    defaultValues: {
      title: "",
      description: "",
      structure_id: currentUser?.structure_id || "",
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        title: initialData.title,
        description: initialData.description || "",
        structure_id: initialData.structure_id,
      });
    } else {
      form.reset({
        title: "",
        description: "",
        structure_id: currentUser?.structure_id || "",
      });
    }
  }, [initialData, isOpen, currentUser?.structure_id, form]);

  const handleSubmit = (values: EventFormValues) => {
    onSubmit(values);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Event" : "Create New Event"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Event Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter event title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter event description"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!currentUser?.structure_id && (
              <FormField
                control={form.control}
                name="structure_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Structure</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a structure" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {structures?.map((s) => (
                          <SelectItem key={s.structure_id} value={s.structure_id}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving..." : initialData ? "Update Event" : "Create Event"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
