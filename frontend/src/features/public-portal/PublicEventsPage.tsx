"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { useTranslations } from "next-intl";
import PublicHeader from "@/components/layout/public-header";
import { Link } from "@/i18n/navigation";
import { useGetPublicEventsCatalogQuery } from "@/redux/api/publicEventPortalApi";
import type {
  PublicEventCatalogItem,
  PublicEventSession,
  PublicSessionDisplayStatus,
} from "@/redux/types/publicEventPortal";
import { ClosureMediaPreview } from "@/features/event-management/ClosureMediaPreview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Calendar,
  ChevronLeft,
  Clock,
  ExternalLink,
  FileImage,
  Layers,
  Radio,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | PublicSessionDisplayStatus;

const STATUS_META: Record<
  PublicSessionDisplayStatus,
  { labelKey: string; className: string }
> = {
  upcoming: {
    labelKey: "status.upcoming",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  live: {
    labelKey: "status.live",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  past: {
    labelKey: "status.past",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  cancelled: {
    labelKey: "status.cancelled",
    className: "bg-red-50 text-red-700 border-red-200",
  },
};

function formatSessionRange(session: PublicEventSession) {
  const start = new Date(session.start_date);
  const end = new Date(session.end_date);
  if (Number.isNaN(start.getTime())) return "—";
  const date = format(start, "PPP");
  const startTime = format(start, "p");
  const endTime = Number.isNaN(end.getTime()) ? "" : format(end, "p");
  return endTime ? `${date} · ${startTime} – ${endTime}` : `${date} · ${startTime}`;
}

function SessionStatusBadge({
  status,
  t,
}: {
  status: PublicSessionDisplayStatus;
  t: ReturnType<typeof useTranslations>;
}) {
  const meta = STATUS_META[status];
  return (
    <Badge variant="outline" className={cn("font-semibold uppercase text-[10px]", meta.className)}>
      {t(meta.labelKey)}
    </Badge>
  );
}

function SessionCard({
  session,
  t,
}: {
  session: PublicEventSession;
  t: ReturnType<typeof useTranslations>;
}) {
  const [expanded, setExpanded] = useState(false);
  const title = session.topic?.trim() || session.title?.trim() || t("session.defaultTitle");
  const hasAttachments =
    session.is_closed &&
    session.attachments &&
    (session.attachments.recording || session.attachments.photos.length > 0);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left p-5 hover:bg-slate-50/80 transition-colors"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 flex items-start gap-2 text-sm text-slate-600">
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              {formatSessionRange(session)}
            </p>
            {session.presenter?.trim() && (
              <p className="mt-1 text-sm text-slate-500">
                {t("session.presenter")}: {session.presenter}
              </p>
            )}
          </div>
          <SessionStatusBadge status={session.display_status} t={t} />
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {expanded ? t("session.hideDetails") : t("session.showDetails")}
        </p>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 px-5 pb-5 pt-4 space-y-4 bg-slate-50/50">
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                {t("session.scheduleStatus")}
              </p>
              <p className="mt-1 text-slate-800">{session.status}</p>
            </div>
            {session.closure_status && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t("session.closureStatus")}
                </p>
                <p className="mt-1 text-slate-800">{session.closure_status}</p>
              </div>
            )}
            {session.closed_at && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {t("session.closedAt")}
                </p>
                <p className="mt-1 text-slate-800">
                  {format(new Date(session.closed_at), "PPP p")}
                </p>
              </div>
            )}
          </div>

          {session.display_status === "live" && session.session_link && (
            <a
              href={session.session_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
            >
              <Radio className="h-4 w-4" />
              {t("session.joinLive")}
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          )}

          {session.display_status === "upcoming" && session.session_link && (
            <a
              href={session.session_link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <ExternalLink className="h-4 w-4" />
              {t("session.meetingLink")}
            </a>
          )}

          {hasAttachments && session.attachments && (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <FileImage className="h-4 w-4 text-primary" />
                {t("session.closureFiles")}
              </h4>

              {session.attachments.recording && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5" />
                    {t("session.recording")}
                  </p>
                  <ClosureMediaPreview
                    fileName={session.attachments.recording.file_name}
                    filePath={session.attachments.recording.file_path}
                    compact
                  />
                </div>
              )}

              {session.attachments.photos.length > 0 && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t("session.photos")}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {session.attachments.photos.map((photo) => (
                      <div
                        key={photo.attachment.attachment_id}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2"
                      >
                        <p className="text-xs font-medium text-slate-600">
                          {photo.structure_name}
                        </p>
                        <ClosureMediaPreview
                          fileName={photo.attachment.file_name}
                          filePath={photo.attachment.file_path}
                          compact
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {session.is_closed && !hasAttachments && (
            <p className="text-sm text-slate-500">{t("session.noAttachments")}</p>
          )}
        </div>
      )}
    </article>
  );
}

function EventGroup({
  event,
  filter,
  t,
}: {
  event: PublicEventCatalogItem;
  filter: StatusFilter;
  t: ReturnType<typeof useTranslations>;
}) {
  const sessions = useMemo(() => {
    if (filter === "all") return event.schedules;
    return event.schedules.filter((s) => s.display_status === filter);
  }, [event.schedules, filter]);

  if (sessions.length === 0) return null;

  return (
    <section className="rounded-[1.75rem] border border-slate-200 bg-white shadow-md overflow-hidden">
      <div className="bg-gradient-to-r from-primary/10 via-white to-blue-50 px-6 py-5 border-b border-slate-100">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-primary mb-2">
              <Calendar className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-widest">
                {t("event.label")}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{event.title}</h2>
            {event.description && (
              <p className="mt-2 text-sm text-slate-600 max-w-3xl">{event.description}</p>
            )}
          </div>
          <Badge variant="secondary" className="shrink-0">
            {t("event.sessionCount", { count: sessions.length })}
          </Badge>
        </div>
        {event.structure && (
          <p className="mt-3 text-sm text-slate-500">
            {t("event.host")}: <span className="font-medium text-slate-700">{event.structure.name}</span>
          </p>
        )}
      </div>

      <div className="p-6 grid gap-4">
        {sessions.map((session) => (
          <SessionCard key={session.schedule_id} session={session} t={t} />
        ))}
      </div>
    </section>
  );
}

export default function PublicEventsPage() {
  const t = useTranslations("PublicEvents");
  const { data, isLoading, isError, refetch } = useGetPublicEventsCatalogQuery();
  const [filter, setFilter] = useState<StatusFilter>("all");

  const counts = useMemo(() => {
    const all = data ?? [];
    const tally = { all: 0, upcoming: 0, live: 0, past: 0, cancelled: 0 };
    for (const event of all) {
      for (const session of event.schedules) {
        tally.all += 1;
        tally[session.display_status] += 1;
      }
    }
    return tally;
  }, [data]);

  const visibleEvents = useMemo(() => {
    if (!data) return [];
    if (filter === "all") return data;
    return data.filter((event) =>
      event.schedules.some((s) => s.display_status === filter),
    );
  }, [data, filter]);

  const filters: { id: StatusFilter; label: string; count: number }[] = [
    { id: "all", label: t("filters.all"), count: counts.all },
    { id: "live", label: t("filters.live"), count: counts.live },
    { id: "upcoming", label: t("filters.upcoming"), count: counts.upcoming },
    { id: "past", label: t("filters.past"), count: counts.past },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <PublicHeader />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <div className="mb-8">
          <Link
            href="/"
            className="inline-flex items-center text-sm text-slate-500 hover:text-slate-800 mb-4"
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            {t("backHome")}
          </Link>
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-primary/10 p-3 text-primary">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{t("title")}</h1>
              <p className="mt-2 text-slate-600 max-w-2xl">{t("subtitle")}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {filters.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={filter === item.id ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(item.id)}
              className="rounded-full"
            >
              {item.label}
              <span className="ml-1.5 opacity-70">({item.count})</span>
            </Button>
          ))}
        </div>

        {isLoading && (
          <div className="space-y-6">
            <Skeleton className="h-48 w-full rounded-3xl" />
            <Skeleton className="h-48 w-full rounded-3xl" />
          </div>
        )}

        {isError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-red-800 font-medium">{t("error")}</p>
            <Button className="mt-4" onClick={() => refetch()}>
              {t("retry")}
            </Button>
          </div>
        )}

        {!isLoading && !isError && visibleEvents.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-slate-600">{t("empty")}</p>
          </div>
        )}

        {!isLoading && !isError && visibleEvents.length > 0 && (
          <div className="space-y-8">
            {visibleEvents.map((event) => (
              <EventGroup key={event.event_id} event={event} filter={filter} t={t} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
