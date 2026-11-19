"use strict";
"use client";

import React, { useState } from "react";
import PublicHeader from "@/components/layout/public-header";
import { useGetPublicExhibitorsQuery } from "@/redux/api/eventManagementApi";
import type { CompanyExhibitionProfileItem } from "@/redux/types/eventManagement";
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
  Building2,
  Search,
  MapPin,
  Package,
  Calendar,
  ExternalLink,
  Clock,
  ArrowRight,
  QrCode,
  Building,
} from "lucide-react";
import Link from "next/link";

export default function ExhibitorsPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedExhibitor, setSelectedExhibitor] = useState<CompanyExhibitionProfileItem | null>(null);

  const { data: response, isLoading } = useGetPublicExhibitorsQuery({
    search: search || undefined,
    category: selectedCategory !== "ALL" ? selectedCategory : undefined,
  });

  const exhibitors = response?.data || [];

  const categories = [
    "ALL",
    "Mining & Resources",
    "Gold Mining & Exploration",
    "Heavy Machinery",
    "Exploration Tech",
    "Battery Minerals",
  ];

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-900">
      <PublicHeader />
      <div className="pt-[72px]" />

      <main className="max-w-[1240px] mx-auto px-4 py-16 space-y-12">
        {/* Header Title */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <Badge variant="outline" className="border-[#b88f14] text-[#b88f14] uppercase tracking-wider text-xs font-bold">
            Exhibition Directory
          </Badge>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#2F4858] tracking-tight">
            Exhibiting Companies & Pavilions
          </h1>
          <p className="text-sm text-gray-600 leading-relaxed">
            Discover cutting-edge mining technologies, heavy processing equipment, and mineral exploration innovators exhibiting at MINTeX Expo.
          </p>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border shadow-sm">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exhibitor or booth code..."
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
                {cat === "ALL" ? "All Exhibitors" : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Exhibitors Grid */}
        {isLoading ? (
          <div className="p-16 text-center text-gray-400">Loading exhibitors directory...</div>
        ) : exhibitors.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-2xl border text-gray-500">
            No exhibitors found matching your criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {exhibitors.map((ex) => (
              <div
                key={ex.id}
                onClick={() => setSelectedExhibitor(ex)}
                className="bg-white border rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    {ex.booth ? (
                      <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded bg-[#b88f14]/15 text-[#b88f14] border border-[#b88f14]/40">
                        {ex.booth.slot_code}
                      </span>
                    ) : (
                      <span className="text-[10px] text-gray-400 italic">Pavilion</span>
                    )}
                    <span className="text-[11px] text-gray-400 font-medium">{ex.country || "Ethiopia"}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 border flex items-center justify-center font-bold text-gray-700 overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform">
                      {ex.logo_url ? (
                        <img src={ex.logo_url} alt={ex.company_name} className="w-full h-full object-contain" />
                      ) : (
                        ex.company_name.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 group-hover:text-[#b88f14] transition-colors leading-snug">
                        {ex.company_name}
                      </h3>
                      <span className="text-[10px] font-semibold text-gray-500">
                        {ex.business_category}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                    {ex.description}
                  </p>

                  {ex.booth && (
                    <div className="text-xs text-gray-500 flex items-center gap-1 font-medium bg-slate-50 p-2 rounded-lg border">
                      <MapPin className="w-3.5 h-3.5 text-[#b88f14]" />
                      <span>{ex.booth.area_name} ({ex.booth.floor})</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t flex items-center justify-between text-xs font-bold text-[#b88f14]">
                  <span>Explore Showcase</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Exhibitor Modal */}
      <Dialog open={!!selectedExhibitor} onOpenChange={() => setSelectedExhibitor(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          {selectedExhibitor && (
            <div className="space-y-6 pt-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-2xl font-black text-gray-900">{selectedExhibitor.company_name}</h3>
                  <div className="text-xs text-[#b88f14] font-bold mt-0.5">
                    {selectedExhibitor.business_category} · {selectedExhibitor.country}
                  </div>
                </div>
                {selectedExhibitor.booth && (
                  <div className="text-right">
                    <span className="font-mono text-sm font-extrabold px-3 py-1 rounded bg-[#b88f14] text-black">
                      {selectedExhibitor.booth.slot_code}
                    </span>
                    <div className="text-[10px] text-gray-500 mt-1">{selectedExhibitor.booth.area_name}</div>
                  </div>
                )}
              </div>

              {selectedExhibitor.booth && (
                <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 text-xs space-y-1">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-[#b88f14]" />
                    Physical Exhibition Booth: {selectedExhibitor.booth.slot_code}
                  </div>
                  <div className="text-gray-700">
                    Location: {selectedExhibitor.booth.area_name} ({selectedExhibitor.booth.floor})
                  </div>
                  <div className="text-gray-700">
                    Dimensions: {selectedExhibitor.booth.dimensions} ({selectedExhibitor.booth.slot_type})
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400">About the Exhibitor</div>
                <p className="text-xs text-gray-700 leading-relaxed">
                  {selectedExhibitor.description}
                </p>
              </div>

              {selectedExhibitor.website && (
                <a
                  href={selectedExhibitor.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-[#b88f14] hover:underline flex items-center gap-1.5"
                >
                  Visit Official Website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
