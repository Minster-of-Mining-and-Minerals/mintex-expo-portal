"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/common/StateViews";
import { Skeleton } from "@/components/ui/skeleton";
import { usePermissions } from "@/hooks/usePermissions";
import { getFileUrl } from "@/utils/fileUrl";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import {
  HERO_TITLE_PREVIEW_CLASS,
  HERO_TITLE_SIZES,
  type HeroTitleSize,
  toTitleSize,
} from "@/features/public-portal/home/heroTitleSize";
import { type PublicBranding, useGetPublicBrandingQuery } from "@/redux/api/brandingApi";
import enMessages from "../../../../../../../messages/en.json";
import amMessages from "../../../../../../../messages/am.json";
import {
  type HeroSlide,
  type HeroSlideBody,
  useCreateHeroSlideMutation,
  useDeleteHeroSlideMutation,
  useGetAdminHeroSlidesQuery,
  useReorderHeroSlidesMutation,
  useUpdateHeroSettingsMutation,
  useUpdateHeroSlideMutation,
} from "@/redux/api/heroSlidesApi";

// ─── Constants ───────────────────────────────────────────────────────────────
/** Same built-in photo the home page uses when nothing is uploaded. */
const BUILT_IN_PHOTO = "/mintex/hands.jpg";
const isBuiltIn = (path: string | null) => !!path && path.startsWith("/mintex/");
/** URL for a media path: built-in photos come from the website, uploads from the file server. */
const mediaUrl = (path: string | null) => (!path ? null : isBuiltIn(path) ? path : getFileUrl(path));

const INTERVALS = [4, 6, 8, 10, 12, 15];
const MAX_FILE_MB = 100;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];

/** Public pages a hero button can open. */
const SITE_PAGES = [
  { url: "/register", label: "Register" },
  { url: "/event", label: "Event overview" },
  { url: "/browse-events", label: "Browse events & sessions" },
  { url: "/floor-plan", label: "Floor plan" },
  { url: "/exhibitors", label: "Exhibitors" },
  { url: "/speakers", label: "Speakers" },
  { url: "/sponsor", label: "Sponsorship packages" },
  { url: "/gallery", label: "Gallery" },
  { url: "/about", label: "About MINTEX" },
  { url: "/help", label: "Help & Contact" },
  { url: "/login", label: "Check event (sign in)" },
];
const CUSTOM_LINK = "__custom__";

type Lang = "en" | "am";
const TEXT_KEYS = ["badge", "title", "highlight", "description", "primary_label", "secondary_label"] as const;
type TextKey = (typeof TEXT_KEYS)[number];

type Draft = {
  slide_id: string | null; // null = new slide
  media_type: "IMAGE" | "VIDEO";
  media_id: string | null;
  media_path: string | null; // for the preview
  texts: Record<`${TextKey}_${Lang}`, string>;
  title_size: HeroTitleSize;
  primary_url: string;
  secondary_url: string;
  is_active: boolean;
};

const emptyTexts = () =>
  Object.fromEntries(
    TEXT_KEYS.flatMap((k) => [
      [`${k}_en`, ""],
      [`${k}_am`, ""],
    ])
  ) as Draft["texts"];

const newDraft = (): Draft => ({
  slide_id: null,
  media_type: "IMAGE",
  media_id: null,
  media_path: null,
  texts: emptyTexts(),
  title_size: "LG",
  primary_url: "/register",
  secondary_url: "",
  is_active: true,
});

function toDraft(s: HeroSlide): Draft {
  const texts = emptyTexts();
  for (const k of TEXT_KEYS) {
    texts[`${k}_en`] = (s[`${k}_en` as keyof HeroSlide] as string | null) ?? "";
    texts[`${k}_am`] = (s[`${k}_am` as keyof HeroSlide] as string | null) ?? "";
  }
  return {
    slide_id: s.slide_id,
    media_type: s.media_type,
    media_id: s.media_attachment_id,
    media_path: s.media_file_path,
    texts,
    title_size: toTitleSize(s.title_size),
    primary_url: s.primary_url ?? "",
    secondary_url: s.secondary_url ?? "",
    is_active: s.is_active,
  };
}

/**
 * The slide the home page shows while no slide is switched on: built from the
 * Branding settings, falling back to the built-in texts and photo (same rules as the home page).
 */
