"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useGetScheduleByIdQuery } from "@/redux/api/eventScheduleApi";
import { useGetEventByIdQuery } from "@/redux/api/eventApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Calendar, MapPin, Clock } from "lucide-react";
import { format } from "date-fns";

export default function PublicSessionRegistration() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data: schedule, isLoading: scheduleLoading } = useGetScheduleByIdQuery(id);
  const { data: event, isLoading: eventLoading } = useGetEventByIdQuery(schedule?.event_id as string, {
    skip: !schedule?.event_id,
  });

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profilePicture, setProfilePicture] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !profilePicture) {
      toast.error("Please fill all required fields.");
      return;
    }

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("full_name", fullName);
    formData.append("phone", phone);
    formData.append("profile_picture", profilePicture);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/event-participants/schedule/${id}/register`,
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        toast.success("Registration successful!");
        router.push(`/public/participant/${result.data.qr_token}`);
      } else {
        toast.error(result.message || "Registration failed. Please try again.");
      }
    } catch (error) {
      toast.error("An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (scheduleLoading || eventLoading) {
    return <div className="text-center py-20">Loading...</div>;
  }

  if (!schedule) {
    return <div className="text-center py-20 text-red-500">Session not found.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl">
        <div className="p-8">
          <div className="uppercase tracking-wide text-sm text-indigo-500 font-semibold mb-1">
            Event Registration
          </div>
          <h2 className="text-2xl leading-tight font-bold text-gray-900 mb-2">
            {schedule.title || "Session Registration"}
          </h2>
          <p className="text-gray-600 mb-6">{event?.title}</p>

          <div className="space-y-3 mb-8 text-sm text-gray-600">
            <div className="flex items-center">
              <Calendar className="h-5 w-5 mr-3 text-gray-400" />
              {format(new Date(schedule.start_date), "MMMM d, yyyy")}
            </div>
            <div className="flex items-center">
              <Clock className="h-5 w-5 mr-3 text-gray-400" />
              {format(new Date(schedule.start_date), "h:mm a")} - {format(new Date(schedule.end_date), "h:mm a")}
            </div>
            {schedule.session_link && (
              <div className="flex items-center">
                <MapPin className="h-5 w-5 mr-3 text-gray-400" />
                <a href={schedule.session_link} className="text-indigo-600 hover:underline">
                  View Location/Link
                </a>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="full_name">Full Name *</Label>
              <Input
                id="full_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="mt-1"
                placeholder="John Doe"
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="mt-1"
                placeholder="+251911111111"
              />
            </div>

            <div>
              <Label htmlFor="profile_picture">Profile Picture *</Label>
              <Input
                id="profile_picture"
                type="file"
                accept="image/*"
                onChange={(e) => setProfilePicture(e.target.files?.[0] || null)}
                required
                className="mt-1"
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? "Registering..." : "Complete Registration"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
