"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, CircleHelp, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { EmptyState, ErrorState, RowsSkeleton } from "@/components/common/StateViews";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { confirmDialog } from "@/components/common/confirm-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { usePermissions } from "@/hooks/usePermissions";
import { AUDIENCE_LABELS, FaqAnswer, useFaqVars } from "@/features/public-portal/faq/faqContent";
import {
  FAQ_AUDIENCES,
  type Faq,
  type FaqAudience,
  type FaqBody,
  type FaqErrors,
  useCreateFaqMutation,
  useDeleteFaqMutation,
  useGetFaqsQuery,
  useReorderFaqsMutation,
  useUpdateFaqMutation,
} from "@/redux/api/websiteApi";

const MAX_QUESTION = 200;
const MAX_ANSWER = 3000;

function apiErrors(err: unknown): { message?: string; errors?: FaqErrors } {
  const data = (err as { data?: { message?: string; errors?: FaqErrors } })?.data;
  return { message: data?.message, errors: data?.errors };
}

export default function FaqsAdminPage() {
  const { can } = usePermissions();
  const canCreate = can("FAQS:CREATE");
  const canUpdate = can("FAQS:UPDATE");
  const canDelete = can("FAQS:DELETE");

  const { data: faqs = [], isLoading, isError, refetch } = useGetFaqsQuery();
  const [updateFaq] = useUpdateFaqMutation();
  const [deleteFaq] = useDeleteFaqMutation();
  const [reorder, { isLoading: reordering }] = useReorderFaqsMutation();
  const [editing, setEditing] = useState<Faq | "new" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const published = faqs.filter((f) => f.is_published);
  const onHome = published.filter((f) => f.show_on_home).length;

  const toggle = async (f: Faq, field: "is_published" | "show_on_home", value: boolean) => {
    setBusy(`${f.faq_id}-${field}`);
    try {
      await updateFaq({ id: f.faq_id, [field]: value }).unwrap();
      toast.success(
        field === "is_published"
          ? value
            ? "Question is now shown on the website"
            : "Question is now hidden from the website"
          : value
            ? "Question added to the home page"
            : "Question removed from the home page",
      );
    } catch {
      toast.error("Couldn't update the question. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const move = async (index: number, delta: -1 | 1) => {
    const ids = faqs.map((f) => f.faq_id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    try {
      await reorder(ids).unwrap();
    } catch {
      toast.error("Couldn't save the new order. Try again.");
    }
  };

  const remove = async (f: Faq) => {
    const ok = await confirmDialog({
      title: "Delete this question?",
      description: `“${f.question}” will be removed from the Help page and the home page for good. To take it down for now, switch it off instead.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteFaq(f.faq_id).unwrap();
      toast.success("Question deleted");
    } catch {
      toast.error("Couldn't delete the question. Try again.");
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      <PageHeader
        title="FAQs"
        description="Frequently asked questions shown on the Help page and in the home page “Got a question?” section."
        actions={
          canCreate ? (
            <Button onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" />
              Add question
            </Button>
          ) : undefined
        }
      />

      <section aria-labelledby="faqs-heading" className="space-y-4 rounded-xl border border-border bg-white p-4 sm:p-6">
        <div>
          <h2 id="faqs-heading" className="text-lg font-semibold text-slate-900">
            Questions
          </h2>
          {faqs.length > 0 && (
            <p className="text-sm text-slate-600">
              {published.length} of {faqs.length} shown on the Help page, {onHome} also on the home page. The order here is the
              order on the website.
            </p>
          )}
        </div>

        {isLoading ? (
          <RowsSkeleton rows={5} />
        ) : isError ? (
          <ErrorState title="Couldn't load the questions" onRetry={refetch} />
        ) : faqs.length === 0 ? (
          <EmptyState
            icon={CircleHelp}
            title="No questions yet"
            description="Add the questions visitors, exhibitors and sponsors ask most often."
            action={
              canCreate ? (
                <Button onClick={() => setEditing("new")}>
                  <Plus aria-hidden="true" />
                  Add question
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {canUpdate && <TableHead className="w-20">Order</TableHead>}
                  <TableHead>Question</TableHead>
                  <TableHead className="hidden md:table-cell">For</TableHead>
                  {canUpdate ? (
                    <>
                      <TableHead className="w-24">Website</TableHead>
                      <TableHead className="w-24">Home page</TableHead>
                    </>
                  ) : (
                    <TableHead>Status</TableHead>
                  )}
                  <TableHead className="w-24 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {faqs.map((f, i) => (
                  <TableRow key={f.faq_id}>
                    {canUpdate && (
                      <TableCell>
                        <div className="flex">
                          <Button variant="ghost" size="icon" disabled={i === 0 || reordering} onClick={() => move(i, -1)} aria-label={`Move “${f.question}” up`}>
                            <ArrowUp aria-hidden="true" />
                          </Button>
                          <Button variant="ghost" size="icon" disabled={i === faqs.length - 1 || reordering} onClick={() => move(i, 1)} aria-label={`Move “${f.question}” down`}>
                            <ArrowDown aria-hidden="true" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                    <TableCell className="min-w-[16rem] max-w-[34rem] whitespace-normal">
                      <span className="block font-medium text-slate-900">{f.question}</span>
                      <span className="mt-1 block truncate text-sm text-slate-500">{f.answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")}</span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {f.audiences.length ? (
                          f.audiences.map((a) => (
                            <Badge key={a} variant="info">
                              {AUDIENCE_LABELS[a]}
                            </Badge>
                          ))
                        ) : (
                          <Badge variant="neutral">Everyone</Badge>
                        )}
                      </div>
                    </TableCell>
                    {canUpdate ? (
                      <>
                        <TableCell>
                          <Switch
                            checked={Boolean(f.is_published)}
                            disabled={busy === `${f.faq_id}-is_published`}
                            onCheckedChange={(v) => toggle(f, "is_published", v)}
                            aria-label={`Show “${f.question}” on the website`}
                          />
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={f.show_on_home}
                            disabled={!f.is_published || busy === `${f.faq_id}-show_on_home`}
                            onCheckedChange={(v) => toggle(f, "show_on_home", v)}
                            aria-label={`Show “${f.question}” on the home page`}
                          />
                        </TableCell>
                      </>
                    ) : (
                      <TableCell>
                        <Badge variant={f.is_published ? "success" : "neutral"}>{f.is_published ? "Shown" : "Hidden"}</Badge>
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {canUpdate && (
                          <Button variant="ghost" size="icon" onClick={() => setEditing(f)} aria-label={`Edit “${f.question}”`}>
                            <Pencil aria-hidden="true" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button variant="ghost" size="icon" onClick={() => remove(f)} aria-label={`Delete “${f.question}”`}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {editing && <FaqDialog item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function FaqDialog({ item, onClose }: { item: Faq | null; onClose: () => void }) {
  const [create, { isLoading: creating }] = useCreateFaqMutation();
  const [update, { isLoading: updating }] = useUpdateFaqMutation();
  const vars = useFaqVars();
  const [form, setForm] = useState<FaqBody>({
    question: item?.question ?? "",
    answer: item?.answer ?? "",
    audiences: item?.audiences ?? [],
    show_on_home: item?.show_on_home ?? true,
    is_published: item?.is_published ?? true,
  });
  const [errors, setErrors] = useState<FaqErrors>({});
  const [formError, setFormError] = useState("");

  const set = <K extends keyof FaqBody>(k: K, v: FaqBody[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const toggleAudience = (a: FaqAudience, on: boolean) =>
    set(
      "audiences",
      FAQ_AUDIENCES.filter((x) => (x === a ? on : form.audiences.includes(x))),
    );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    const next: FaqErrors = {};
    if (!form.question.trim()) next.question = "Enter the question";
    if (!form.answer.trim()) next.answer = "Enter the answer";
    else if (/\]\((?!\/(?!\/)|https?:\/\/|mailto:)[^)]*\)/i.test(form.answer))
      next.answer = "Links must start with / (a page on this site), https:// or mailto:";
    if (Object.keys(next).length) {
      setErrors(next);
      document.getElementById(`faq-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const body = { ...form, question: form.question.trim(), answer: form.answer.trim() };
    try {
      if (item) await update({ id: item.faq_id, ...body }).unwrap();
      else await create(body).unwrap();
      toast.success(item ? "Question updated" : "Question added");
      onClose();
    } catch (err) {
      const { message, errors: fieldErrors } = apiErrors(err);
      if (fieldErrors) setErrors(fieldErrors);
      setFormError(message || "Couldn't save the question. Try again.");
    }
  };

  const err = (k: keyof FaqErrors) =>
    errors[k] ? (
      <p id={`faq-${k}-error`} className="text-sm text-red-700">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: keyof FaqErrors) => ({
    "aria-invalid": Boolean(errors[k]) || undefined,
    "aria-describedby": errors[k] ? `faq-${k}-error` : undefined,
  });

  return (
    <AdminDialog
      onClose={onClose}
      size="lg"
      title={item ? "Edit question" : "Add question"}
      description="Shown on the Help page and, if you choose, in the home page “Got a question?” section."
    >
      <form id="faq-form" onSubmit={submit} noValidate className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="faq-question">
            Question <span className="text-red-600" aria-hidden="true">*</span>
          </Label>
          <Input
            id="faq-question"
            value={form.question}
            maxLength={MAX_QUESTION}
            placeholder="How do I collect my badge?"
            onChange={(e) => set("question", e.target.value)}
            {...aria("question")}
          />
          {err("question")}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="faq-answer">
            Answer <span className="text-red-600" aria-hidden="true">*</span>
          </Label>
          <Textarea
            id="faq-answer"
            rows={6}
            maxLength={MAX_ANSWER}
            value={form.answer}
            onChange={(e) => set("answer", e.target.value)}
            {...aria("answer")}
            aria-describedby={errors.answer ? "faq-answer-error" : "faq-answer-help"}
          />
          <div className="flex justify-between gap-3">
            {err("answer") ?? (
              <div id="faq-answer-help" className="space-y-0.5 text-xs text-slate-500">
                <p>
                  Add a link with <code className="rounded bg-slate-100 px-1">[link text](/register)</code> for a page on this site,
                  or a full address starting with https://.
                </p>
                <p>
                  <code className="rounded bg-slate-100 px-1">{"{event_title}"}</code>,{" "}
                  <code className="rounded bg-slate-100 px-1">{"{event_dates}"}</code> and{" "}
                  <code className="rounded bg-slate-100 px-1">{"{event_venue}"}</code> are filled in from the current event. Leave a
                  blank line to start a new paragraph.
                </p>
              </div>
            )}
            <span className="shrink-0 text-xs tabular-nums text-slate-500">
              {form.answer.length}/{MAX_ANSWER}
            </span>
          </div>
        </div>

        {form.answer.trim() && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Preview</p>
            <p className="font-bold text-[#052B40]">{form.question || "Your question"}</p>
            <FaqAnswer text={form.answer} vars={vars} className="mt-1.5 text-sm leading-relaxed text-slate-600" />
          </div>
        )}

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Who is it for?</legend>
          <p className="text-xs text-slate-500">Used for the tabs on the home page. Leave all unticked for a general question (shown under “All”).</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
            {FAQ_AUDIENCES.map((a) => (
              <label key={a} className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.audiences.includes(a)} onCheckedChange={(v) => toggleAudience(a, v === true)} />
                {AUDIENCE_LABELS[a]}
              </label>
            ))}
          </div>
          {err("audiences")}
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <span className="flex flex-col">
              <span className="text-sm font-medium">Show on the website</span>
              <span className="text-xs text-slate-500">Help page</span>
            </span>
            <Switch checked={form.is_published} onCheckedChange={(v) => set("is_published", v)} />
          </label>
          <label className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
            <span className="flex flex-col">
              <span className="text-sm font-medium">Also on the home page</span>
              <span className="text-xs text-slate-500">“Got a question?” section</span>
            </span>
            <Switch checked={form.show_on_home} disabled={!form.is_published} onCheckedChange={(v) => set("show_on_home", v)} />
          </label>
        </div>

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
        <Button type="submit" form="faq-form" loading={creating || updating}>
          {item ? "Save changes" : "Add question"}
        </Button>
      </DialogActions>
    </AdminDialog>
  );
}