function defaultSlideDraft(b: PublicBranding | undefined): Draft {
  const texts = emptyTexts();
  for (const [lang, m] of [
    ["en", enMessages.HomePage],
    ["am", amMessages.HomePage],
  ] as const) {
    const pick = (v: string | null | undefined, fallback: string) => v?.trim() || fallback;
    texts[`badge_${lang}`] = pick(b?.[`hero_badge_${lang}`], m.badge);
    texts[`title_${lang}`] = pick(b?.[`system_name_${lang}`], m.heading.line1);
    texts[`highlight_${lang}`] = pick(b?.[`hero_tagline_${lang}`], m.heading.line2);
    texts[`description_${lang}`] = pick(b?.[`hero_description_${lang}`], m.description);
    texts[`primary_label_${lang}`] = m.actions.browseEvents;
    texts[`secondary_label_${lang}`] = m.actions.checkEvent;
  }
  return {
    slide_id: null,
    media_type: "IMAGE",
    media_id: b?.hero_image_attachment_id ?? null,
    media_path: b?.hero_image_file_path || BUILT_IN_PHOTO,
    texts,
    title_size: "LG",
    primary_url: "/browse-events",
    secondary_url: "/login",
    is_active: true,
  };
}

const sameDraft =(a: Draft | null, b: Draft | null) => JSON.stringify(a) === JSON.stringify(b);

const isValidLink = (v: string) =>
  v.trim() === "" || (v.startsWith("/") && !v.startsWith("//")) || /^https?:\/\/\S+$/i.test(v.trim());

function slideTitle(s: HeroSlide) {
  return [s.title_en || s.title_am, s.highlight_en || s.highlight_am].filter(Boolean).join(" ") || "Untitled slide";
}

/** Text for the preview: chosen language, falling back to the other (as the home page does). */
const textFor = (d: Draft, key: TextKey, lang: Lang) =>
  (d.texts[`${key}_${lang}`] || d.texts[`${key}_${lang === "en" ? "am" : "en"}`]).trim();

// ─── Live preview ────────────────────────────────────────────────────────────
function SlidePreview({ draft, lang }: { draft: Draft; lang: Lang }) {
  const src = mediaUrl(draft.media_path);
  const badge = textFor(draft, "badge", lang);
  const title = textFor(draft, "title", lang);
  const highlight = textFor(draft, "highlight", lang);
  const description = textFor(draft, "description", lang);
  const b1 = textFor(draft, "primary_label", lang);
  const b2 = textFor(draft, "secondary_label", lang);

  return (
    <figure className="m-0">
      <div className="relative aspect-[16/8] w-full overflow-hidden rounded-lg bg-[#052B40] text-white">
        {src && draft.media_type === "IMAGE" && (
          <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover object-[60%_center]" />
        )}
        {src && draft.media_type === "VIDEO" && (
          <video src={src} muted autoPlay loop playsInline className="absolute inset-0 h-full w-full object-cover" />
        )}
        {!src && (
          <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">
            Add an image or video to see it here
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,43,64,0.96)_0%,rgba(5,43,64,0.72)_45%,rgba(5,43,64,0.30)_100%)]"
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-4 sm:p-5">
          {badge && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-golden-bright" aria-hidden="true" />
              {badge}
            </span>
          )}
          <p className={`${HERO_TITLE_PREVIEW_CLASS[draft.title_size]} font-bold leading-tight`}>
            {title || <span className="text-white/50">Your title</span>}
            {highlight && <span className="text-golden-bright"> {highlight}</span>}
          </p>
          {description && <p className="line-clamp-2 text-xs text-white/85 sm:text-sm">{description}</p>}
          {(b1 || b2) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {b1 && draft.primary_url && (
                <span className="rounded-full bg-golden-bright px-3 py-1 text-[11px] font-bold text-[#052B40]">{b1}</span>
              )}
              {b2 && draft.secondary_url && (
                <span className="rounded-full border border-white/70 px-3 py-1 text-[11px] font-bold">{b2}</span>
              )}
            </div>
          )}
        </div>
      </div>
      <figcaption className="mt-1.5 text-xs text-slate-500">
        Preview. The home page shows this full width.
      </figcaption>
    </figure>
  );
}

