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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-900">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-ring border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Loading digital event pass...</p>
        </div>
      </div>
    );
  }

  if (error || !pass) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-card border border-red-200 rounded-3xl p-8 max-w-md w-full text-center text-slate-900 space-y-4">
          <div className="w-12 h-12 bg-red-100 text-red-700 rounded-full flex items-center justify-center mx-auto">
            ✕
          </div>
          <h2 className="text-lg font-bold">Invalid or Expired Event Pass</h2>
          <p className="text-xs text-slate-500">
            The pass token or reference provided could not be verified. Please check your registration confirmation email.
          </p>
        </div>
      </div>
    );
  }

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "VIP":
        return "bg-amber-100 text-amber-900 border-amber-200";
      case "SPONSOR":
        return "bg-violet-100 text-violet-800 border-violet-200";
      case "EXHIBITOR":
        return "bg-sky-100 text-sky-800 border-sky-200";
      case "SPEAKER":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-slate-500/20 text-slate-600 border-slate-500/40";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Pass Card Container */}
      <div className="bg-card border border-input rounded-3xl max-w-sm w-full overflow-hidden relative print:shadow-none print:border-black print:text-black print:bg-white">
        {/* Badge Header */}
        <div className="p-6 text-center border-b border-border print:border-b-2 print:border-black bg-slate-50">
          <div className="flex justify-center mb-2">
            <span className={`px-3 py-0.5 rounded-full text-xs font-bold border ${getCategoryColor(pass.participant_category)}`}>
              {pass.participant_category} PASS
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-primary print:text-black">
            {pass.event?.title || "MINTEX EXPO 2026"}
          </h1>
          <p className="text-xs text-slate-500 print:text-slate-600 mt-1 flex items-center justify-center gap-1">
            <MapPin className="w-3 h-3" />
            {pass.event?.venue || "Millennium Hall, Addis Ababa"}
          </p>
        </div>

        {/* QR Code Centerpiece */}
        <div className="p-6 flex flex-col items-center text-center space-y-4">
          <div className="p-4 bg-white rounded-xl shadow-inner border border-neutral-200 inline-block">
            <QRCodeSVG
              value={pass.qr_token}
              size={190}
              level="H"
              includeMargin={true}
            />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-slate-900 print:text-black">
              {pass.registration?.applicant_name || "Authorized Attendee"}
            </h2>
            {pass.registration?.applicant_company && (
              <p className="text-xs font-semibold text-primary print:text-slate-800 mt-0.5">
                {pass.registration.applicant_company}
              </p>
            )}
            <p className="text-xs text-slate-500 font-mono mt-2 print:text-slate-600">
              {pass.badge_reference}
            </p>
          </div>

          <div className="w-full bg-slate-50 print:bg-slate-100 p-3.5 rounded-xl border border-border print:border-slate-300 text-left text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-neutral-500">Access Tier:</span>
              <span className="font-bold text-slate-900 print:text-black">{pass.access_level}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Event Dates:</span>
              <span className="text-slate-600 print:text-black font-medium">
                {pass.event?.start_date} – {pass.event?.end_date}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Verification:</span>
              <span className="text-green-800 print:text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                VERIFIED PASS
              </span>
            </div>
          </div>
        </div>

        {/* Print / Save Actions */}
        <div className="p-4 bg-slate-50 border-t border-border flex items-center justify-between print:hidden">
          <span className="text-[11px] text-neutral-500">Present this QR at any expo gate.</span>
          <Button
            onClick={() => window.print()}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs"
          >
            <Printer className="w-3.5 h-3.5 mr-1.5" />
            Print Badge
          </Button>
        </div>
      </div>
    </div>
  );
}

