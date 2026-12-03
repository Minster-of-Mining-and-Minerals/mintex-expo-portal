"use client";

import type { EventProgramItem, SpeakerItem } from "@/redux/types/eventManagement";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Check, Clock, Globe, MapPin, Plus } from "lucide-react";
import { toFileSrc } from "@/utils/fileUrl";
import { cn } from "@/lib/utils";

/** "09:00:00" → "09:00" */
export const hhmm = (t?: string) => (t ? t.slice(0, 5) : "");

/** "Day 2 · 11:00" for a programme, as far as the data allows. */
export function sessionWhen(p: EventProgramItem): string {
  const day = p.day?.day_number ? `Day ${p.day.day_number}` : p.day?.title;
  return [day, hhmm(p.start_time)].filter(Boolean).join(" · ");
}

/** A speaker's sessions in programme order (day, then start time). */
export function sortedSessions(speaker: SpeakerItem): EventProgramItem[] {
  return [...(speaker.programs ?? [])].sort(
    (a, b) => (a.day?.day_number ?? 99) - (b.day?.day_number ?? 99) || a.start_time.localeCompare(b.start_time)
  );
}

/** Keeps public dialogs below the fixed site navbar. */
export const BELOW_NAV_DIALOG =
  "top-[calc(50%+var(--public-nav-h)/2)] max-h-[calc(100dvh-var(--public-nav-h)-2rem)] overflow-y-auto";

export const sessionRoom = (p: EventProgramItem) => p.venue?.name || p.stage_or_area || "";

const TAG_CLASS: Record<string, string> = {
  "Keynote Speaker": "bg-[#052B40] text-white",
  Moderator: "bg-[#FBF5E3] text-[#6B500A] border border-[#E8C468]",
};
const TAG_BASE = "inline-flex h-[26px] items-center rounded-md px-2.5 text-xs font-bold";

export function CategoryTag({ category, className = "" }: { category?: string; className?: string }) {
  if (!category) return null;
  const tone = TAG_CLASS[category] ?? "bg-white text-[#073A55] border border-[#C9D8E1]";
  return <span className={cn(TAG_BASE, tone, className)}>{category}</span>;
}

/** Plain silhouette shown when a speaker has no photo. */
function Silhouette({ dark, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" fill={dark ? "#2E6A8C" : "#9DB5C3"} className={`block ${className}`}>
      <circle cx="50" cy="35" r="19" />
      <path d="M10 100c0-24 18-41 40-41s40 17 40 41z" />
    </svg>
  );
}

/** Photo, or a silhouette on the navy (dark) or pale blue background. */
export function SpeakerPhoto({
  speaker,
  dark,
  className = "",
  silhouetteClass = "w-[72%]",
}: {
  speaker: SpeakerItem;
  dark?: boolean;
  className?: string;
  silhouetteClass?: string;
}) {
  const bg = dark
    ? "bg-[radial-gradient(120%_90%_at_50%_100%,#0B4F73_0%,#073A55_55%,#052B40_100%)]"
    : "bg-[linear-gradient(180deg,#E8F0F4_0%,#C9D8E1_100%)]";
  return (
    <span className={`relative flex items-end justify-center overflow-hidden ${bg} ${className}`}>
      {speaker.photo_url ? (
        // Faces sit in the upper part of most portraits, so crop from just above the centre
        <img src={toFileSrc(speaker.photo_url)} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_22%]" />
      ) : (
        <Silhouette dark={dark} className={silhouetteClass} />
      )}
    </span>
  );
}

const LinkedInIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.1c0-1.22-.02-2.8-1.7-2.8-1.71 0-1.97 1.33-1.97 2.7V21h-4z" />
  </svg>
);
const XIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" />
  </svg>
);

