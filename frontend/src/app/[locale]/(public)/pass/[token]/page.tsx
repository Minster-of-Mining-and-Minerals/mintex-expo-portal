"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useGetDigitalPassQuery } from "@/redux/api/eventManagementApi";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Printer, Calendar, MapPin, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";

export default function DigitalPassPublicPage() {
  const params = useParams();
  const token = params.token as string;

  const { data: passData, isLoading, error } = useGetDigitalPassQuery(token, {
    skip: !token,
  });

  const pass = passData?.data;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-golden-classic border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-neutral-400">Loading digital event pass...</p>
        </div>
      </div>
    );
  }

  if (error || !pass) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
        <div className="bg-neutral-900 border border-red-500/40 rounded-3xl p-8 max-w-md w-full text-center text-white space-y-4">
          <div className="w-12 h-12 bg-red-500/10 text-red-400 rounded-full flex items-center justify-center mx-auto">
            ✕
          </div>
          <h2 className="text-lg font-bold">Invalid or Expired Event Pass</h2>
          <p className="text-xs text-neutral-400">
            The pass token or reference provided could not be verified. Please check your registration confirmation email.
          </p>
        </div>
      </div>
    );
  }

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "VIP":
        return "bg-amber-500/20 text-amber-300 border-amber-500/40";
      case "SPONSOR":
        return "bg-purple-500/20 text-purple-300 border-purple-500/40";
      case "EXHIBITOR":
        return "bg-blue-500/20 text-blue-300 border-blue-500/40";
      case "SPEAKER":
        return "bg-emerald-500/20 text-emerald-300 border-emerald-500/40";
      default:
        return "bg-gray-500/20 text-gray-300 border-gray-500/40";
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center justify-center p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Pass Card Container */}
      <div className="bg-neutral-900 border border-golden-classic/40 rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl relative print:shadow-none print:border-black print:text-black print:bg-white">
        {/* Badge Header */}
        <div className="bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 p-6 text-center border-b border-golden-classic/20 print:border-b-2 print:border-black">
          <div className="flex justify-center mb-2">
            <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${getCategoryColor(pass.participant_category)}`}>
              {pass.participant_category} PASS
            </span>
          </div>
          <h1 className="text-xl font-black tracking-tight text-golden-classic print:text-black">
            {pass.event?.title || "MINTEX EXPO 2026"}
          </h1>
          <p className="text-xs text-neutral-400 print:text-gray-600 mt-1 flex items-center justify-center gap-1">
            <MapPin className="w-3 h-3" />
            {pass.event?.venue || "Millennium Hall, Addis Ababa"}
          </p>
        </div>

        {/* QR Code Centerpiece */}
        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="p-4 bg-white rounded-2xl shadow-inner border border-neutral-200 inline-block">
            <QRCodeSVG
              value={pass.qr_token}
              size={190}
              level="H"
              includeMargin={true}
            />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-white print:text-black">
              {pass.registration?.applicant_name || "Authorized Attendee"}
            </h2>
            {pass.registration?.applicant_company && (
              <p className="text-xs font-semibold text-golden-classic print:text-gray-800 mt-0.5">
                {pass.registration.applicant_company}
              </p>
            )}
            <p className="text-xs text-neutral-400 font-mono mt-2 print:text-gray-600">
              {pass.badge_reference}
            </p>
          </div>

          <div className="w-full bg-neutral-950 print:bg-gray-100 p-3.5 rounded-xl border border-neutral-800 print:border-gray-300 text-left text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-neutral-500">Access Tier:</span>
              <span className="font-bold text-white print:text-black">{pass.access_level}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Event Dates:</span>
              <span className="text-neutral-300 print:text-black font-medium">
                {pass.event?.start_date} – {pass.event?.end_date}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Verification:</span>
              <span className="text-emerald-400 print:text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                VERIFIED PASS
              </span>
            </div>
          </div>
        </div>

        {/* Print / Save Actions */}
        <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex items-center justify-between print:hidden">
          <span className="text-[11px] text-neutral-500">Present this QR at any expo gate.</span>
          <Button
            onClick={() => window.print()}
            className="bg-golden-classic text-black hover:bg-golden-hover font-bold text-xs"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Badge
          </Button>
        </div>
      </div>
    </div>
  );
}

