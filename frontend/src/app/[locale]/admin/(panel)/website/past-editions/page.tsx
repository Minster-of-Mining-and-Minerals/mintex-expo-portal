"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Film, ImagePlus, Images, Pencil, Plus, Star, Trash2, Upload, X } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, RowsSkeleton } from "@/components/common/StateViews";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { confirmDialog } from "@/components/common/confirm-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { usePermissions } from "@/hooks/usePermissions";
import { useUploadAttachmentsMutation } from "@/redux/api/attachementApi";
import { mediaSrc } from "@/app/[locale]/(public)/gallery/editions";
import {
  type PastEdition,
  type PastEditionBody,
  type PastEditionErrors,
  type PastEditionsSettings,
  type PastEditionsSettingsErrors,
  useCreatePastEditionMutation,
  useDeletePastEditionMutation,
  useGetPastEditionsQuery,
  useUpdatePastEditionMutation,
  useUpdatePastEditionsSettingsMutation,
} from "@/redux/api/websiteApi";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 100;
const UPLOAD_BATCH = 10;
const BUILT_IN_VIDEO = ["/mintex/video/highlights.webm", "/mintex/video/highlights.mp4"];
const BUILT_IN_POSTER = "/mintex/video/highlights.jpg"; // the upload endpoint takes up to 10 files per request

function apiErrors<E>(err: unknown): { message?: string; errors?: E } {
  const data = (err as { data?: { message?: string; errors?: E } })?.data;
  return { message: data?.message, errors: data?.errors };
}

/** Uploads files in batches and returns their stored paths, in order. */
function useUploader() {
  const [upload, { isLoading }] = useUploadAttachmentsMutation();
  const run = async (files: File[]) => {
    const paths: string[] = [];
    for (let i = 0; i < files.length; i += UPLOAD_BATCH) {
      const res = await upload({ files: files.slice(i, i + UPLOAD_BATCH) }).unwrap();
      for (const a of res.attachments ?? []) if (a.file_path) paths.push(a.file_path.replace(/\\/g, "/"));
    }
    return paths;
  };
  return { run, isLoading };
}

function checkFiles(files: File[], types: string[], maxMb: number, kind: string) {
  const wrongType = files.find((f) => !types.includes(f.type));
  if (wrongType) return `“${wrongType.name}” isn't a supported ${kind}. Use ${kind === "video" ? "MP4 or WebM" : "JPG, PNG or WebP"}.`;
  const tooBig = files.find((f) => f.size > maxMb * 1024 * 1024);
  if (tooBig) return `“${tooBig.name}” is ${(tooBig.size / 1024 / 1024).toFixed(1)} MB. The limit is ${maxMb} MB.`;
  return null;
}