/** LinkedIn / X / website buttons for the links the speaker has. */
export function SpeakerSocials({ speaker, onDark }: { speaker: SpeakerItem; onDark?: boolean }) {
  const links = [
    { href: speaker.linkedin_url, label: "LinkedIn profile", icon: <LinkedInIcon /> },
    { href: speaker.twitter_url, label: "X profile", icon: <XIcon /> },
    { href: speaker.website_url, label: "Website", icon: <Globe className="h-[18px] w-[18px]" aria-hidden="true" /> },
  ].filter((l) => !!l.href);
  if (links.length === 0) return null;
  const tone = onDark
    ? "border-white/35 text-white hover:bg-white/10"
    : "border-slate-300 text-[#073A55] hover:bg-[#E8F0F4]";
  return (
    <div className="flex gap-2.5">
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href}
          target="_blank"
          rel="noreferrer"
          aria-label={`${speaker.name}: ${l.label}`}
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${tone}`}
        >
          {l.icon}
        </a>
      ))}
    </div>
  );
}

/** Grid card; the whole card opens the profile. */
export function SpeakerCard({ speaker, onOpen }: { speaker: SpeakerItem; onOpen: () => void }) {
  const first = sortedSessions(speaker)[0];
  return (
    <li className="flex">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View profile: ${speaker.name}${speaker.job_title ? `, ${speaker.job_title}` : ""}`}
        className="group flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-shadow hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2"
      >
        <span className="relative block">
          <SpeakerPhoto speaker={speaker} className="aspect-[4/4.2] w-full" />
          {/* Smaller labels on phones, where cards sit two to a row */}
          <CategoryTag
            category={speaker.category}
            className="absolute left-2 top-2 h-6 max-w-[calc(100%-1rem)] truncate px-2 text-[11px] sm:left-3 sm:top-3 sm:h-[26px] sm:px-2.5 sm:text-xs"
          />
          {speaker.country && (
            <span className="absolute bottom-2 right-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-full bg-[#052B40]/85 px-2 py-0.5 text-[11px] font-semibold text-white sm:bottom-3 sm:right-3 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{speaker.country}</span>
            </span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1 px-3 pb-4 pt-3 sm:gap-1.5 sm:px-[18px] sm:pb-5 sm:pt-[18px]">
          <span className="text-[15px] font-bold leading-snug text-[#052B40] group-hover:underline sm:text-lg">{speaker.name}</span>
          {speaker.job_title && <span className="text-[13px] leading-snug text-slate-700 sm:text-sm">{speaker.job_title}</span>}
          {speaker.organization && <span className="text-[13px] leading-snug text-slate-600 sm:text-sm">{speaker.organization}</span>}
          {first && (
            <span className="mt-auto flex items-center gap-1.5 border-t border-slate-200 pt-2.5 text-xs font-semibold text-[#8B6A0E] sm:gap-2 sm:pt-3 sm:text-[13px]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {sessionWhen(first)}
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

/** Full profile with the speaker's sessions. */
export function SpeakerProfileDialog({ speaker, onClose }: { speaker: SpeakerItem | null; onClose: () => void }) {
  return (
    <Dialog open={!!speaker} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`${BELOW_NAV_DIALOG} gap-0 rounded-[20px] p-0 sm:max-w-[min(1000px,calc(100%-3rem))] sm:p-0`}
      >
        {speaker && (
          <div className="lg:grid lg:grid-cols-[minmax(280px,360px)_1fr]">
            {/* Desktop: whole portrait (4:5) in a navy column that stays put while the details scroll */}
            <div className="hidden bg-[#052B40] lg:block">
              <SpeakerPhoto
                speaker={speaker}
                dark
                className="sticky top-0 aspect-[4/5] w-full"
                silhouetteClass="w-[80%]"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-4 p-5 sm:p-8">
              <div className="flex items-start gap-4 pr-8">
                {/* Phone: small portrait next to the name */}
                <SpeakerPhoto
                  speaker={speaker}
                  dark
                  className="aspect-[4/5] w-24 shrink-0 rounded-2xl sm:w-28 lg:hidden"
                  silhouetteClass="w-[80%]"
                />
                <div className="flex min-w-0 flex-col gap-1.5">
                  <CategoryTag category={speaker.category} className="w-fit" />
                  <DialogTitle className="text-2xl font-extrabold leading-tight text-[#052B40] sm:text-[28px]">
                    {speaker.name}
                  </DialogTitle>
                  <DialogDescription className="text-[15px] text-slate-700 sm:text-base">
                    {[speaker.job_title, speaker.organization].filter(Boolean).join(" · ")}
                  </DialogDescription>
                  {speaker.country && (
                    <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {speaker.country}
                    </span>
                  )}
                </div>
              </div>
              {speaker.biography && <p className="text-[15px] leading-relaxed text-slate-700">{speaker.biography}</p>}

              {!!speaker.expertise_areas?.length && (
                <div className="flex flex-col gap-2">
                  <span className="text-[13px] font-bold text-[#052B40]">Expertise</span>
                  <div className="flex flex-wrap gap-2">
                    {speaker.expertise_areas.map((x) => (
                      <span key={x} className="rounded-full bg-[#E8F0F4] px-3 py-1 text-[13px] font-semibold text-[#073A55]">
                        {x}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <span className="text-[13px] font-bold text-[#052B40]">Sessions</span>
                {sortedSessions(speaker).length === 0 ? (
                  <span className="text-sm text-slate-600">Sessions will be announced with the programme.</span>
                ) : (
                  sortedSessions(speaker).map((p) => {
                    const where = [sessionWhen(p), sessionRoom(p)].filter(Boolean).join(" · ");
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 px-4 py-3.5"
                      >
                        <span className="flex min-w-0 flex-col gap-0.5">
                          <span className="font-bold text-slate-900">{p.title}</span>
                          {where && <span className="text-[13px] text-slate-600">{where}</span>}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
              <SpeakerSocials speaker={speaker} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function AgendaButton({ saved, onClick }: { saved: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={saved}
      onClick={onClick}
      className={`inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 sm:w-auto text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073A55] focus-visible:ring-offset-2 ${
        saved
          ? "border border-[#E8C468] bg-[#E8C468] text-[#052B40]"
          : "border-[1.5px] border-[#073A55] bg-white text-[#073A55] hover:bg-[#E8F0F4]"
      }`}
    >
      {saved ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
      {saved ? "In my agenda" : "Add to agenda"}
    </button>
  );
}
