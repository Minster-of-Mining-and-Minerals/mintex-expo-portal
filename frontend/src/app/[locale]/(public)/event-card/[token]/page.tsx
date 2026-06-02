"use client";

import { DASHBOARD_PRODUCT_NAME_EN } from "@/lib/organizationBranding";
import React, { useRef } from "react";
import { useParams } from "next/navigation";
import { useGetParticipantByTokenQuery } from "@/redux/api/eventParticipantApi";
import { QRCodeCanvas } from "qrcode.react";
import { 
  Calendar, 
  Link2, 
  User, 
  Download, 
  ChevronLeft, 
  Clock, 
  CheckCircle2,
  FileText,
  Info,
  QrCode,
  Key
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import Link from "next/link";
import { useCheckInByQRMutation, useCheckInByCodeMutation } from "@/redux/api/checkInApi";
import { toast } from "sonner";

export default function EventCardPage() {
  const { token } = useParams<{ token: string }>();
  const qrRef = useRef<HTMLDivElement>(null);

  const { data: participant, isLoading, isError, refetch } = useGetParticipantByTokenQuery(token);
  const [checkInByQR, { isLoading: isCheckingInQR }] = useCheckInByQRMutation();
  const [checkInByCode, { isLoading: isCheckingInCode }] = useCheckInByCodeMutation();

  const handleCheckInByQR = async () => {
    try {
      const res = await checkInByQR({ 
        qr_token: participant?.qr_token,
        device_info: "Public Web Browser (Self Check-in)"
      }).unwrap();
      toast.success(res.message || "Checked in successfully via QR");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Check-in failed");
    }
  };

  const handleCheckInByCode = async () => {
    try {
      const res = await checkInByCode({ 
        attendance_code: participant?.attendance_code,
        device_info: "Public Web Browser (Self Check-in)"
      }).unwrap();
      toast.success(res.message || "Checked in successfully via Code");
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.message || "Check-in failed");
    }
  };

  const handleDownloadQR = () => {
    const canvas = document.querySelector("canvas");
    if (canvas) {
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `event-qr-${participant?.user?.full_name || "code"}.png`;
      link.href = url;
      link.click();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !participant) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gray-50 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-red-100 max-w-md">
          <div className="h-16 w-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Info className="h-8 w-8" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Invalid or Expired Link</h1>
          <p className="text-gray-500 mb-6">
            We couldn't find a valid event invitation for this link. Please check the URL and try again.
          </p>
          <Button asChild className="w-full">
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const { user, schedule } = participant;
  const { event } = schedule || {};

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 flex items-center justify-center">
      <div className="w-full max-w-md">
        {/* Card Header with Back Button */}
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="text-sm text-gray-500 flex items-center hover:text-gray-800 transition-colors">
            <ChevronLeft className="h-4 w-4 mr-1" /> Back
          </Link>
          <Badge variant="outline" className="bg-white">Official Event Pass</Badge>
        </div>

        {/* Main Event Card */}
        <div className="bg-white rounded-[2rem] shadow-xl overflow-hidden border border-gray-100">
          {/* Brand/Event Banner */}
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-8 text-white">
            <div className="flex justify-between items-start mb-6">
              <div className="p-2 bg-white/20 backdrop-blur-md rounded-lg">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div className="text-right">
                <p className="text-xs text-indigo-100 font-medium uppercase tracking-widest">Attendance Status</p>
                <p className="text-sm font-bold">{participant.attendance_status}</p>
              </div>
            </div>
            <h2 className="text-2xl font-bold mb-2 leading-tight">{event?.title}</h2>
            <p className="text-indigo-100 text-sm line-clamp-2 opacity-90">{event?.description}</p>
          </div>

          <div className="p-8 space-y-8">
            {/* User Info */}
            <div className="flex items-center space-x-4">
              <div className="h-14 w-14 bg-gray-100 rounded-full flex items-center justify-center text-indigo-600">
                <User className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{user?.full_name}</h3>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>
            </div>

            {/* Schedule Info */}
            <div className="grid grid-cols-1 gap-4 bg-gray-50 p-5 rounded-2xl">
              <div className="flex items-start">
                <Clock className="h-5 w-5 text-indigo-500 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Date & Time</p>
                  <p className="text-sm font-bold text-gray-800">
                    {schedule?.start_date ? format(new Date(schedule.start_date), "PPP") : "N/A"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {schedule?.start_date ? format(new Date(schedule.start_date), "p") : ""} - {schedule?.end_date ? format(new Date(schedule.end_date), "p") : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-start">
                <Link2 className="h-5 w-5 text-indigo-500 mr-3 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Session Link</p>
                  {participant?.can_view_session_link && schedule?.session_link ? (
                    <a
                      href={schedule.session_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-blue-600 hover:underline break-all"
                    >
                      Join session
                    </a>
                  ) : (
                    <p className="text-sm font-bold text-gray-800">
                      {participant?.can_view_session_link
                        ? "Not available yet"
                        : "Contact your administrator for session access"}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* QR Code Section */}
            <div className="flex flex-col items-center justify-center py-4 bg-white border-2 border-dashed border-gray-100 rounded-[2rem]">
              <div className="p-4 bg-white rounded-2xl shadow-sm border border-gray-50 mb-4" ref={qrRef}>
                <QRCodeCanvas 
                  value={JSON.stringify({
                    token: participant.qr_token,
                    code: participant.attendance_code,
                    id: participant.participant_id
                  })}
                  size={180}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <p className="text-xs font-mono text-gray-400 mb-6 uppercase tracking-widest">
                ID: {participant.attendance_code}
              </p>
              
              <div className="flex flex-col gap-3 w-full px-4">
                <Button onClick={handleDownloadQR} variant="secondary" className="w-full h-12 rounded-xl">
                  <Download className="mr-2 h-4 w-4" /> Download Pass
                </Button>
                
                {participant.is_checked_in ? (
                  <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl flex items-center justify-center w-full gap-2">
                    <CheckCircle2 className="h-5 w-5" />
                    <div className="text-left">
                      <p className="text-sm font-bold leading-none">Checked In</p>
                      <p className="text-[10px] opacity-80">
                        {participant.checked_in_at ? format(new Date(participant.checked_in_at), "p, PPP") : ""}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Button 
                      onClick={handleCheckInByQR} 
                      disabled={isCheckingInQR || isCheckingInCode}
                      className="bg-indigo-600 hover:bg-indigo-700 h-12 rounded-xl text-xs"
                    >
                      <QrCode className="mr-2 h-4 w-4" /> Check-in (QR)
                    </Button>
                    <Button 
                      onClick={handleCheckInByCode} 
                      disabled={isCheckingInQR || isCheckingInCode}
                      variant="outline"
                      className="h-12 rounded-xl text-xs"
                    >
                      <Key className="mr-2 h-4 w-4" /> Check-in (Code)
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="flex items-start bg-blue-50/50 p-4 rounded-xl border border-blue-100/50">
              <Info className="h-5 w-5 text-blue-500 mr-3 mt-0.5" />
              <p className="text-xs text-blue-700 leading-relaxed">
                {participant.is_checked_in 
                  ? "Your attendance has been recorded. Enjoy the event!"
                  : "Please present this QR code at the registration desk, or use the buttons above to self check-in for testing purposes."
                }
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center mt-8 text-xs text-gray-400">
          Powered by {DASHBOARD_PRODUCT_NAME_EN}
        </p>
      </div>
    </div>
  );
}