export default function PastEditionsPage() {
  const { can } = usePermissions();
  const canCreate = can("PAST_EDITIONS:CREATE");
  const canUpdate = can("PAST_EDITIONS:UPDATE");
  const canDelete = can("PAST_EDITIONS:DELETE");

  const { data, isLoading, isError, refetch } = useGetPastEditionsQuery();
  const [updateItem] = useUpdatePastEditionMutation();
  const [deleteItem] = useDeletePastEditionMutation();
  const [editing, setEditing] = useState<PastEdition | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const editions = data?.data.editions ?? [];
  const published = editions.filter((e) => e.is_published).length;

  const toggle = async (e: PastEdition, value: boolean) => {
    setBusyId(e.edition_id);
    try {
      await updateItem({ id: e.edition_id, is_published: value }).unwrap();
      toast.success(value ? `${e.year} is now shown on the website` : `${e.year} is now hidden from the website`);
    } catch {
      toast.error("Couldn't update the edition. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (e: PastEdition) => {
    const ok = await confirmDialog({
      title: `Delete the ${e.year} edition?`,
      description: `“${e.title}” and its list of ${e.images.length} photos will be removed from the Gallery and the home page for good. To take it down for now, switch it off instead.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteItem(e.edition_id).unwrap();
      toast.success("Edition deleted");
    } catch {
      toast.error("Couldn't delete the edition. Try again.");
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      <PageHeader
        title="Past editions"
        description="Earlier MINTEX editions with their photos, shown on the Gallery page and in the home page “Previous editions” section."
        actions={
          canCreate ? (
            <Button onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" />
              Add edition
            </Button>
          ) : undefined
        }
      />

      {isLoading ? (
        <section className="rounded-xl border border-border bg-white p-4 sm:p-6">
          <RowsSkeleton rows={4} />
        </section>
      ) : isError || !data ? (
        <section className="rounded-xl border border-border bg-white p-4 sm:p-6">
          <ErrorState title="Couldn't load past editions" onRetry={refetch} />
        </section>
      ) : (
        <>
          <SettingsCard key={JSON.stringify(data.data.settings)} settings={data.data.settings} canUpdate={canUpdate} />

          <section aria-labelledby="editions-heading" className="space-y-4 rounded-xl border border-border bg-white p-4 sm:p-6">
            <div>
              <h2 id="editions-heading" className="text-lg font-semibold text-slate-900">
                Editions
              </h2>
              {editions.length > 0 && (
                <p className="text-sm text-slate-600">
                  {published} of {editions.length} shown on the website. The first photo of each edition is its cover.
                </p>
              )}
            </div>
            {editions.length === 0 ? (
              <EmptyState
                icon={Images}
                title="No editions yet"
                description="Add an edition to show its photos on the Gallery page and the home page."
                action={
                  canCreate ? (
                    <Button onClick={() => setEditing("new")}>
                      <Plus aria-hidden="true" />
                      Add edition
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Edition</TableHead>
                      <TableHead className="hidden md:table-cell">Photos</TableHead>
                      <TableHead>Status</TableHead>
                      {canUpdate && <TableHead className="w-20">Show</TableHead>}
                      <TableHead className="w-28 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {editions.map((e) => {
                      const cover = mediaSrc(e.images[0]);
                      return (
                        <TableRow key={e.edition_id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-slate-100">
                                {cover ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={cover} alt="" className="size-full object-cover" />
                                ) : (
                                  <Images className="size-5 text-slate-400" aria-hidden="true" />
                                )}
                              </span>
                              <span className="flex flex-col">
                                <span className="font-semibold text-slate-900">{e.year}</span>
                                <span className="text-sm text-slate-600">{e.title}</span>
                                <span className="text-xs text-slate-500 md:hidden">{e.images.length} photos</span>
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden text-sm text-slate-600 md:table-cell">{e.images.length}</TableCell>
                          <TableCell>
                            <Badge variant={e.is_published ? "success" : "neutral"}>{e.is_published ? "Shown" : "Hidden"}</Badge>
                          </TableCell>
                          {canUpdate && (
                            <TableCell>
                              <Switch
                                checked={Boolean(e.is_published)}
                                disabled={busyId === e.edition_id}
                                onCheckedChange={(v) => toggle(e, v)}
                                aria-label={`Show the ${e.year} edition on the website`}
                              />
                            </TableCell>
                          )}
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {canUpdate && (
                                <Button variant="ghost" size="icon" onClick={() => setEditing(e)} aria-label={`Edit the ${e.year} edition`}>
                                  <Pencil aria-hidden="true" />
                                </Button>
                              )}
                              {canDelete && (
                                <Button variant="ghost" size="icon" onClick={() => remove(e)} aria-label={`Delete the ${e.year} edition`}>
                                  <Trash2 aria-hidden="true" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>
        </>
      )}

      {editing && (
        <EditionDialog
          item={editing === "new" ? null : editing}
          takenYears={editions.filter((e) => editing === "new" || e.edition_id !== editing.edition_id).map((e) => e.year)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

// ─── Home page section settings ──────────────────────────────────────────────
function SettingsCard({ settings, canUpdate }: { settings: PastEditionsSettings; canUpdate: boolean }) {
  const [save, { isLoading: saving }] = useUpdatePastEditionsSettingsMutation();
  const [form, setForm] = useState({
    video_url: settings.video_url ?? "",
    poster_url: settings.poster_url ?? "",
    watch_label: settings.watch_label ?? "",
    watch_url: settings.watch_url ?? "",
    figure_value: settings.figure_value ?? "",
    figure_label: settings.figure_label ?? "",
    intro_text: settings.intro_text ?? "",
  });
  const [errors, setErrors] = useState<PastEditionsSettingsErrors>({});
  const [formError, setFormError] = useState("");

  const set = <K extends keyof typeof form>(k: K, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const next: PastEditionsSettingsErrors = {};
    if (form.watch_url.trim() && !/^https?:\/\//i.test(form.watch_url.trim())) next.watch_url = "Enter a full address starting with https://";
    if (form.watch_url.trim() && !form.watch_label.trim()) next.watch_label = "Add the button text";
    if (form.figure_value.trim() && !form.figure_label.trim()) next.figure_label = "Add a caption for the figure";
    if (Object.keys(next).length) {
      setErrors(next);
      document.getElementById(`pes-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    try {
      await save(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]))).unwrap();
      toast.success("Home page section saved");
    } catch (err) {
      const { message, errors: fieldErrors } = apiErrors<PastEditionsSettingsErrors>(err);
      if (fieldErrors) setErrors(fieldErrors);
      setFormError(message || "Couldn't save the section. Try again.");
    }
  };

  const err = (k: keyof PastEditionsSettingsErrors) =>
    errors[k] ? (
      <p id={`pes-${k}-error`} className="text-sm text-red-700">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: keyof PastEditionsSettingsErrors) => ({
    "aria-invalid": Boolean(errors[k]) || undefined,
    "aria-describedby": errors[k] ? `pes-${k}-error` : undefined,
  });

  return (
    <section aria-labelledby="section-heading" className="rounded-xl border border-border bg-white p-4 sm:p-6">
      <h2 id="section-heading" className="text-lg font-semibold text-slate-900">
        Home page section
      </h2>
      <p className="text-sm text-slate-600">The video, button and figure in the “Previous editions” section of the home page.</p>
      <p className="mt-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
        Filled in automatically: the heading and the number of editions come from the shown editions below, and the next
        edition (year and “5th”) comes from the current event’s start date in Event Planning. It is hidden once that year has
        its own edition here.
      </p>

      <form onSubmit={submit} noValidate className="mt-5 space-y-6">
        <fieldset disabled={!canUpdate} className="grid gap-6 lg:grid-cols-2">
          <MediaField
            kind="video"
            label="Highlights video"
            value={form.video_url}
            onChange={(v) => set("video_url", v)}
            emptyText="Using the built-in 2022 highlights video. Upload a file to replace it."
            builtIn={BUILT_IN_VIDEO}
            hint={`MP4 or WebM, up to ${MAX_VIDEO_MB} MB. Short (15–30 s), silent and landscape works best: it plays muted on a loop.`}
            error={errors.video_url}
          />
          <MediaField
            kind="image"
            label="Video cover image (optional)"
            value={form.poster_url}
            onChange={(v) => set("poster_url", v)}
            emptyText={form.video_url ? "No cover image: the video's first frame is shown while it loads." : "Using the built-in cover."}
            builtIn={form.video_url ? undefined : [BUILT_IN_POSTER]}
            hint={`Shown while the video loads and for visitors who turn off animations. JPG, PNG or WebP, up to ${MAX_IMAGE_MB} MB.`}
            error={errors.poster_url}
          />
        </fieldset>

        <fieldset disabled={!canUpdate} className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-semibold text-slate-900">Button on the video</legend>
          <div className="space-y-1.5">
            <Label htmlFor="pes-watch_label">Button text</Label>
            <Input id="pes-watch_label" value={form.watch_label} maxLength={80} placeholder="Watch the 2022 opening ceremony" onChange={(e) => set("watch_label", e.target.value)} {...aria("watch_label")} />
            {err("watch_label")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pes-watch_url">Link</Label>
            <Input id="pes-watch_url" value={form.watch_url} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set("watch_url", e.target.value)} {...aria("watch_url")} />
            {err("watch_url") ?? <p className="text-xs text-slate-500">Opens in a new tab. Leave empty to hide the button.</p>}
          </div>
        </fieldset>

        <fieldset disabled={!canUpdate} className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <legend className="mb-2 text-sm font-semibold text-slate-900">Headline figure</legend>
          <div className="space-y-1.5">
            <Label htmlFor="pes-figure_value">Figure</Label>
            <Input id="pes-figure_value" value={form.figure_value} maxLength={12} placeholder="270+" onChange={(e) => set("figure_value", e.target.value)} {...aria("figure_value")} />
            {err("figure_value")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pes-figure_label">Caption</Label>
            <Input id="pes-figure_label" value={form.figure_label} maxLength={60} placeholder="companies at the first edition" onChange={(e) => set("figure_label", e.target.value)} {...aria("figure_label")} />
            {err("figure_label") ?? (
              <p className="text-xs text-slate-500">Shown between the number of editions and the next edition. Leave both empty to hide it.</p>
            )}
          </div>
        </fieldset>

        <fieldset disabled={!canUpdate} className="space-y-1.5">
          <Label htmlFor="pes-intro_text">Text under the heading (optional)</Label>
          <Textarea id="pes-intro_text" rows={3} maxLength={400} value={form.intro_text} placeholder="Leave empty to use the standard text." onChange={(e) => set("intro_text", e.target.value)} {...aria("intro_text")} />
          <div className="flex justify-between gap-3">
            {err("intro_text") ?? <span className="text-xs text-slate-500">The heading itself (“4 editions of MINTEX, and growing”) updates automatically.</span>}
            <span className="shrink-0 text-xs tabular-nums text-slate-500">{form.intro_text.length}/400</span>
          </div>
        </fieldset>

        {formError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </p>
        )}
        {canUpdate && (
          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              {saving ? "Saving…" : "Save section"}
            </Button>
          </div>
        )}
      </form>
    </section>
  );
}

/** One uploaded file (video or image) with preview, replace and remove. */
function MediaField({
  kind,
  label,
  value,
  onChange,
  emptyText,
  hint,
  error,
  builtIn,
}: {
  kind: "video" | "image";
  label: string;
  value: string;
  onChange: (path: string) => void;
  emptyText: string;
  hint: string;
  error?: string;
  /** Built-in file(s) shown in the preview while nothing is uploaded. */
  builtIn?: string[];
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const { run, isLoading } = useUploader();
  const [localError, setLocalError] = useState<string | null>(null);
  const src = mediaSrc(value);
  const types = kind === "video" ? VIDEO_TYPES : IMAGE_TYPES;

  const pick = async (file?: File) => {
    if (!file) return;
    setLocalError(null);
    const problem = checkFiles([file], types, kind === "video" ? MAX_VIDEO_MB : MAX_IMAGE_MB, kind);
    if (problem) return setLocalError(problem);
    try {
      const [path] = await run([file]);
      if (!path) throw new Error("no file");
      onChange(path);
    } catch {
      setLocalError("Upload failed. Check your connection and try again.");
    }
  };

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-slate-50 p-3 sm:flex-row sm:items-center">
        <span className="relative flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-md border bg-slate-900/90 sm:w-64">
          {!src && builtIn?.length ? (
            <>
              {kind === "video" ? (
                <video muted loop autoPlay playsInline controls preload="metadata" poster={BUILT_IN_POSTER} className="size-full object-cover" aria-label="Built-in highlights video">
                  {builtIn.map((b) => (
                    <source key={b} src={b} type={b.endsWith(".webm") ? "video/webm" : "video/mp4"} />
                  ))}
                </video>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={builtIn[0]} alt="Built-in video cover" className="size-full object-cover" />
              )}
              <span className="pointer-events-none absolute left-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[11px] font-semibold text-white">Built-in</span>
            </>
          ) : src ? (
            kind === "video" ? (
              <video src={src} muted playsInline preload="metadata" controls className="size-full object-cover" aria-label="Uploaded highlights video" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="Uploaded video cover" className="size-full object-cover" />
            )
          ) : kind === "video" ? (
            <Film className="size-7 text-white/60" aria-hidden="true" />
          ) : (
            <ImagePlus className="size-7 text-white/60" aria-hidden="true" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-sm text-slate-700">{src ? (kind === "video" ? "Your uploaded video is shown." : "Your cover image is shown.") : emptyText}</p>
          <p id={`${inputId}-hint`} className="text-xs text-slate-500">
            {hint}
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              id={inputId}
              type="file"
              accept={types.join(",")}
              className="sr-only"
              aria-describedby={`${inputId}-hint`}
              onChange={(e) => {
                void pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} loading={isLoading}>
              {!isLoading && <Upload aria-hidden="true" />}
              {isLoading ? "Uploading…" : src ? "Replace" : "Upload"}
            </Button>
            {src && (
              <Button type="button" variant="ghost" size="sm" className="text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => onChange("")}>
                <X aria-hidden="true" />
                {kind === "video" ? "Use built-in video" : "Remove"}
              </Button>
            )}
          </div>
        </div>
      </div>
      {(localError || error) && (
        <p role="alert" className="text-sm text-red-700">
          {localError || error}
        </p>
      )}
    </div>
  );
}

// ─── Add / edit an edition ───────────────────────────────────────────────────
function EditionDialog({ item, takenYears, onClose }: { item: PastEdition | null; takenYears: number[]; onClose: () => void }) {
  const [create, { isLoading: creating }] = useCreatePastEditionMutation();
  const [update, { isLoading: updating }] = useUpdatePastEditionMutation();
  const { run, isLoading: uploading } = useUploader();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    year: item ? String(item.year) : "",
    title: item?.title ?? "",
    description: item?.description ?? "",
    is_published: item?.is_published ?? true,
  });
  const [images, setImages] = useState<string[]>(item?.images ?? []);
  const [errors, setErrors] = useState<PastEditionErrors>({});
  const [formError, setFormError] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  // Suggest a title from the year for new editions until the admin types their own.
  const [titleTouched, setTitleTouched] = useState(Boolean(item));

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k as keyof PastEditionErrors]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const addPhotos = async (files: File[]) => {
    if (!files.length) return;
    setPhotoError(null);
    const problem = checkFiles(files, IMAGE_TYPES, MAX_IMAGE_MB, "image");
    if (problem) return setPhotoError(problem);
    try {
      const paths = await run(files);
      setImages((list) => [...list, ...paths]);
      setStatus(`${paths.length} ${paths.length === 1 ? "photo" : "photos"} added`);
    } catch {
      setPhotoError("Upload failed. Check your connection and try again.");
    }
  };

  const move = (i: number, delta: -1 | 1) =>
    setImages((list) => {
      const next = [...list];
      const t = i + delta;
      if (t < 0 || t >= next.length) return list;
      [next[i], next[t]] = [next[t], next[i]];
      return next;
    });
  const makeCover = (i: number) => {
    setImages((list) => [list[i], ...list.filter((_, j) => j !== i)]);
    setStatus("Cover photo changed");
  };
  const removePhoto = (i: number) => {
    setImages((list) => list.filter((_, j) => j !== i));
    setStatus("Photo removed");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const next: PastEditionErrors = {};
    const year = Number(form.year);
    if (!/^\d{4}$/.test(form.year) || year < 2000 || year > 2100) next.year = "Enter a year between 2000 and 2100";
    else if (takenYears.includes(year)) next.year = `${year} already has an edition`;
    if (!form.title.trim()) next.title = "Enter a title, for example “Mintex Ethiopia 2025”";
    if (Object.keys(next).length) {
      setErrors(next);
      document.getElementById(`ped-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const body: PastEditionBody = {
      year,
      title: form.title.trim(),
      description: form.description.trim() || null,
      images,
      is_published: form.is_published,
    };
    try {
      if (item) await update({ id: item.edition_id, ...body }).unwrap();
      else await create(body).unwrap();
      toast.success(item ? "Edition updated" : "Edition added");
      onClose();
    } catch (err) {
      const { message, errors: fieldErrors } = apiErrors<PastEditionErrors>(err);
      if (fieldErrors) setErrors(fieldErrors);
      setFormError(message || "Couldn't save the edition. Try again.");
    }
  };

  const err = (k: keyof PastEditionErrors) =>
    errors[k] ? (
      <p id={`ped-${k}-error`} className="text-sm text-red-700">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: keyof PastEditionErrors) => ({
    "aria-invalid": Boolean(errors[k]) || undefined,
    "aria-describedby": errors[k] ? `ped-${k}-error` : undefined,
  });

  return (
    <AdminDialog
      onClose={onClose}
      size="xl"
      title={item ? `Edit the ${item.year} edition` : "Add edition"}
      description="Shown on the Gallery page and in the home page “Previous editions” section."
    >
      <form id="edition-form" onSubmit={submit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label htmlFor="ped-year">
              Year <span className="text-red-600" aria-hidden="true">*</span>
            </Label>
            <Input id="ped-year" inputMode="numeric" maxLength={4} value={form.year} placeholder="2026" onChange={(e) => {
                const year = e.target.value.replace(/\D/g, "");
                set("year", year);
                if (!titleTouched && year.length === 4) set("title", `Mintex Ethiopia ${year}`);
              }} {...aria("year")} />
            {err("year")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ped-title">
              Title <span className="text-red-600" aria-hidden="true">*</span>
            </Label>
            <Input
              id="ped-title"
              value={form.title}
              maxLength={150}
              placeholder="Mintex Ethiopia 2026"
              onChange={(e) => {
                setTitleTouched(true);
                set("title", e.target.value);
              }}
              {...aria("title")}
            />
            {err("title")}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ped-description">Description</Label>
          <Textarea id="ped-description" rows={5} maxLength={5000} value={form.description} placeholder="What happened at this edition: highlights, visitors, announcements…" onChange={(e) => set("description", e.target.value)} {...aria("description")} />
          <div className="flex justify-between gap-3">
            {err("description") ?? <span className="text-xs text-slate-500">The first sentence is used as the short summary.</span>}
            <span className="shrink-0 text-xs tabular-nums text-slate-500">{form.description.length}/5000</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="text-sm font-medium">Photos ({images.length})</span>
              <p id="ped-photos-hint" className="text-xs text-slate-500">
                The first photo is the cover. JPG, PNG or WebP, up to {MAX_IMAGE_MB} MB each. You can select several at once.
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={IMAGE_TYPES.join(",")}
              className="sr-only"
              aria-label="Add photos"
              aria-describedby="ped-photos-hint"
              onChange={(e) => {
                void addPhotos(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} loading={uploading}>
              {!uploading && <ImagePlus aria-hidden="true" />}
              {uploading ? "Uploading…" : "Add photos"}
            </Button>
          </div>
          {photoError && (
            <p role="alert" className="text-sm text-red-700">
              {photoError}
            </p>
          )}
          {err("images")}
          <p className="sr-only" role="status">
            {status}
          </p>
          {images.length === 0 ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 p-8 text-sm text-slate-600 hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <Images className="size-7 text-slate-400" aria-hidden="true" />
              No photos yet. Click to add some.
            </button>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((p, i) => (
                <li key={p + i} className="overflow-hidden rounded-lg border bg-white">
                  <div className="relative aspect-[4/3] bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaSrc(p)} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-golden-bright px-2 py-0.5 text-[11px] font-bold text-[#052B40]">
                        <Star className="size-3 fill-current" aria-hidden="true" />
                        Cover
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-1">
                    <div className="flex">
                      <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move photo ${i + 1} earlier`}>
                        <ArrowLeft aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon" disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label={`Move photo ${i + 1} later`}>
                        <ArrowRight aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="flex">
                      {i > 0 && (
                        <Button type="button" variant="ghost" size="icon" onClick={() => makeCover(i)} aria-label={`Make photo ${i + 1} the cover`}>
                          <Star aria-hidden="true" />
                        </Button>
                      )}
                      <Button type="button" variant="ghost" size="icon" className="text-red-700 hover:bg-red-50 hover:text-red-800" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
          <span className="flex flex-col">
            <span className="text-sm font-medium">Show on the website</span>
            <span className="text-xs text-slate-500">Switch off to prepare an edition before it appears.</span>
          </span>
          <Switch checked={form.is_published} onCheckedChange={(v) => set("is_published", v)} />
        </label>

        {formError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {formError}
          </p>
        )}
      </form>
      <DialogActions>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="edition-form" loading={creating || updating} disabled={uploading}>
          {item ? "Save changes" : "Add edition"}
        </Button>
      </DialogActions>
    </AdminDialog>
  );
}
