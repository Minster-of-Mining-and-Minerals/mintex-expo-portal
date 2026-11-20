"use client";

import React, { useState } from "react";
import {
  useGetAdminEventsQuery,
  useListFeedbacksQuery,
  useGetFeedbackStatsQuery,
  EventFeedbackItem,
} from "@/redux/api/eventManagementApi";
import { EventEditionItem } from "@/redux/types/eventManagement";
import {
  MessageSquare,
  Star,
  Sparkles,
  Filter,
  Search,
  Smile,
  Meh,
  Frown,
  Loader2,
  Layers,
} from "lucide-react";

export default function FeedbackAndEvaluationsPage() {
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [ratingFilter, setRatingFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const { data: eventsData, isLoading: eventsLoading } = useGetAdminEventsQuery({ limit: 50 });
  const events: EventEditionItem[] = eventsData?.data || [];

  React.useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(String(events[0].event_id));
    }
  }, [events, selectedEventId]);

  const {
    data: feedbacksData,
    isLoading: feedbacksLoading,
  } = useListFeedbacksQuery(
    {
      event_id: selectedEventId || undefined,
      limit: 100,
    },
    { skip: !selectedEventId }
  );

  const {
    data: statsData,
    isLoading: statsLoading,
  } = useGetFeedbackStatsQuery(
    { event_id: selectedEventId },
    { skip: !selectedEventId }
  );

  const feedbacks = feedbacksData?.data || [];
  const stats = statsData?.data;

  const filteredFeedbacks = feedbacks.filter((item: EventFeedbackItem) => {
    const matchesRating = !ratingFilter || item.rating_overall === Number(ratingFilter);
    const matchesSearch =
      !searchQuery ||
      item.submitted_by_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.comments?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.suggestions?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRating && matchesSearch;
  });

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-0.5 text-[#D4AF37]">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= rating ? "fill-[#D4AF37] text-[#D4AF37]" : "text-slate-600"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="w-full min-h-screen bg-[#07101E] text-slate-100 p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#D4AF37] font-semibold mb-1">
            <MessageSquare className="w-4 h-4" />
            <span>Post-Event Intelligence</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
            Attendee Feedback & Evaluations
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Analyze attendee satisfaction scores, sentiments, and category ratings in real time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="bg-[#0B1527] border border-slate-700 hover:border-[#D4AF37] text-white text-sm rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37] transition"
          >
            {eventsLoading ? (
              <option>Loading events...</option>
            ) : (
              events.map((ev: EventEditionItem) => (
                <option key={ev.event_id} value={ev.event_id}>
                  {ev.title} ({ev.edition || "Current"})
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* KPI & Dimensional Rating Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Score */}
        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Overall Satisfaction</span>
            <Sparkles className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div className="my-3">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-white">
                {stats?.averageOverall ? stats.averageOverall.toFixed(1) : "5.0"}
              </span>
              <span className="text-xs text-slate-400">/ 5.0</span>
            </div>
            <div className="mt-2">
              {renderStars(Math.round(stats?.averageOverall || 5))}
            </div>
          </div>
          <div className="text-xs text-slate-500">{stats?.totalResponses || 0} total evaluations logged</div>
        </div>

        {/* Satisfaction Rate */}
        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Satisfaction Rate</span>
            <Smile className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="my-3">
            <div className="text-4xl font-extrabold text-emerald-400">
              {stats?.satisfactionRate || 100}%
            </div>
            <div className="text-xs text-slate-400 mt-2">Rating 4 stars or higher</div>
          </div>
          <div className="text-xs text-slate-500">Benchmark: 85%+ required</div>
        </div>

        {/* Dimension Scores */}
        <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between lg:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dimension Scores</span>
            <Layers className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-[#07101E] p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400">Registration</div>
              <div className="text-lg font-bold text-white mt-1">
                {stats?.breakdown?.registration || "5.0"}{" "}
                <span className="text-xs text-[#D4AF37] font-normal">★</span>
              </div>
            </div>
            <div className="bg-[#07101E] p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400">Venue & Facilities</div>
              <div className="text-lg font-bold text-white mt-1">
                {stats?.breakdown?.venue || "5.0"}{" "}
                <span className="text-xs text-[#D4AF37] font-normal">★</span>
              </div>
            </div>
            <div className="bg-[#07101E] p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400">Organization</div>
              <div className="text-lg font-bold text-white mt-1">
                {stats?.breakdown?.organization || "5.0"}{" "}
                <span className="text-xs text-[#D4AF37] font-normal">★</span>
              </div>
            </div>
            <div className="bg-[#07101E] p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400">Program Content</div>
              <div className="text-lg font-bold text-white mt-1">
                {stats?.breakdown?.content || "5.0"}{" "}
                <span className="text-xs text-[#D4AF37] font-normal">★</span>
              </div>
            </div>
            <div className="bg-[#07101E] p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400">Networking Value</div>
              <div className="text-lg font-bold text-white mt-1">
                {stats?.breakdown?.networking || "5.0"}{" "}
                <span className="text-xs text-[#D4AF37] font-normal">★</span>
              </div>
            </div>
            <div className="bg-[#07101E] p-2.5 rounded-lg border border-slate-800">
              <div className="text-slate-400">Evaluations</div>
              <div className="text-lg font-bold text-emerald-400 mt-1">
                {stats?.totalResponses || 0}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search feedback comments, attendee..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#07101E] border border-slate-700 text-sm text-white rounded-lg pl-9 pr-4 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37]"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="bg-[#07101E] border border-slate-700 text-sm text-white rounded-lg px-3 py-2 outline-none focus:ring-1 focus:ring-[#D4AF37]"
          >
            <option value="">All Star Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>
      </div>

      {/* Feedback Feed */}
      <div className="space-y-4">
        {feedbacksLoading ? (
          <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-12 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#D4AF37]" />
            Loading attendee evaluations...
          </div>
        ) : filteredFeedbacks.length === 0 ? (
          <div className="bg-[#0D1829] border border-slate-800 rounded-xl p-12 text-center text-slate-400">
            No feedback entries found matching your filter criteria.
          </div>
        ) : (
          filteredFeedbacks.map((fb: EventFeedbackItem) => (
            <div
              key={fb.id}
              className="bg-[#0D1829] border border-slate-800 hover:border-slate-700 rounded-xl p-5 shadow-lg space-y-3 transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#07101E] border border-slate-700 flex items-center justify-center font-bold text-sm text-[#D4AF37]">
                    {fb.submitted_by_name ? fb.submitted_by_name.charAt(0).toUpperCase() : "A"}
                  </div>
                  <div>
                    <div className="font-semibold text-white text-sm">
                      {fb.submitted_by_name || "Anonymous Attendee"}
                    </div>
                    <div className="text-xs text-slate-400">
                      {fb.submitted_by_email || "Verified Participant"} •{" "}
                      {new Date(fb.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono bg-slate-800 px-2.5 py-1 rounded-full text-slate-300">
                    {fb.feedback_type}
                  </span>
                  <div>{renderStars(fb.rating_overall)}</div>
                </div>
              </div>

              {/* Comments */}
              {fb.comments && (
                <p className="text-sm text-slate-200 leading-relaxed italic bg-[#07101E]/50 p-3 rounded-lg border border-slate-800/50">
                  &ldquo;{fb.comments}&rdquo;
                </p>
              )}

              {/* Suggestions */}
              {fb.suggestions && (
                <div className="bg-amber-950/20 border border-amber-900/30 p-2.5 rounded-lg text-amber-300 text-xs">
                  <span className="font-semibold block mb-0.5 text-amber-400">Suggestion for Improvement:</span>
                  {fb.suggestions}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
