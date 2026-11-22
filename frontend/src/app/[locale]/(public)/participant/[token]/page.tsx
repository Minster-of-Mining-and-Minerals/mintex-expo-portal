"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Download, Printer, FileImage, FileText } from "lucide-react";
import Image from "next/image";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

export default function ParticipantBadgePage() {
  const { token } = useParams<{ token: string }>();
  const [participant, setParticipant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchParticipant = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/event-participants/token/${token}`
        );
        const result = await response.json();
        
        if (response.ok && result.success) {
          setParticipant(result.data);
        } else {
          setError(result.message || "Failed to load participant data");
        }
      } catch (err) {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    };

    fetchParticipant();
  }, [token]);

  const handlePrint = () => {
    window.print();
  };

  const downloadAsImage = async () => {
    if (!badgeRef.current) return;
    try {
      const canvas = await html2canvas(badgeRef.current, {
        scale: 3, // Higher scale for better quality
        useCORS: true, // Needed for external images
        allowTaint: true,
        backgroundColor: null,
      });
      const link = document.createElement("a");
      link.download = `MintexExpo-Badge-${participant?.full_name?.replace(/\s+/g, "-")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      console.error("Failed to generate image", err);
    }
  };

  const downloadAsPDF = async () => {
    if (!badgeRef.current) return;
    try {
      const canvas = await html2canvas(badgeRef.current, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
      });
      const imgData = canvas.toDataURL("image/png");
      
      // Standard ID card size: 2.125 x 3.375 inches (CR80)
      // We'll use 54mm x 86mm
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [54, 86],
      });
      
      pdf.addImage(imgData, "PNG", 0, 0, 54, 86);
      pdf.save(`MintexExpo-Badge-${participant?.full_name?.replace(/\s+/g, "-")}.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF", err);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-lg font-medium">Generating Badge...</div>;
  }

  if (error || !participant) {
    return <div className="text-center py-20 text-red-500 font-medium">{error || "Participant not found"}</div>;
  }

  const { full_name, profile_picture, schedule } = participant;
  const pictureUrl = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/uploads/${profile_picture}`;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="mb-8 flex flex-wrap gap-4 justify-center print:hidden">
        <Button onClick={handlePrint} variant="outline" className="flex items-center gap-2">
          <Printer className="w-4 h-4" /> Print
        </Button>
        <Button onClick={downloadAsImage} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white">
          <FileImage className="w-4 h-4" /> Download PNG
        </Button>
        <Button onClick={downloadAsPDF} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white">
          <FileText className="w-4 h-4" /> Download PDF
        </Button>
      </div>

      {/* Badge Container */}
      <div className="relative">
        <div 
          ref={badgeRef}
          className="badge-container bg-white rounded-[16px] overflow-hidden border border-gray-200 shadow-2xl relative"
          style={{ width: "350px", height: "540px", fontFamily: "var(--font-latin), var(--font-script), sans-serif" }}
        >
          {/* Top Section - White */}
          <div className="h-[22%] bg-white px-6 pt-5 pb-3 flex justify-between items-start relative z-10">
            <div className="flex flex-col mt-1">
              <span className="text-golden-deep font-bold text-2xl tracking-tighter leading-none">MINTEX</span>
              <span className="text-black font-bold text-xl tracking-widest leading-tight">EXPO</span>
              <span className="text-gray-500 text-[9px] font-bold mt-1 uppercase tracking-wider">Ministry of Mines</span>
            </div>
            <div className="w-14 h-14 relative shrink-0">
              <img 
                src="/logo-mom.png" 
                alt="Ministry of Mines" 
                className="w-full h-full object-contain"
                crossOrigin="anonymous"
              />
            </div>
          </div>

          {/* Middle Section - Golden */}
          <div className="h-[52%] bg-golden-deep relative flex items-center justify-center overflow-hidden">
            {/* Subtle background pattern or shine could go here */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"></div>
            
            {/* Profile Picture Frame */}
            <div className="w-[200px] h-[200px] rounded-full border-4 border-white shadow-lg relative bg-gray-100 overflow-hidden z-10">
              <img 
                src={pictureUrl} 
                alt={full_name} 
                className="w-full h-full object-cover"
                crossOrigin="anonymous"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(full_name)}&background=000000&color=D4AF37&size=200`;
                }}
              />
            </div>
          </div>

          {/* Bottom Section - White */}
          <div className="h-[26%] bg-white px-6 flex justify-between items-center relative z-10">
            <div className="flex flex-col flex-1 pr-3 max-w-[200px]">
              <span className="text-gray-500 text-[11px] font-bold uppercase tracking-wider mb-1 line-clamp-1">
                {schedule?.title || "Participant"}
              </span>
              <span className="text-black font-bold text-[22px] leading-[1.1] uppercase line-clamp-2">
                {full_name}
              </span>
            </div>
            
            <div className="shrink-0 p-1 bg-white border border-gray-200 rounded-md">
              <QRCodeSVG 
                value={token} 
                size={70} 
                level="M"
                fgColor="#000000"
                includeMargin={false}
              />
            </div>
          </div>
          
          {/* Black decorative strip at the very bottom */}
          <div className="absolute bottom-0 left-0 right-0 h-[6px] bg-black"></div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
            body * {
                visibility: hidden;
                background: transparent;
            }
            .badge-container, .badge-container * {
                visibility: visible;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
            .badge-container {
                position: absolute;
                left: 0;
                top: 0;
                box-shadow: none !important;
                border: none !important;
                margin: 0;
            }
            @page {
                size: 54mm 86mm;
                margin: 0;
            }
        }
      `}} />
    </div>
  );
}
