"use client";

import React, { useState } from "react";
import { useGetPublicFloorPlanQuery } from "@/redux/api/eventManagementApi";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  Search,
  MapPin,
  Sparkles,
  ExternalLink,
  Briefcase,
  Layers,
  Info,
  CheckCircle2,
  Package,
} from "lucide-react";

export default function PublicFloorPlanPage() {
  const { data: floorPlanData, isLoading } = useGetPublicFloorPlanQuery();
  const areas = floorPlanData?.data?.areas || [];
  const facilities = floorPlanData?.data?.facilities || [];
  const event = floorPlanData?.data?.event;

  const [selectedAreaId, setSelectedAreaId] = useState<string>("");
  const activeArea = areas.find((a) => a.id === selectedAreaId) || areas[0];

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "AVAILABLE" | "ALLOCATED">("ALL");

  const [selectedSlot, setSelectedSlot] = useState<any | null>(null);

  // Filter slots
  const filteredSlots = (activeArea?.slots || []).filter((slot) => {
    if (statusFilter === "AVAILABLE" && slot.status !== "AVAILABLE") return false;
    if (statusFilter === "ALLOCATED" && slot.status !== "ALLOCATED") return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const codeMatches = slot.slot_code.toLowerCase().includes(q);
      const nameMatches = slot.slot_name.toLowerCase().includes(q);
      const companyMatches = slot.company?.company_name.toLowerCase().includes(q);
      const catMatches = slot.company?.business_category?.toLowerCase().includes(q);
      return codeMatches || nameMatches || companyMatches || catMatches;
    }
    return true;
  });

  return (
    <div className="w-full min-h-screen bg-neutral-950 text-white pt-24 pb-16">
      {/* Hero Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-golden-classic/10 border border-golden-classic/30 text-golden-classic text-xs font-semibold mb-2">
              <Building2 className="w-3.5 h-3.5" />
              Interactive Exhibition Floor Map
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Exhibition Halls & Booth Navigator
            </h1>
            <p className="text-sm text-neutral-400 mt-1 max-w-2xl">
              Explore participating companies, locate allocated exhibition booths, and discover available spaces across {event?.title || "Mintex Expo 2026"}.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/exhibitors">
              <Button variant="outline" size="sm" className="border-neutral-700 text-neutral-300 text-xs">
                View Exhibitor Directory
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="bg-golden-classic text-black hover:bg-golden-hover font-bold text-xs">
                Book Exhibition Space
              </Button>
            </Link>
          </div>
        </div>

        {/* Area / Hall Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-neutral-800/60 scrollbar-none">
          {areas.map((area) => (
            <button
              key={area.id}
              onClick={() => setSelectedAreaId(area.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 border ${
                activeArea?.id === area.id
                  ? "bg-golden-classic text-black border-golden-classic shadow-lg shadow-golden-classic/10 font-bold"
                  : "bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-700"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              {area.name}
              <span className={`px-1.5 py-0.5 rounded text-[10px] ${activeArea?.id === area.id ? "bg-black/20 text-black font-mono" : "bg-neutral-800 text-neutral-400"}`}>
                {area.total_slots} booths
              </span>
            </button>
          ))}
        </div>

        {/* Filter & Legend Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-neutral-900 p-4 rounded-2xl border border-neutral-800">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative w-full">
              <Input
                placeholder="Search booth code (e.g. A-001) or company name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-neutral-950 border-neutral-700 text-white placeholder:text-neutral-500 text-xs pl-9 h-10 rounded-xl"
              />
              <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex rounded-xl bg-neutral-950 p-1 border border-neutral-800">
              <button
                onClick={() => setStatusFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === "ALL" ? "bg-neutral-800 text-white font-bold" : "text-neutral-400"
                }`}
              >
                All Booths
              </button>
              <button
                onClick={() => setStatusFilter("ALLOCATED")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === "ALLOCATED" ? "bg-blue-600 text-white font-bold" : "text-neutral-400"
                }`}
              >
                Exhibitors
              </button>
              <button
                onClick={() => setStatusFilter("AVAILABLE")}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === "AVAILABLE" ? "bg-emerald-600 text-white font-bold" : "text-neutral-400"
                }`}
              >
                Available Spaces
              </button>
            </div>

            {/* Legend */}
            <div className="hidden lg:flex items-center gap-3 pl-4 border-l border-neutral-800 text-xs">
              <span className="flex items-center gap-1.5 text-neutral-400">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                Allocated
              </span>
              <span className="flex items-center gap-1.5 text-neutral-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                Available
              </span>
              <span className="flex items-center gap-1.5 text-neutral-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                Reserved
              </span>
            </div>
          </div>
        </div>

        {/* Visual Interactive Floor Plan Grid */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                {activeArea?.name || "Main Exhibition Concourse"}
                <Badge variant="outline" className="text-xs border-neutral-700 text-neutral-400">
                  {activeArea?.floor || "Ground Level"}
                </Badge>
              </h2>
              {activeArea?.description && (
                <p className="text-xs text-neutral-400 mt-1">{activeArea.description}</p>
              )}
            </div>
            <div className="text-right text-xs">
              <span className="text-neutral-500">Capacity: </span>
              <span className="font-bold text-golden-classic">{activeArea?.allocated_slots || 0} / {activeArea?.total_slots || 0} Allocated</span>
            </div>
          </div>

          {/* Interactive Booth Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {filteredSlots.map((slot) => {
              const isAllocated = slot.status === "ALLOCATED";
              const isAvailable = slot.status === "AVAILABLE";
              const isReserved = slot.status === "RESERVED";

              return (
                <div
                  key={slot.id}
                  onClick={() => setSelectedSlot(slot)}
                  className={`cursor-pointer rounded-2xl p-4 border transition-all duration-200 transform hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between min-h-[140px] relative overflow-hidden ${
                    isAllocated
                      ? "bg-neutral-950 border-blue-500/40 hover:border-blue-400 text-white"
                      : isAvailable
                      ? "bg-neutral-950 border-emerald-500/40 hover:border-emerald-400 text-neutral-200"
                      : "bg-neutral-950 border-amber-500/40 hover:border-amber-400 text-neutral-300"
                  }`}
                >
                  {/* Top Slot Code */}
                  <div className="flex items-start justify-between">
                    <span className="font-mono font-black text-sm text-golden-classic">
                      {slot.slot_code}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isAllocated ? "bg-blue-400" : isAvailable ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                  </div>

                  {/* Center Company or Status */}
                  <div className="my-2">
                    {isAllocated && slot.company ? (
                      <div>
                        <div className="font-bold text-xs text-white line-clamp-1">
                          {slot.company.company_name}
                        </div>
                        {slot.company.business_category && (
                          <div className="text-[10px] text-neutral-400 mt-0.5 line-clamp-1">
                            {slot.company.business_category}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        Available Space
                      </div>
                    )}
                  </div>

                  {/* Bottom Dimensions */}
                  <div className="flex items-center justify-between text-[11px] text-neutral-500 border-t border-neutral-800/80 pt-1.5 mt-auto">
                    <span>{slot.dimensions}</span>
                    <span>{slot.area_sqm} m²</span>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredSlots.length === 0 && (
            <div className="text-center py-12 text-neutral-500 text-sm">
              No exhibition booths match your filter criteria.
            </div>
          )}
        </div>

        {/* Facilities Bar */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <h3 className="text-xs font-semibold uppercase text-neutral-400 tracking-wider mb-3">
            Hall Amenities & Key Facilities
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {facilities.map((fac) => (
              <div key={fac.id} className="p-3 rounded-xl bg-neutral-950 border border-neutral-800/80 text-xs space-y-1">
                <div className="font-medium text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-golden-classic shrink-0" />
                  {fac.name}
                </div>
                <div className="text-[11px] text-neutral-500">{fac.floor}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BOOTH DETAIL MODAL */}
      {selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-neutral-900 border border-golden-classic/40 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative text-white space-y-5">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-neutral-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xl font-black text-golden-classic">
                    Booth {selectedSlot.slot_code}
                  </span>
                  <Badge
                    className={
                      selectedSlot.status === "ALLOCATED"
                        ? "bg-blue-500/20 text-blue-300 border-blue-500/40"
                        : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    }
                  >
                    {selectedSlot.status}
                  </Badge>
                </div>
                <p className="text-xs text-neutral-400 mt-1">
                  {selectedSlot.slot_name} • {selectedSlot.dimensions} ({selectedSlot.area_sqm} m²) • {selectedSlot.slot_type}
                </p>
              </div>

              <button
                onClick={() => setSelectedSlot(null)}
                className="text-neutral-400 hover:text-white text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Allocated Company View */}
            {selectedSlot.status === "ALLOCATED" && selectedSlot.company ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  {selectedSlot.company.logo_url ? (
                    <img
                      src={selectedSlot.company.logo_url}
                      alt={selectedSlot.company.company_name}
                      className="w-14 h-14 rounded-2xl object-cover border border-neutral-700 bg-neutral-950 p-1"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-golden-classic/10 border border-golden-classic/30 flex items-center justify-center text-golden-classic font-bold text-lg">
                      {selectedSlot.company.company_name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {selectedSlot.company.company_name}
                    </h3>
                    <Badge variant="outline" className="text-xs text-golden-classic border-golden-classic/40 mt-0.5">
                      {selectedSlot.company.business_category || "Exhibitor"}
                    </Badge>
                  </div>
                </div>

                {selectedSlot.company.description && (
                  <p className="text-xs text-neutral-300 line-clamp-3">
                    {selectedSlot.company.description}
                  </p>
                )}

                {/* Featured Products */}
                {selectedSlot.company.featured_products?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                      Featured Products & Solutions
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedSlot.company.featured_products.map((prod: any) => (
                        <div key={prod.id} className="p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-xs">
                          <div className="font-semibold text-white">{prod.name}</div>
                          {prod.tagline && <div className="text-[10px] text-neutral-400 line-clamp-1">{prod.tagline}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-3 pt-3 border-t border-neutral-800">
                  {selectedSlot.company.slug && (
                    <Link href={`/exhibitors/${selectedSlot.company.slug}`} className="flex-1">
                      <Button className="w-full bg-golden-classic text-black hover:bg-golden-hover font-bold text-xs h-10">
                        View Full Company Profile
                        <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 text-xs space-y-1">
                  <div className="font-bold text-sm text-emerald-300">Prime Exhibition Space Available</div>
                  <p>
                    This booth slot is currently open for booking. Registered mining companies, equipment suppliers, and technology vendors can reserve this space.
                  </p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Link href="/register">
                    <Button className="bg-golden-classic text-black hover:bg-golden-hover font-bold text-xs h-10">
                      Reserve This Booth
                      <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

