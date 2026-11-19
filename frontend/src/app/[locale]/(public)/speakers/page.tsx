"use strict";
"use client";

import React, { useState } from "react";
import PublicHeader from "@/components/layout/public-header";
import { useGetPublicSpeakersQuery } from "@/redux/api/eventManagementApi";
import type { SpeakerItem } from "@/redux/types/eventManagement";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Mic,
  Star,
  Search,
  Globe,
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
} from "lucide-react";

export default function SpeakersPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedSpeaker, setSelectedSpeaker] = useState<SpeakerItem | null>(null);

  const { data: response, isLoading } = useGetPublicSpeakersQuery({
    search: search || undefined,
    category: selectedCategory !== "ALL" ? selectedCategory : undefined,
  });

  const speakers = response?.data || [];

  const categories = [
    "ALL",
    "Keynote Speaker",
    "Panelist",
    "Moderator",
    "Industry Expert",
    "Presenter",
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-900">
      <PublicHeader />
      <div className="pt-[72px]" />

      <main className="max-w-[1240px] mx-auto px-4 py-16 space-y-12">
        {/* Header Title */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge variant="outline" className="border-[#b88f14] text-[#b88f14] uppercase tracking-wider text-xs font-bold">
            Distinguished Lineup
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#2F4858] tracking-tight">
            Our Speakers & Dignitaries
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Meet government ministers, institutional investors, mining executives, and technical pioneers shaping the future of global minerals and sustainable processing.
          </p>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border shadow-sm">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search speaker by name, title, or organization..."
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  selectedCategory === cat
                    ? "bg-[#b88f14] text-black shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat === "ALL" ? "All Speakers" : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Speakers Grid */}
        {isLoading ? (
          <div className="p-16 text-center text-gray-400">Loading speakers directory...</div>
        ) : speakers.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-2xl border text-gray-500">
            No speakers match the current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {speakers.map((spk) => (
              <div
                key={spk.id}
                onClick={() => setSelectedSpeaker(spk)}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all border border-gray-100 group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/4] overflow-hidden bg-gray-100 relative">
                    <img
                      src={spk.photo_url || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80"}
                      alt={spk.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {spk.is_featured && (
                      <span className="absolute top-3 right-3 px-2 py-1 rounded-full bg-black/70 backdrop-blur-md text-[#d4af37] text-[10px] font-bold flex items-center gap-1">
                        <Star className="w-3 h-3 fill-[#d4af37]" /> Featured
                      </span>
                    )}
                  </div>

                  <div className="p-5 text-center space-y-1.5">
                    <h3 className="font-bold text-gray-900 group-hover:text-[#b88f14] transition-colors text-lg">
                      {spk.name}
                    </h3>
                    <p className="text-xs text-[#b88f14] font-semibold">{spk.job_title}</p>
                    <p className="text-xs text-gray-500">{spk.organization}</p>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-medium text-slate-700 mt-2">
                      {spk.category}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t text-center text-xs text-[#b88f14] font-semibold flex items-center justify-center gap-1">
                  <Mic className="w-3.5 h-3.5" />
                  <span>View Sessions & Bio</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Speaker Detail Dialog */}
      <Dialog open={!!selectedSpeaker} onOpenChange={() => setSelectedSpeaker(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {selectedSpeaker && (
            <div className="space-y-6 pt-2">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-gray-200 border-2 border-[#b88f14] flex-shrink-0">
                  <img
                    src={selectedSpeaker.photo_url || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80"}
                    alt={selectedSpeaker.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-gray-900">{selectedSpeaker.name}</h3>
                  <div className="text-xs text-[#b88f14] font-bold uppercase tracking-wider">{selectedSpeaker.job_title}</div>
                  <div className="text-xs text-gray-500">{selectedSpeaker.organization} ({selectedSpeaker.country})</div>
                </div>
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400">Biography</div>
                <p className="text-xs text-gray-700 leading-relaxed">
                  {selectedSpeaker.biography || "Distinguished speaker at MINTeX Expo."}
                </p>
              </div>

              {selectedSpeaker.expertise_areas && selectedSpeaker.expertise_areas.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-400">Areas of Expertise</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSpeaker.expertise_areas.map((exp, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
                        {exp}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Scheduled Speaking Sessions */}
              <div className="space-y-3 border-t pt-4">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#b88f14]" />
                  Scheduled Presentations & Panels ({selectedSpeaker.programs?.length || 0})
                </div>

                {(!selectedSpeaker.programs || selectedSpeaker.programs.length === 0) ? (
                  <div className="text-xs text-gray-400 italic">No public sessions currently assigned.</div>
                ) : (
                  <div className="space-y-2">
                    {selectedSpeaker.programs.map((prog) => (
                      <div key={prog.id} className="p-3 rounded-xl bg-slate-50 border space-y-1">
                        <div className="font-bold text-sm text-gray-900">{prog.title}</div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span className="font-semibold text-[#b88f14] flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {prog.start_time} – {prog.end_time}
                          </span>
                          <span>·</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {prog.venue?.name || "General Hall"}
                          </span>
                          <span>·</span>
                          <span>{prog.day?.title || "Day"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
