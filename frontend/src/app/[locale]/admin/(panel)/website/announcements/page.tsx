"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Link2, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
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
import { formatUtcForDisplay } from "@/utils/datetime";
import {
  type FieldErrors,
  type NewsAnnouncement,
  type NewsAnnouncementBody,
  useCreateNewsAnnouncementMutation,
  useDeleteNewsAnnouncementMutation,
  useGetNewsAnnouncementsQuery,
  useReorderNewsAnnouncementsMutation,
  useUpdateNewsAnnouncementMutation,
} from "@/redux/api/websiteApi";

const MAX_TEXT = 200;
const MAX_TAG = 24;
const short: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

/** Pages admins link to most often from the news bar. */
const QUICK_LINKS = [
  { url: "/register", label: "Register" },
  { url: "/event", label: "Programme" },
  { url: "/floor-plan", label: "Booths" },
  { url: "/sponsor", label: "Sponsorship" },
  { url: "/speakers", label: "Speakers" },
  { url: "/gallery", label: "Gallery" },
];

type Status = "SHOWING" | "SCHEDULED" | "ENDED" | "HIDDEN";
const STATUS: Record<Status, { label: string; variant: "success" | "info" | "neutral" }> = {
  SHOWING: { label: "Showing", variant: "success" },
  SCHEDULED: { label: "Scheduled", variant: "info" },
  ENDED: { label: "Ended", variant: "neutral" },
  HIDDEN: { label: "Hidden", variant: "neutral" },
};

function statusOf(a: NewsAnnouncement, now: number): Status {
  if (!a.is_active) return "HIDDEN";
  if (a.ends_at && Date.parse(a.ends_at) <= now) return "ENDED";
  if (a.starts_at && Date.parse(a.starts_at) > now) return "SCHEDULED";
  return "SHOWING";
}

function windowText(a: NewsAnnouncement) {
  if (a.starts_at && a.ends_at)
    return `${formatUtcForDisplay(a.starts_at, short)} – ${formatUtcForDisplay(a.ends_at, short)}`;
  if (a.starts_at) return `From ${formatUtcForDisplay(a.starts_at, short)}`;
  if (a.ends_at) return `Until ${formatUtcForDisplay(a.ends_at, short)}`;
  return "Always";
}

