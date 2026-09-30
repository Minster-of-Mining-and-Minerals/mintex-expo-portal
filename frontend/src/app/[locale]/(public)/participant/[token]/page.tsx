"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Download, Printer } from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";

export default function ParticipantBadgePage() {
  const { token } = useParams<{ token: string }>();
  const [participant, setParticipant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  if (loading) {
    return <div className="text-center py-20">Loading Badge...</div>;
  }

  if (error || !participant) {
    return <div className="text-center py-20 text-red-500">{error || "Participant not found"}</div>;
  }

  const { full_name, profile_picture, attendance_code, schedule } = participant;
  const event = schedule?.event;
  const pictureUrl = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/uploads/${profile_picture}`;

  return (
    <div className="min-h-screen bg-gray-100 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="mb-8 flex space-x-4 print:hidden">
        <Button onClick={handlePrint} variant="outline" className="flex items-center gap-2">
          <Printer className="w-4 h-4" /> Print Badge
        </Button>
      </div>

      <div className="badge-container bg-white shadow-xl rounded-xl overflow-hidden print:shadow-none print:w-[350px] w-full max-w-sm mx-auto border" style={{ aspectRatio: '2/3' }}>
        {/* Top Section */}
        <div className="h-[20%] bg-white flex justify-between items-center px-6">
          <div className="font-bold text-gray-800 text-lg">
            Mintex Expo
          </div>
          <div className="font-bold text-gray-500 text-sm border-2 border-gray-300 p-1 rounded">
            MINISTRY<br/>LOGO
          </div>
        </div>

        {/* Middle Section with Profile Picture */}
        <div className="h-[50%] bg-gray-400 flex items-center justify-center relative overflow-hidden">
            {/* Using a large gray circle to mimic the design */}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-[85%] h-[85%] rounded-full border-[6px] border-gray-300 overflow-hidden relative bg-white">
                  {/* Next Image component is difficult with external unknown URLs, using standard img */}
                  <img 
                    src={pictureUrl} 
                    alt={full_name} 
                    className="w-full h-full object-cover"
                    crossOrigin="anonymous"
                  />
                </div>
            </div>
        </div>

        {/* Bottom Section */}
        <div className="h-[30%] bg-white p-4 flex justify-between items-center">
            <div className="flex-1 flex flex-col justify-center">
                <div className="text-gray-500 text-xs font-semibold mb-1 uppercase tracking-wider line-clamp-1">
                    {schedule?.title || "Session"}
                </div>
                <div className="text-emerald-700 text-lg font-bold leading-tight uppercase line-clamp-2">
                    {full_name}
                </div>
                <div className="text-gray-400 text-xs mt-1">
                    {attendance_code}
                </div>
            </div>
            
            <div className="ml-4 shrink-0 border-4 border-white shadow-sm">
                <QRCodeSVG 
                    value={token} 
                    size={72} 
                    level="Q" 
                    includeMargin={false}
                />
            </div>
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
            body * {
                visibility: hidden;
            }
            .badge-container, .badge-container * {
                visibility: visible;
            }
            .badge-container {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
                height: 100%;
                box-shadow: none;
                border: none;
                aspect-ratio: auto;
            }
        }
      `}} />
    </div>
  );
}