// ─── Media picker (upload with instant preview) ──────────────────────────────
function MediaPicker({
  draft,
  onChange,
  error,
}: {
  draft: Draft;
  onChange: (media: { id: string | null; path: string | null }) => void;
  error?: string;
}) {
  const [upload, { isLoading }] = useUploadAttachmentsMutation();
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isVideo = draft.media_type === "VIDEO";
  const allowed = isVideo ? VIDEO_TYPES : IMAGE_TYPES;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);
    if (!allowed.includes(file.type)) {
      setLocalError(isVideo ? "Choose an MP4 or WebM video." : "Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setLocalError(`This file is ${(file.size / 1024 / 1024).toFixed(0)} MB. The limit is ${MAX_FILE_MB} MB.`);
      return;
    }
    try {
      const res = await upload({ files: [file] }).unwrap();
      const att = res.attachments?.[0];
      if (!att) throw new Error("no attachment");
      onChange({ id: att.attachment_id, path: att.file_path });
    } catch {
      setLocalError("Upload failed. Check your internet and try again.");
    }
  };

  const src = mediaUrl(draft.media_path);
  const shownError = localError || error;

  return (
    <div className="space-y-2">
      {src ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-slate-50 p-2">
          <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-md bg-slate-200">
            {isVideo ? (
              <video src={src} muted className="h-full w-full object-cover" />
            ) : (
              <img src={src} alt="Selected media" className="h-full w-full object-cover" />
            )}
            {isVideo && (
              <span className="absolute inset-0 flex items-center justify-center bg-slate-900/35 text-white">
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col text-sm">
            <span className="font-medium text-slate-900">
              {isBuiltIn(draft.media_path) ? "Built-in photo" : isVideo ? "Video selected" : "Image selected"}
            </span>
            <span className="text-xs text-slate-500">
              {isBuiltIn(draft.media_path) ? "Kept when you save, or replace it with your own" : "Shown in the preview above"}
            </span>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} loading={isLoading}>
              {!isLoading && <RefreshCw />} {isLoading ? "Uploading…" : "Replace"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
              onClick={() => onChange({ id: null, path: null })}
              aria-label="Remove media"
            >
              <X /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor="hero-media-input"
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-[7.5rem] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-5 text-center transition-colors focus-within:ring-[3px] focus-within:ring-ring/50 ${
            shownError ? "border-red-600" : dragOver ? "border-primary bg-sky-50" : "border-input bg-card hover:bg-slate-50"
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-slate-500" aria-hidden="true" />
              <span className="text-sm font-medium text-slate-900">Uploading…</span>
            </>
          ) : (
            <>
              <Upload className="h-6 w-6 text-slate-500" aria-hidden="true" />
              <span className="text-sm font-medium text-slate-900">
                Drop {isVideo ? "a video" : "an image"} here, or click to choose
              </span>
              <span className="text-xs text-slate-500">
                {isVideo ? "MP4 or WebM, short and silent works best" : "JPG, PNG or WebP, landscape, 1920 × 1080 px or larger"}
              </span>
            </>
          )}
        </label>
      )}
      <input
        ref={inputRef}
        id="hero-media-input"
        type="file"
        accept={allowed.join(",")}
        className="sr-only"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {shownError && (
        <p role="alert" className="text-[13px] text-red-700">
          {shownError}
        </p>
      )}
    </div>
  );
}

