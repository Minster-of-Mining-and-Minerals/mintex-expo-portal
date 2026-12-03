"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import PublicHeader from "@/components/layout/public-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGetPastRegistrationConfigQuery,
  useGetPastRegistrationEventsQuery,
  useSubmitPastEventRegistrationMutation,
} from "@/redux/api/portalSettingsApi";
import { ChevronLeft, Upload, CalendarDays, CheckCircle2, FileText } from "lucide-react";
import {
  PORTAL_SESSION_DEFAULT_END,
  PORTAL_SESSION_DEFAULT_START,
  PORTAL_SESSION_WINDOW_END,
  PORTAL_SESSION_WINDOW_START,
  addMinutesToTime,
  getDefaultPortalEndTime,
} from "@/lib/portalSessionTime";

function isMondayDateString(dateStr: string): boolean {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getDay() === 1;
}

export default function PastEventRegistrationPage() {
  const t = useTranslations("PastEventRegistration");
  const { data: configData, isLoading: configLoading } =
    useGetPastRegistrationConfigQuery();
  const enabled = configData?.data?.enabled === true;

  const {
    data: eventsData,
    isLoading: eventsLoading,
    error: eventsError,
  } = useGetPastRegistrationEventsQuery(undefined, { skip: !enabled });

  const [submitRegistration, { isLoading: submitting }] =
    useSubmitPastEventRegistrationMutation();

  const [eventId, setEventId] = useState("");
  const [topic, setTopic] = useState("");
  const [presenter, setPresenter] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [startTime, setStartTime] = useState(PORTAL_SESSION_DEFAULT_START);
  const [endTime, setEndTime] = useState(PORTAL_SESSION_DEFAULT_END);
  const [submitterName, setSubmitterName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [referenceFiles, setReferenceFiles] = useState<File[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const events = eventsData?.data ?? [];

  const mondayValid = useMemo(() => {
    if (!sessionDate) return null;
    return isMondayDateString(sessionDate);
  }, [sessionDate]);

  const resetForm = () => {
    setEventId("");
    setTopic("");
    setPresenter("");
    setSessionDate("");
    setStartTime(PORTAL_SESSION_DEFAULT_START);
    setEndTime(PORTAL_SESSION_DEFAULT_END);
    setSubmitterName("");
    setFiles([]);
    setReferenceFiles([]);
    setSubmitted(false);
  };

  const onStartTimeChange = (value: string) => {
    setStartTime(value);
    if (value) {
      setEndTime(getDefaultPortalEndTime(value));
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!eventId) {
      toast.error(t("errors.eventRequired"));
      return;
    }
    if (!topic.trim()) {
      toast.error(t("errors.topicRequired"));
      return;
    }
    if (!presenter.trim()) {
      toast.error(t("errors.presenterRequired"));
      return;
    }
    if (!sessionDate) {
      toast.error(t("errors.dateRequired"));
      return;
    }
    if (mondayValid === false) {
      toast.error(t("errors.mondayOnly"));
      return;
    }
    if (!startTime || !endTime) {
      toast.error(t("errors.timeRequired"));
      return;
    }
    if (!submitterName.trim()) {
      toast.error(t("errors.submitterRequired"));
      return;
    }
    if (!files.length) {
      toast.error(t("errors.filesRequired"));
      return;
    }

    try {
      await submitRegistration({
        event_id: eventId,
        topic: topic.trim(),
        presenter: presenter.trim(),
        session_date: sessionDate,
        start_time: startTime,
        end_time: endTime,
        submitter_name: submitterName.trim(),
        files,
        reference_files: referenceFiles,
      }).unwrap();

      setSubmitted(true);
      toast.success(t("success"));
    } catch (err: unknown) {
      const message =
        (err as { data?: { message?: string } })?.data?.message ||
        t("errors.submitFailed");
      toast.error(message);
    }
  };

  if (configLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicHeader />
        <main className="mx-auto max-w-3xl px-4 pt-[calc(var(--public-nav-h)+2rem)] pb-24">
          <Skeleton className="h-10 w-2/3 mb-4" />
          <Skeleton className="h-64 w-full" />
        </main>
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicHeader />
        <main className="mx-auto max-w-3xl px-4 pt-[calc(var(--public-nav-h)+2rem)] pb-24 text-center">
          <h1 className="text-2xl font-bold text-slate-900">{t("title")}</h1>
          <p className="mt-4 text-slate-600">{t("disabled")}</p>
          <Button asChild variant="outline" className="mt-8">
            <Link href="/">
              <ChevronLeft className="mr-2 h-4 w-4" />
              {t("backHome")}
            </Link>
          </Button>
        </main>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicHeader />
        <main className="mx-auto max-w-3xl px-4 pt-[calc(var(--public-nav-h)+2rem)] pb-24 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            {t("successTitle")}
          </h1>
          <p className="mt-3 text-slate-600">{t("successDescription")}</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild>
              <Link href="/browse-events">{t("viewSessions")}</Link>
            </Button>
            <Button variant="outline" onClick={resetForm}>
              {t("registerAnother")}
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-4 pt-[calc(var(--public-nav-h)+2rem)] pb-24">
        <Button asChild variant="ghost" className="mb-6 -ml-2">
          <Link href="/">
            <ChevronLeft className="mr-2 h-4 w-4" />
            {t("backHome")}
          </Link>
        </Button>

        <div className="mb-8">
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tabular-nums">{t("title")}</h1>
          <p className="mt-3 text-slate-600">{t("subtitle")}</p>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="space-y-2">
            <Label htmlFor="event">{t("fields.event")}</Label>
            {eventsLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : eventsError ? (
              <p className="text-sm text-destructive">{t("errors.loadEvents")}</p>
            ) : (
              <Select value={eventId} onValueChange={setEventId}>
                <SelectTrigger id="event">
                  <SelectValue placeholder={t("placeholders.event")} />
                </SelectTrigger>
                <SelectContent>
                  {events.map((event) => (
                    <SelectItem key={event.event_id} value={event.event_id}>
                      {event.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="topic">{t("fields.topic")}</Label>
            <Textarea
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t("placeholders.topic")}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="presenter">{t("fields.presenter")}</Label>
            <Input
              id="presenter"
              value={presenter}
              onChange={(e) => setPresenter(e.target.value)}
              placeholder={t("placeholders.presenter")}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2 sm:col-span-1">
              <Label htmlFor="session_date">{t("fields.sessionDate")}</Label>
              <div className="relative">
                <CalendarDays className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="session_date"
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="pl-9"
                />
              </div>
              {sessionDate && mondayValid === false && (
                <p className="text-xs text-destructive">{t("errors.mondayOnly")}</p>
              )}
              <p className="text-xs text-slate-500">{t("hints.mondayOnly")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="start_time">{t("fields.startTime")}</Label>
              <Input
                id="start_time"
                type="time"
                min={PORTAL_SESSION_WINDOW_START}
                max={PORTAL_SESSION_WINDOW_END}
                value={startTime}
                onChange={(e) => onStartTimeChange(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_time">{t("fields.endTime")}</Label>
              <Input
                id="end_time"
                type="time"
                min={PORTAL_SESSION_WINDOW_START}
                max={PORTAL_SESSION_WINDOW_END}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">{t("hints.sessionTimeWindow")}</p>

          <div className="space-y-2">
            <Label htmlFor="submitter_name">{t("fields.submitterName")}</Label>
            <Input
              id="submitter_name"
              value={submitterName}
              onChange={(e) => setSubmitterName(e.target.value)}
              placeholder={t("placeholders.submitterName")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="files">{t("fields.attachments")}</Label>
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <Input
                id="files"
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={(e) => setFiles(Array.from(e.target.files || []))}
              />
              <p className="mt-2 text-xs text-slate-500">{t("hints.attachments")}</p>
              {files.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-slate-700">
                  {files.map((file) => (
                    <li key={`${file.name}-${file.size}`} className="flex items-center gap-2">
                      <Upload className="h-3.5 w-3.5 text-primary" />
                      {file.name}
                      <span className="text-xs text-slate-400">
                        ({Math.round(file.size / 1024)} KB)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reference_files">{t("fields.referenceDocuments")}</Label>
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <Input
                id="reference_files"
                type="file"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.odt,.odp,.ods,.txt,.rtf,.csv,.zip,.rar,.7z,image/*,video/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                multiple
                onChange={(e) =>
                  setReferenceFiles(Array.from(e.target.files || []))
                }
              />
              <p className="mt-2 text-xs text-slate-500">
                {t("hints.referenceDocuments")}
              </p>
              {referenceFiles.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-slate-700">
                  {referenceFiles.map((file) => (
                    <li
                      key={`${file.name}-${file.size}`}
                      className="flex items-center gap-2"
                    >
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      {file.name}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? t("submitting") : t("submit")}
          </Button>
        </form>
      </main>
      <SiteFooter />
    </div>
  );
}
