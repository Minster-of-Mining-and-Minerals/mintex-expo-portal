"use client";

import { Fragment, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useGetPublicEventOverviewQuery } from "@/redux/api/eventManagementApi";
import { useGetPublicFaqsQuery, type FaqAudience } from "@/redux/api/websiteApi";

export const AUDIENCE_LABELS: Record<FaqAudience, string> = {
  visitors: "Visitors",
  exhibitors: "Exhibitors",
  sponsors: "Sponsors",
};

/** "2027-02-08" → a calendar date that does not shift with the visitor's time zone. */
export function formatDay(iso: string | undefined | null, locale: string, opts: Intl.DateTimeFormatOptions) {
  if (!iso) return null;
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(locale === "am" ? "am-ET" : "en-GB", { ...opts, timeZone: "UTC" }).format(d);
}

/** "Millennium Hall, Addis Ababa" + "Addis Ababa, Ethiopia" → "Millennium Hall, Addis Ababa, Ethiopia" */
export function eventVenueText(venue?: string | null, location?: string | null) {
  const parts = [venue, location].filter(Boolean).join(",").split(",").map((x) => x.trim()).filter(Boolean);
  return parts.filter((x, i) => parts.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i).join(", ");
}

export type FaqVars = { event_title: string; event_dates: string; event_venue: string };

/** Values for the {event_…} placeholders, from the current event. */
export function useFaqVars(): FaqVars {
  const locale = useLocale();
  const { data } = useGetPublicEventOverviewQuery();
  const event = data?.data?.event;
  let dates = "on dates to be announced";
  if (event?.start_date) {
    const start = formatDay(event.start_date, locale, { day: "numeric", month: "long" });
    const end = formatDay(event.end_date || event.start_date, locale, { day: "numeric", month: "long", year: "numeric" });
    if (start && end) dates = event.end_date && event.end_date !== event.start_date ? `${start} – ${end}` : end;
  }
  const venue = eventVenueText(event?.venue, event?.location);
  return { event_title: event?.title || "MINTEX", event_dates: dates, event_venue: venue || "a venue to be announced" };
}

const LINK_RE = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
const linkClass = "font-semibold text-[#073A55] underline underline-offset-4 hover:text-[#052B40]";

function renderLine(line: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(LINK_RE)) {
    const [whole, text, href] = m;
    if (m.index! > last) out.push(line.slice(last, m.index));
    if (/^\/(?!\/)/.test(href)) {
      out.push(<Link key={`${key}-${m.index}`} href={href} className={linkClass}>{text}</Link>);
    } else if (/^(https?:\/\/|mailto:)/i.test(href)) {
      out.push(
        <a key={`${key}-${m.index}`} href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer" className={linkClass}>
          {text}
          {!href.startsWith("mailto:") && <span className="sr-only"> (opens in a new tab)</span>}
        </a>,
      );
    } else out.push(whole);
    last = m.index! + whole.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** Answer text → paragraphs with links, placeholders filled in. Plain text only: nothing is parsed as HTML. */
export function FaqAnswer({ text, vars, className }: { text: string; vars: FaqVars; className?: string }) {
  const filled = text.replace(/\{(event_title|event_dates|event_venue)\}/g, (_, k: keyof FaqVars) => vars[k]);
  const paragraphs = filled.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={className}>
      {paragraphs.map((p, i) => (
        <p key={i} className={i > 0 ? "mt-3" : undefined}>
          {p.split("\n").map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {renderLine(line, `${i}-${j}`)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}

export function usePublicFaqs() {
  const { data = [], isLoading, isError, refetch } = useGetPublicFaqsQuery();
  return { faqs: data, isLoading, isError, refetch };
}
