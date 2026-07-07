"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Link } from "@/i18n/navigation";
import { useGetPastPortalSubmissionsQuery } from "@/redux/api/portalSettingsApi";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ExternalLink, FileImage, Search, Video } from "lucide-react";

function formatRange(start: string, end: string) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime())) return "—";
  const date = format(startDate, "PPP");
  const startTime = format(startDate, "p");
  const endTime = Number.isNaN(endDate.getTime()) ? "" : format(endDate, "p");
  return endTime ? `${date} · ${startTime} – ${endTime}` : `${date} · ${startTime}`;
}

export function PastPortalSubmissionsSection() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { data, isLoading, isFetching } = useGetPastPortalSubmissionsQuery({
    page,
    limit: 10,
    search: search || undefined,
  });

  const submissions = data?.data ?? [];
  const meta = data?.meta;

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Past portal submissions</CardTitle>
        <CardDescription>
          Sessions registered through the public Golden Monday past registration
          form, including submitter names and uploaded materials.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={onSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by topic, presenter, or submitter"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : submissions.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-slate-500">
            No past portal submissions yet.
          </p>
        ) : (
          <div className="space-y-4">
            {submissions.map((item) => (
              <article
                key={item.schedule_id}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {item.topic || "Session"}
                      </h3>
                      <Badge variant="outline">Public past</Badge>
                    </div>
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Event:</span>{" "}
                      {item.event_title || "—"}
                    </p>
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Presenter:</span>{" "}
                      {item.presenter || "—"}
                    </p>
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Submitter:</span>{" "}
                      {item.submitter_name || "—"}
                    </p>
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Session:</span>{" "}
                      {formatRange(item.start_date, item.end_date)}
                    </p>
                    <p className="text-xs text-slate-500">
                      Submitted {format(new Date(item.created_at), "PPpp")}
                    </p>
                  </div>

                  <Button asChild variant="outline" size="sm">
                    <Link
                      href={`/events/${item.event_id}/schedules/${item.schedule_id}`}
                    >
                      View session
                      <ExternalLink className="ml-2 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <FileImage className="h-3.5 w-3.5" />
                    {item.photos.length} photo{item.photos.length === 1 ? "" : "s"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Video className="h-3.5 w-3.5" />
                    {item.recording ? "1 recording" : "No recording"}
                  </span>
                  <span>{item.attachments_count} total file(s)</span>
                </div>

                {(item.recording || item.photos.length > 0) && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {item.recording && (
                      <ClosureMediaPreview
                        fileName={item.recording.file_name}
                        filePath={item.recording.file_path}
                      />
                    )}
                    {item.photos.map((photo) => (
                      <ClosureMediaPreview
                        key={photo.attachment_id}
                        fileName={photo.file_name}
                        filePath={photo.file_path}
                      />
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-slate-500">
              Page {meta.page} of {meta.totalPages} · {meta.total} submission
              {meta.total === 1 ? "" : "s"}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= meta.totalPages || isFetching}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