/** ISO → value for <input type="datetime-local"> in the admin's own time zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

function apiErrors(err: unknown): { message?: string; errors?: FieldErrors } {
  const data = (err as { data?: { message?: string; errors?: FieldErrors } })?.data;
  return { message: data?.message, errors: data?.errors };
}

export default function NewsAnnouncementsPage() {
  const { can } = usePermissions();
  const canCreate = can("NEWS_ANNOUNCEMENTS:CREATE");
  const canUpdate = can("NEWS_ANNOUNCEMENTS:UPDATE");
  const canDelete = can("NEWS_ANNOUNCEMENTS:DELETE");

  const { data, isLoading, isError, refetch } = useGetNewsAnnouncementsQuery();
  const [updateItem] = useUpdateNewsAnnouncementMutation();
  const [reorder, { isLoading: reordering }] = useReorderNewsAnnouncementsMutation();
  const [deleteItem] = useDeleteNewsAnnouncementMutation();

  const [editing, setEditing] = useState<NewsAnnouncement | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Re-check "Scheduled / Ended" once a minute while the page is open
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const rows = data?.data ?? [];
  const showing = rows.filter((a) => statusOf(a, now) === "SHOWING").length;

  const move = async (index: number, delta: -1 | 1) => {
    const ids = rows.map((r) => r.announcement_id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorder({ ids }).unwrap();
    } catch {
      toast.error("Couldn't save the new order. Try again.");
    }
  };

  const toggle = async (a: NewsAnnouncement, value: boolean) => {
    setBusyId(a.announcement_id);
    try {
      await updateItem({ id: a.announcement_id, is_active: value }).unwrap();
      toast.success(value ? "Shown in the news bar" : "Hidden from the news bar");
    } catch {
      toast.error("Couldn't update the announcement. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (a: NewsAnnouncement) => {
    const ok = await confirmDialog({
      title: "Delete this announcement?",
      description: `“${a.text_en}” will be removed from the news bar for good. To take it down for now, switch it off instead.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteItem(a.announcement_id).unwrap();
      toast.success("Announcement deleted");
    } catch {
      toast.error("Couldn't delete the announcement. Try again.");
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      <PageHeader
        title="News bar announcements"
        description="Short messages for the “Latest” bar at the bottom of the home page hero. They show first, before the automatic items (registration status, programme days, venue)."
        actions={
          canCreate ? (
            <Button onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" />
              Add announcement
            </Button>
          ) : undefined
        }
      />

      <section className="space-y-4 rounded-xl border border-border bg-white p-4 sm:p-6">
        {!isLoading && !isError && rows.length > 0 && (
          <p className="text-sm text-slate-600">
            {showing === 0
              ? "None are showing right now; the news bar uses only the automatic items."
              : `${showing} showing on the home page now, in this order.`}
          </p>
        )}

        {isLoading ? (
          <RowsSkeleton rows={4} />
        ) : isError ? (
          <ErrorState title="Couldn't load announcements" onRetry={refetch} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No announcements yet"
            description="Add one to put news, deadlines or reminders in the home page news bar."
            action={
              canCreate ? (
                <Button onClick={() => setEditing("new")}>
                  <Plus aria-hidden="true" />
                  Add announcement
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {canUpdate && <TableHead className="w-24">Order</TableHead>}
                  <TableHead>Announcement</TableHead>
                  <TableHead className="hidden lg:table-cell">When</TableHead>
                  <TableHead>Status</TableHead>
                  {canUpdate && <TableHead className="w-20">Show</TableHead>}
                  <TableHead className="w-28 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((a, i) => {
                  const st = STATUS[statusOf(a, now)];
                  return (
                    <TableRow key={a.announcement_id}>
                      {canUpdate && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => move(i, -1)}
                              disabled={i === 0 || reordering}
                              aria-label={`Move “${a.text_en}” up`}
                            >
                              <ArrowUp aria-hidden="true" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => move(i, 1)}
                              disabled={i === rows.length - 1 || reordering}
                              aria-label={`Move “${a.text_en}” down`}
                            >
                              <ArrowDown aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                      <TableCell className="max-w-[28rem] whitespace-normal">
                        <div className="flex flex-col gap-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <Badge variant="warning">{a.tag_en || "News"}</Badge>
                            <span className="font-medium text-slate-900">{a.text_en}</span>
                          </span>
                          {a.link_url && (
                            <span className="flex items-center gap-1 text-xs text-slate-500">
                              <Link2 className="size-3.5" aria-hidden="true" />
                              {a.link_url}
                            </span>
                          )}
                          <span className="text-xs text-slate-500 lg:hidden">{windowText(a)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden text-sm text-slate-600 lg:table-cell">{windowText(a)}</TableCell>
                      <TableCell>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </TableCell>
                      {canUpdate && (
                        <TableCell>
                          <Switch
                            checked={a.is_active}
                            disabled={busyId === a.announcement_id}
                            onCheckedChange={(v) => toggle(a, v)}
                            aria-label={`Show “${a.text_en}” in the news bar`}
                          />
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {canUpdate && (
                            <Button variant="ghost" size="icon" onClick={() => setEditing(a)} aria-label={`Edit “${a.text_en}”`}>
                              <Pencil aria-hidden="true" />
                            </Button>
                          )}
                          {canDelete && (
                            <Button variant="ghost" size="icon" onClick={() => remove(a)} aria-label={`Delete “${a.text_en}”`}>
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

      {editing && (
        <AnnouncementDialog item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

// ─── Add / edit dialog ───────────────────────────────────────────────────────
function AnnouncementDialog({ item, onClose }: { item: NewsAnnouncement | null; onClose: () => void }) {
  const [create, { isLoading: creating }] = useCreateNewsAnnouncementMutation();
  const [update, { isLoading: updating }] = useUpdateNewsAnnouncementMutation();
  const [form, setForm] = useState({
    tag_en: item?.tag_en ?? "",
    text_en: item?.text_en ?? "",
    tag_am: item?.tag_am ?? "",
    text_am: item?.text_am ?? "",
    link_url: item?.link_url ?? "",
    starts_at: toLocalInput(item?.starts_at ?? null),
    ends_at: toLocalInput(item?.ends_at ?? null),
    is_active: item?.is_active ?? true,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k as keyof FieldErrors]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const next: FieldErrors = {};
    if (!form.text_en.trim()) next.text_en = "Enter the announcement text";
    if (form.link_url.trim() && !/^(\/(?!\/)|https?:\/\/)/i.test(form.link_url.trim()))
      next.link_url = "Use a page on this site (starting with /) or a full https:// address";
    if (form.starts_at && form.ends_at && new Date(form.ends_at) <= new Date(form.starts_at))
      next.ends_at = "Show until must be after show from";
    if (Object.keys(next).length) {
      setErrors(next);
      document.getElementById(`ann-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const body: NewsAnnouncementBody = {
      tag_en: form.tag_en.trim() || null,
      text_en: form.text_en.trim(),
      tag_am: form.tag_am.trim() || null,
      text_am: form.text_am.trim() || null,
      link_url: form.link_url.trim() || null,
      starts_at: fromLocalInput(form.starts_at),
      ends_at: fromLocalInput(form.ends_at),
      is_active: form.is_active,
    };
    try {
      if (item) await update({ id: item.announcement_id, ...body }).unwrap();
      else await create(body).unwrap();
      toast.success(item ? "Announcement updated" : "Announcement added");
      onClose();
    } catch (err) {
      const { message, errors: fieldErrors } = apiErrors(err);
      if (fieldErrors) setErrors(fieldErrors);
      setFormError(message || "Couldn't save the announcement. Try again.");
    }
  };

  const err = (k: keyof FieldErrors) =>
    errors[k] ? (
      <p id={`ann-${k}-error`} className="text-sm text-red-700">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: keyof FieldErrors) => ({
    "aria-invalid": Boolean(errors[k]) || undefined,
    "aria-describedby": errors[k] ? `ann-${k}-error` : undefined,
  });

  return (
    <AdminDialog
      onClose={onClose}
      size="lg"
      title={item ? "Edit announcement" : "Add announcement"}
      description="Shown in the “Latest” news bar on the home page."
    >
      <form id="announcement-form" onSubmit={submit} noValidate className="space-y-5">
        {/* Preview: the same look as the public news bar */}
        <div aria-hidden="true" className="flex items-center gap-2.5 overflow-hidden rounded-lg bg-[#031E2D] px-4 py-3 text-[15px] text-white">
          <span className="shrink-0 rounded bg-golden-bright/15 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-golden-bright">
            {form.tag_en.trim() || "News"}
          </span>
          <span className="truncate">{form.text_en.trim() || "Your announcement text"}</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label htmlFor="ann-tag_en">Tag</Label>
            <Input
              id="ann-tag_en"
              value={form.tag_en}
              maxLength={MAX_TAG}
              placeholder="News"
              onChange={(e) => set("tag_en", e.target.value)}
              {...aria("tag_en")}
            />
            {err("tag_en")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ann-text_en">
              Text <span className="text-red-600" aria-hidden="true">*</span>
            </Label>
            <Textarea
              id="ann-text_en"
              value={form.text_en}
              maxLength={MAX_TEXT}
              rows={2}
              placeholder="e.g. Early-bird booth prices end on 30 November"
              onChange={(e) => set("text_en", e.target.value)}
              {...aria("text_en")}
            />
            <div className="flex justify-between gap-3">
              {err("text_en") ?? <span className="text-xs text-slate-500">One short sentence reads best in a moving bar.</span>}
              <span className="shrink-0 text-xs tabular-nums text-slate-500">
                {form.text_en.length}/{MAX_TEXT}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ann-link_url">Link (optional)</Label>
          <Input
            id="ann-link_url"
            value={form.link_url}
            placeholder="/register or https://…"
            onChange={(e) => set("link_url", e.target.value)}
            {...aria("link_url")}
          />
          {err("link_url")}
          <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Common pages">
            {QUICK_LINKS.map((q) => (
              <button
                key={q.url}
                type="button"
                onClick={() => set("link_url", q.url)}
                aria-pressed={form.link_url === q.url}
                className="min-h-8 rounded-full border border-border px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-primary aria-pressed:bg-primary/5 aria-pressed:text-primary"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ann-starts_at">Show from (optional)</Label>
            <Input
              id="ann-starts_at"
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => set("starts_at", e.target.value)}
              {...aria("starts_at")}
            />
            {err("starts_at") ?? <p className="text-xs text-slate-500">Empty: show straight away.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ann-ends_at">Show until (optional)</Label>
            <Input
              id="ann-ends_at"
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => set("ends_at", e.target.value)}
              {...aria("ends_at")}
            />
            {err("ends_at") ?? <p className="text-xs text-slate-500">Empty: keep showing until you switch it off.</p>}
          </div>
        </div>

        <details className="rounded-lg border border-border px-4 py-3" open={Boolean(item?.text_am || item?.tag_am)}>
          <summary className="cursor-pointer text-sm font-medium text-slate-900">Amharic version (optional)</summary>
          <p className="mt-1 text-xs text-slate-500">Visitors using the Amharic site see this. If empty, they see the English text.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <div className="space-y-1.5">
              <Label htmlFor="ann-tag_am">Tag</Label>
              <Input id="ann-tag_am" lang="am" value={form.tag_am} maxLength={MAX_TAG} onChange={(e) => set("tag_am", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ann-text_am">Text</Label>
              <Textarea
                id="ann-text_am"
                lang="am"
                rows={2}
                value={form.text_am}
                maxLength={MAX_TEXT}
                onChange={(e) => set("text_am", e.target.value)}
                {...aria("text_am")}
              />
              {err("text_am")}
            </div>
          </div>
        </details>

        <label className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
          <span className="flex flex-col">
            <span className="text-sm font-medium text-slate-900">Show in the news bar</span>
            <span className="text-xs text-slate-500">Turn off to keep it here without showing it.</span>
          </span>
          <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
        </label>

        {formError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {formError}
          </p>
        )}
      </form>
      <DialogActions>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form="announcement-form" loading={creating || updating}>
          {item ? "Save changes" : "Add announcement"}
        </Button>
      </DialogActions>
    </AdminDialog>
  );
}