// ─── Link picker (site page or custom link) ──────────────────────────────────
function LinkPicker({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const isKnown = SITE_PAGES.some((p) => p.url === value);
  const [custom, setCustom] = useState(!isKnown && value !== "");
  const selectValue = custom ? CUSTOM_LINK : value;

  return (
    <div className="space-y-2">
      <select
        id={id}
        value={selectValue}
        onChange={(e) => {
          if (e.target.value === CUSTOM_LINK) {
            setCustom(true);
            onChange("");
          } else {
            setCustom(false);
            onChange(e.target.value);
          }
        }}
        className="h-9 w-full rounded-md border border-input bg-card px-2 text-base text-foreground md:text-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value="">No link (hide the button)</option>
        {SITE_PAGES.map((p) => (
          <option key={p.url} value={p.url}>
            {p.label}
          </option>
        ))}
        <option value={CUSTOM_LINK}>Other link…</option>
      </select>
      {custom && (
        <Input
          aria-label="Link address"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://example.com or /page"
          aria-invalid={!!error || undefined}
        />
      )}
      {error && (
        <p role="alert" className="text-[13px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function HeroSlidesPage() {
  const { can } = usePermissions();
  const canSave = can("SYSTEM_BRANDING:UPDATE");

  const { data, isLoading, isError, refetch, isFetching } = useGetAdminHeroSlidesQuery();
  const [createSlide, { isLoading: creating }] = useCreateHeroSlideMutation();
  const [updateSlide, { isLoading: updating }] = useUpdateHeroSlideMutation();
  const [deleteSlide, { isLoading: deleting }] = useDeleteHeroSlideMutation();
  const [reorder, { isLoading: reordering }] = useReorderHeroSlidesMutation();
  const [saveSettings] = useUpdateHeroSettingsMutation();
  const [uploadFiles, { isLoading: uploadingBuiltIn }] = useUploadAttachmentsMutation();
  const { data: brandingData } = useGetPublicBrandingQuery();

  const slides = useMemo(() => data?.data?.slides ?? [], [data]);
  const interval = data?.data?.interval_seconds ?? 6;
  /** What the home page shows while no slide is switched on. */
  const defaultSlide = useMemo(() => defaultSlideDraft(brandingData?.data), [brandingData]);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [baseline, setBaseline] = useState<Draft | null>(null);
  // The admin edits English only. Saved Amharic texts are kept as they are.
  const lang: Lang = "en";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState<(() => void) | null>(null);
  const editorRef = useRef<HTMLElement>(null);

  const dirty = !!draft && !sameDraft(draft, baseline);
  const saving = creating || updating || uploadingBuiltIn;

  /** True while the editor holds the default slide (being customised into a real slide). */
  const [editingDefault, setEditingDefault] = useState(false);

  // Once loaded, open the first slide, or the default slide when there are none,
  // so the page always starts by showing what is on the home page
  // (React "adjust state while rendering" pattern).
  const [autoSelected, setAutoSelected] = useState(false);
  if (!autoSelected && !draft && data && (slides.length > 0 || brandingData)) {
    setAutoSelected(true);
    const first = slides.length > 0 ? toDraft(slides[0]) : defaultSlide;
    setDraft(first);
    setBaseline(first);
    setEditingDefault(slides.length === 0);
  }

  // Warn before leaving the page with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const openDraft = (next: Draft, source?: "default") => {
    const run = () => {
      setDraft(next);
      setBaseline(next);
      setEditingDefault(source === "default");
      setErrors({});
      // On phones the editor is below the list: bring it into view
      if (window.matchMedia("(max-width: 1023px)").matches) {
        requestAnimationFrame(() => editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      }
    };
    if (dirty) setPendingSwitch(() => run);
    else run();
  };

  const setText = (key: TextKey, value: string) =>
    setDraft((d) => (d ? { ...d, texts: { ...d.texts, [`${key}_${lang}`]: value } } : d));

  const validate = (d: Draft) => {
    const e: Record<string, string> = {};
    if (!d.media_id && !isBuiltIn(d.media_path)) e.media = d.media_type === "VIDEO" ? "Add a video." : "Add an image.";
    if (!d.texts.title_en.trim() && !d.texts.title_am.trim()) e.title = "Add a title.";
    if (!isValidLink(d.primary_url)) e.primary_url = "Use a page path like /register or a full https:// link.";
    if (!isValidLink(d.secondary_url)) e.secondary_url = "Use a page path like /event or a full https:// link.";
    return e;
  };

  const onSave = async () => {
    if (!draft || !canSave) return;
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) {
      toast.error(`${Object.keys(e).length} field(s) need attention.`);
      return;
    }
    // The built-in photo is not an upload yet: upload a copy so the slide owns its image.
    let mediaId = draft.media_id;
    if (!mediaId && isBuiltIn(draft.media_path)) {
      try {
        const blob = await (await fetch(draft.media_path as string)).blob();
        const name = (draft.media_path as string).split("/").pop() || "hero.jpg";
        const res = await uploadFiles({ files: [new File([blob], name, { type: blob.type || "image/jpeg" })] }).unwrap();
        mediaId = res.attachments?.[0]?.attachment_id ?? null;
      } catch {
        mediaId = null;
      }
      if (!mediaId) {
        toast.error("Couldn't copy the built-in photo. Upload an image and try again.");
        return;
      }
    }
    const body: HeroSlideBody = {
      media_type: draft.media_type,
      media_attachment_id: mediaId,
      ...draft.texts,
      title_size: draft.title_size,
      primary_url: draft.primary_url,
      secondary_url: draft.secondary_url,
      is_active: draft.is_active,
    };
    try {
      const res = draft.slide_id
        ? await updateSlide({ id: draft.slide_id, body }).unwrap()
        : await createSlide(body).unwrap();
      const saved = toDraft(res.data);
      setDraft(saved);
      setBaseline(saved);
      setEditingDefault(false);
      toast.success(draft.slide_id ? "Slide saved." : "Slide added to the home page hero.");
    } catch (err) {
      const message = (err as { data?: { message?: string } })?.data?.message;
      toast.error(message || "Slide not saved. Check your internet and try again.");
    }
  };

  const onDelete = async () => {
    if (!draft?.slide_id) return;
    try {
      await deleteSlide(draft.slide_id).unwrap();
      toast.success("Slide deleted. The uploaded file is kept.");
      setConfirmDelete(false);
      const next = slides.find((s) => s.slide_id !== draft.slide_id);
      // No slides left: show the default slide the home page falls back to
      const nextDraft = next ? toDraft(next) : defaultSlide;
      setDraft(nextDraft);
      setBaseline(nextDraft);
      setEditingDefault(!next);
    } catch {
      toast.error("Slide not deleted. Check your internet and try again.");
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= slides.length) return;
    const ids = slides.map((s) => s.slide_id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorder(ids).unwrap();
    } catch {
      toast.error("Order not saved. Check your internet and try again.");
    }
  };

  const toggleShown = async (s: HeroSlide, shown: boolean) => {
    try {
      await updateSlide({ id: s.slide_id, body: { is_active: shown } }).unwrap();
      toast.success(shown ? "Slide is now on the home page." : "Slide hidden from the home page.");
      if (draft?.slide_id === s.slide_id) {
        setDraft((d) => (d ? { ...d, is_active: shown } : d));
        setBaseline((b) => (b ? { ...b, is_active: shown } : b));
      }
    } catch {
      toast.error("Not changed. Check your internet and try again.");
    }
  };

  const onInterval = async (seconds: number) => {
    try {
      await saveSettings({ interval_seconds: seconds }).unwrap();
      toast.success(`Slides now change every ${seconds} seconds.`);
    } catch {
      toast.error("Setting not saved. Check your internet and try again.");
    }
  };

  const activeCount = slides.filter((s) => s.is_active).length;

  return (
    <div className="w-full space-y-4">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2">
          <Button asChild variant="ghost" size="icon" className="-ml-2 shrink-0" aria-label="Back to Branding">
            <Link href="/settings/branding">
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Home page hero</h1>
            <p className="mt-1 text-sm text-slate-600">
              The slideshow at the top of the public home page. Each slide is an image or a video with its own text
              and buttons.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 [&>*]:flex-1 sm:[&>*]:flex-none">
          <Button asChild variant="outline">
            <a href="/" target="_blank" rel="noopener noreferrer">
              <ExternalLink /> View home page
            </a>
          </Button>
          {canSave && (
            <Button onClick={() => openDraft(newDraft())}>
              <Plus /> Add slide
            </Button>
          )}
        </div>
      </div>

      {isError ? (
        <div className="rounded-xl border border-border bg-card">
          <ErrorState
            title="Couldn't load the hero slides."
            description="If this is the first time, the database may still need its update (npm run migrate). Otherwise check your internet."
            onRetry={refetch}
            retrying={isFetching}
          />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* ── Slide list ── */}
          <section aria-label="Slides" className="self-start overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
              <span className="font-semibold text-slate-900">Slides</span>
              <span className="text-xs text-slate-500" aria-live="polite">
                {reordering ? "Saving order…" : `${activeCount} of ${slides.length} on the home page`}
              </span>
            </div>

            {isLoading ? (
              <div className="space-y-3 p-4" aria-hidden="true">
                {[0, 1, 2].map((k) => (
                  <div key={k} className="flex items-center gap-3">
                    <Skeleton className="h-11 w-[72px] rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ol className="divide-y divide-border">
                {/* The default slide: what the home page shows while no slide is switched on */}
                {activeCount === 0 && (
                  <li
                    className={`flex items-center gap-3 px-3 py-3 sm:px-4 ${
                      editingDefault ? "bg-sky-50 shadow-[inset_3px_0_0_hsl(var(--primary))]" : ""
                    }`}
                  >
                    <span className="w-5 shrink-0 text-center text-xs font-semibold text-slate-500">
                      {slides.length === 0 ? 1 : "–"}
                    </span>
                    <button
                      type="button"
                      onClick={() => !editingDefault && openDraft(defaultSlide, "default")}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      aria-current={editingDefault ? "true" : undefined}
                    >
                      <span className="relative h-11 w-[72px] shrink-0 overflow-hidden rounded-md bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={mediaUrl(defaultSlide.media_path) ?? ""} alt="" className="h-full w-full object-cover" />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium text-slate-900">
                          {[defaultSlide.texts.title_en, defaultSlide.texts.highlight_en].filter(Boolean).join(" ")}
                        </span>
                        <span className="flex items-center gap-1.5 truncate text-xs text-emerald-700">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
                          Default slide · on the home page now
                        </span>
                      </span>
                    </button>
                  </li>
                )}
                {slides.map((s, index) => {
                  const isSelected = draft?.slide_id === s.slide_id;
                  const thumb = mediaUrl(s.media_file_path);
                  return (
                    <li
                      key={s.slide_id}
                      className={`flex items-center gap-3 px-3 py-3 sm:px-4 ${
                        isSelected ? "bg-sky-50 shadow-[inset_3px_0_0_hsl(var(--primary))]" : ""
                      }`}
                    >
                      <span className="w-5 shrink-0 text-center text-xs font-semibold tabular-nums text-slate-500">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => !isSelected && openDraft(toDraft(s))}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        aria-current={isSelected ? "true" : undefined}
                      >
                        <span className="relative h-11 w-[72px] shrink-0 overflow-hidden rounded-md bg-slate-100">
                          {thumb && s.media_type === "IMAGE" && (
                            <img src={thumb} alt="" className="h-full w-full object-cover" />
                          )}
                          {thumb && s.media_type === "VIDEO" && (
                            <video src={thumb} muted preload="metadata" className="h-full w-full object-cover" />
                          )}
                          {s.media_type === "VIDEO" && (
                            <span className="absolute inset-0 flex items-center justify-center bg-slate-900/35 text-white">
                              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className={`truncate font-medium ${s.is_active ? "text-slate-900" : "text-slate-500"}`}>
                            {slideTitle(s)}
                          </span>
                          <span className="truncate text-xs text-slate-500">
                            {s.media_type === "VIDEO" ? "Video" : "Image"}
                            {s.is_active ? "" : " · Hidden"}
                          </span>
                        </span>
                      </button>
                      {canSave && (
                        <>
                          <Switch
                            checked={s.is_active}
                            onCheckedChange={(v) => toggleShown(s, v)}
                            aria-label={`Show "${slideTitle(s)}" on the home page`}
                          />
                          <div className="flex shrink-0 flex-col">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move "${slideTitle(s)}" up`}
                              disabled={index === 0 || reordering}
                              onClick={() => move(index, -1)}
                            >
                              <ArrowUp />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move "${slideTitle(s)}" down`}
                              disabled={index === slides.length - 1 || reordering}
                              onClick={() => move(index, 1)}
                            >
                              <ArrowDown />
                            </Button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
                {draft && !draft.slide_id && !editingDefault && (
                  <li className="flex items-center gap-3 bg-sky-50 px-3 py-3 shadow-[inset_3px_0_0_hsl(var(--primary))] sm:px-4">
                    <span className="w-5 shrink-0 text-center text-xs font-semibold text-slate-500">
                      {slides.length + 1}
                    </span>
                    <span className="font-medium text-slate-900">New slide (not saved yet)</span>
                  </li>
                )}
              </ol>
            )}

            <div className="flex flex-wrap items-center gap-3 border-t border-border bg-slate-50 px-4 py-3">
              <Label htmlFor="hero-interval">Change slide every</Label>
              <select
                id="hero-interval"
                value={interval}
                disabled={!canSave}
                onChange={(e) => onInterval(Number(e.target.value))}
                className="h-9 rounded-md border border-input bg-card px-2 text-base md:text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {INTERVALS.map((n) => (
                  <option key={n} value={n}>
                    {n} seconds
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-500">Videos play to the end first.</span>
            </div>
          </section>

          {/* ── Editor ── */}
          {draft ? (
            <section
              ref={editorRef}
              aria-label={draft.slide_id ? "Edit slide" : editingDefault ? "Default slide" : "New slide"}
              className="scroll-mt-24 overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                <span className="font-semibold text-slate-900">
                  {draft.slide_id ? "Edit slide" : editingDefault ? "Default slide (on the home page now)" : "New slide"}
                </span>
              </div>

              <fieldset disabled={!canSave || saving} className="space-y-5 p-4">
                <SlidePreview draft={draft} lang={lang} />

                {editingDefault && (
                  <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-[13px] text-sky-900">
                    No slide is switched on, so the home page shows this default slide, built from the Branding
                    settings. Change anything below and save to make it a slide you control.
                  </p>
                )}

                {/* 1. Media */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      1. Image or video <span className="text-red-600" aria-hidden="true">*</span>
                    </span>
                    <div className="inline-flex rounded-md border border-input p-0.5" role="radiogroup" aria-label="Media type">
                      {(["IMAGE", "VIDEO"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="radio"
                          aria-checked={draft.media_type === t}
                          onClick={() =>
                            draft.media_type !== t &&
                            setDraft({ ...draft, media_type: t, media_id: null, media_path: null })
                          }
                          className={`h-8 rounded px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${
                            draft.media_type === t ? "bg-primary font-medium text-primary-foreground" : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {t === "IMAGE" ? "Image" : "Video"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <MediaPicker
                    draft={draft}
                    error={errors.media}
                    onChange={(m) => setDraft({ ...draft, media_id: m.id, media_path: m.path })}
                  />
                </div>

                {/* 2. Text */}
                <div className="space-y-3">
                  <span className="text-sm font-semibold text-slate-900">
                    2. Text
                  </span>
                  <div className="space-y-1.5">
                    <Label htmlFor="hero-badge">Small label above the title</Label>
                    <Input
                      id="hero-badge"
                      value={draft.texts[`badge_${lang}`]}
                      onChange={(e) => setText("badge", e.target.value)}
                      placeholder={lang === "en" ? "e.g. Official Mintex Expo Platform" : draft.texts.badge_en}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="hero-title">
                        Title <span className="text-red-600" aria-hidden="true">*</span>
                      </Label>
                      <Input
                        id="hero-title"
                        value={draft.texts[`title_${lang}`]}
                        onChange={(e) => setText("title", e.target.value)}
                        placeholder={lang === "en" ? "e.g. Unleashing Ethiopia’s" : draft.texts.title_en}
                        aria-invalid={!!errors.title || undefined}
                        aria-describedby={errors.title ? "hero-title-error" : undefined}
                      />
                      {errors.title && (
                        <p id="hero-title-error" role="alert" className="text-[13px] text-red-700">
                          {errors.title}
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="hero-highlight">Words in gold (after the title)</Label>
                      <Input
                        id="hero-highlight"
                        value={draft.texts[`highlight_${lang}`]}
                        onChange={(e) => setText("highlight", e.target.value)}
                        placeholder={lang === "en" ? "e.g. Mining Potential" : draft.texts.highlight_en}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span id="hero-title-size-label" className="text-sm font-medium text-slate-900">
                      Title size
                    </span>
                    <div
                      role="radiogroup"
                      aria-labelledby="hero-title-size-label"
                      className="flex w-full flex-wrap rounded-md border border-input p-0.5 sm:w-fit"
                    >
                      {HERO_TITLE_SIZES.map((sz) => (
                        <button
                          key={sz.value}
                          type="button"
                          role="radio"
                          aria-checked={draft.title_size === sz.value}
                          onClick={() => setDraft({ ...draft, title_size: sz.value })}
                          className={`h-8 flex-1 rounded px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:flex-none ${
                            draft.title_size === sz.value
                              ? "bg-primary font-medium text-primary-foreground"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[13px] text-slate-500">
                      Same size in both languages. Use a smaller size for long titles.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="hero-description">Short description</Label>
                    <Textarea
                      id="hero-description"
                      rows={3}
                      value={draft.texts[`description_${lang}`]}
                      onChange={(e) => setText("description", e.target.value)}
                      placeholder={lang === "en" ? "One or two sentences" : draft.texts.description_en}
                    />
                  </div>
                </div>

                {/* 3. Buttons */}
                <div className="space-y-3">
                  <span className="text-sm font-semibold text-slate-900">3. Buttons</span>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-3 rounded-lg border border-border p-3">
                      <span className="text-sm font-medium text-slate-900">Main button (gold)</span>
                      <div className="space-y-1.5">
                        <Label htmlFor="hero-b1-label">Button text</Label>
                        <Input
                          id="hero-b1-label"
                          value={draft.texts[`primary_label_${lang}`]}
                          onChange={(e) => setText("primary_label", e.target.value)}
                          placeholder={lang === "en" ? "e.g. Register now" : draft.texts.primary_label_en}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="hero-b1-url">Opens</Label>
                        <LinkPicker
                          key={`${draft.slide_id ?? "new"}-b1`}
                          id="hero-b1-url"
                          value={draft.primary_url}
                          onChange={(v) => setDraft({ ...draft, primary_url: v })}
                          error={errors.primary_url}
                        />
                      </div>
                    </div>
                    <div className="space-y-3 rounded-lg border border-border p-3">
                      <span className="text-sm font-medium text-slate-900">Second button (outline)</span>
                      <div className="space-y-1.5">
                        <Label htmlFor="hero-b2-label">Button text</Label>
                        <Input
                          id="hero-b2-label"
                          value={draft.texts[`secondary_label_${lang}`]}
                          onChange={(e) => setText("secondary_label", e.target.value)}
                          placeholder={lang === "en" ? "e.g. Explore the expo" : draft.texts.secondary_label_en}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="hero-b2-url">Opens</Label>
                        <LinkPicker
                          key={`${draft.slide_id ?? "new"}-b2`}
                          id="hero-b2-url"
                          value={draft.secondary_url}
                          onChange={(v) => setDraft({ ...draft, secondary_url: v })}
                          error={errors.secondary_url}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-[13px] text-slate-500">A button shows only when it has both text and a page to open.</p>
                </div>

                {/* 4. Visibility */}
                <label className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                  <span className="flex flex-col">
                    <span className="text-sm font-medium text-slate-900">Show on the home page</span>
                    <span className="text-xs text-slate-500">Turn off to keep the slide here without showing it.</span>
                  </span>
                  <Switch checked={draft.is_active} onCheckedChange={(v) => setDraft({ ...draft, is_active: v })} />
                </label>
              </fieldset>

              {canSave && (
                <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3">
                  <div className="flex items-center gap-3">
                    {draft.slide_id && (
                      <Button
                        variant="ghost"
                        className="text-red-700 hover:bg-red-50 hover:text-red-800"
                        onClick={() => setConfirmDelete(true)}
                        disabled={saving}
                      >
                        <Trash2 /> Delete
                      </Button>
                    )}
                    <span className="text-xs text-slate-500" aria-live="polite">
                      {dirty ? "Unsaved changes" : draft.slide_id ? "All changes saved" : ""}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      disabled={!dirty || saving}
                      onClick={() => {
                        setErrors({});
                        setDraft(baseline);
                      }}
                    >
                      Discard
                    </Button>
                    <Button onClick={onSave} loading={saving} disabled={!dirty && !!draft.slide_id}>
                      {saving ? "Saving…" : draft.slide_id ? "Save slide" : editingDefault ? "Save as slide" : "Add slide"}
                    </Button>
                  </div>
                </div>
              )}
            </section>
          ) : (
            !isLoading &&
            slides.length > 0 && (
              <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-slate-600">
                Choose a slide to edit it.
              </div>
            )
          )}
        </div>
      )}

      {/* Delete confirmation */}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Delete this slide?</DialogTitle>
            <DialogDescription>
              It will no longer show on the home page. The uploaded image or video is kept.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onDelete} loading={deleting}>
              {deleting ? "Deleting…" : "Delete slide"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unsaved changes confirmation */}
      <Dialog open={!!pendingSwitch} onOpenChange={(o) => !o && setPendingSwitch(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              Your changes to this slide are not saved. If you continue, they will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPendingSwitch(null)}>
              Keep editing
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                pendingSwitch?.();
                setPendingSwitch(null);
              }}
            >
              Discard changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
