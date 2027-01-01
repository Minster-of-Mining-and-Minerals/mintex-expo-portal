"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Archive, CheckCheck, Inbox, Mail, MailOpen, Phone, Reply, Search, Undo2 } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { KpiTile } from "@/components/common/KpiTile";
import { EmptyState, ErrorState, RowsSkeleton } from "@/components/common/StateViews";
import { AdminDialog, DialogActions } from "@/components/common/AdminDialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { usePermissions } from "@/hooks/usePermissions";
import { formatUtcForDisplay } from "@/utils/datetime";
import {
  CONTACT_TOPICS,
  type ContactMessage,
  type ContactMessageStatus,
  useGetContactMessagesQuery,
  useUpdateContactMessageMutation,
} from "@/redux/api/websiteApi";

const STATUS_LABEL: Record<ContactMessageStatus, string> = {
  NEW: "New",
  READ: "Read",
  REPLIED: "Replied",
  ARCHIVED: "Archived",
};
const STATUS_VARIANT: Record<ContactMessageStatus, "info" | "neutral" | "success"> = {
  NEW: "info",
  READ: "neutral",
  REPLIED: "success",
  ARCHIVED: "neutral",
};
const topicLabel = (t: string) => CONTACT_TOPICS.find((x) => x.value === t)?.label ?? t;
const fullName = (m: ContactMessage) => [m.first_name, m.last_name].filter(Boolean).join(" ");

const PAGE_SIZE = 20;

export default function ContactMessagesPage() {
  const { can } = usePermissions();
  const canUpdate = can("CONTACT_MESSAGES:UPDATE");

  const [status, setStatus] = useState("");
  const [topic, setTopic] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  // Kept separately from the list, so the dialog stays open when a status
  // change moves the message out of the current filter.
  const [opened, setOpened] = useState<ContactMessage | null>(null);

  // Search waits until typing pauses.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, refetch } = useGetContactMessagesQuery({
    status: status || undefined,
    topic: topic || undefined,
    search: search || undefined,
    page,
    limit: PAGE_SIZE,
  });
  const rows = data?.data ?? [];
  const counts = data?.counts ?? { NEW: 0, READ: 0, REPLIED: 0, ARCHIVED: 0 };
  const totalPages = data?.pagination.totalPages ?? 1;
  const filtered = Boolean(status || topic || search);

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      <PageHeader
        title="Contact messages"
        description="Messages sent from the website's Help & Contact form. Reply by email, then mark them as replied."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiTile label="New" value={counts.NEW} icon={Mail} tone={counts.NEW > 0 ? "info" : "default"} note="Not opened yet" />
        <KpiTile label="Read" value={counts.READ} icon={MailOpen} note="Opened, no reply yet" />
        <KpiTile label="Replied" value={counts.REPLIED} icon={CheckCheck} tone="success" />
        <KpiTile label="Archived" value={counts.ARCHIVED} icon={Archive} />
      </div>

      <section className="space-y-4 rounded-xl border border-border bg-white p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, organisation or message"
              aria-label="Search messages"
              className="pl-9"
            />
          </div>
          <NativeSelect
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Inbox (all but archived)</option>
            <option value="NEW">New</option>
            <option value="READ">Read</option>
            <option value="REPLIED">Replied</option>
            <option value="ARCHIVED">Archived</option>
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by topic"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All topics</option>
            {CONTACT_TOPICS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </NativeSelect>
        </div>

        {isLoading ? (
          <RowsSkeleton rows={6} />
        ) : isError ? (
          <ErrorState title="Couldn't load messages." onRetry={refetch} retrying={isFetching} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={filtered ? "No messages match these filters" : "No messages yet"}
            description={
              filtered
                ? "Try another status, topic or search."
                : "Messages sent from the website's Help & Contact page will appear here."
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-40">Received</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead className="hidden md:table-cell">Topic</TableHead>
                  <TableHead className="hidden lg:table-cell">Message</TableHead>
                  <TableHead className="w-28">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => (
                  <TableRow key={m.message_id} className={m.status === "NEW" ? "font-semibold" : undefined}>
                    <TableCell className="whitespace-nowrap text-slate-600">{formatUtcForDisplay(m.created_at)}</TableCell>
                    <TableCell className="max-w-[16rem]">
                      <button
                        type="button"
                        onClick={() => setOpened(m)}
                        className="block max-w-full rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="block truncate text-primary underline-offset-4 hover:underline">{fullName(m)}</span>
                        <span className="block truncate text-sm font-normal text-slate-600">{m.email}</span>
                      </button>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{topicLabel(m.topic)}</TableCell>
                    <TableCell className="hidden max-w-[28rem] lg:table-cell">
                      <span className="line-clamp-2 font-normal text-slate-600">{m.message}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[m.status]}>{STATUS_LABEL[m.status]}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <span className="text-sm text-slate-600">
                  Page {page} of {totalPages} · {data?.pagination.total} messages
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {opened && (
        <MessageDialog
          key={opened.message_id}
          message={opened}
          canUpdate={canUpdate}
          onChange={setOpened}
          onClose={() => setOpened(null)}
        />
      )}
    </div>
  );
}

function MessageDialog({
  message: m,
  canUpdate,
  onChange,
  onClose,
}: {
  message: ContactMessage;
  canUpdate: boolean;
  onChange: (m: ContactMessage) => void;
  onClose: () => void;
}) {
  const [update, { isLoading: saving }] = useUpdateContactMessageMutation();
  const [notes, setNotes] = useState(m.admin_notes ?? "");

  // Opening a new message marks it as read.
  useEffect(() => {
    if (canUpdate && m.status === "NEW") {
      update({ id: m.message_id, status: "READ" })
        .unwrap()
        .then((res) => onChange(res.data))
        .catch(() => {});
    }
    // Only when a different message is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.message_id]);

  const setStatus = async (status: ContactMessageStatus, done: string) => {
    try {
      const res = await update({ id: m.message_id, status }).unwrap();
      onChange(res.data);
      toast.success(done);
      if (status === "ARCHIVED") onClose();
    } catch {
      toast.error("Couldn't update the message. Try again.");
    }
  };

  const saveNotes = async () => {
    try {
      const res = await update({ id: m.message_id, admin_notes: notes.trim() || null }).unwrap();
      onChange(res.data);
      setNotes(res.data.admin_notes ?? "");
      toast.success("Notes saved");
    } catch {
      toast.error("Couldn't save the notes. Try again.");
    }
  };

  const subject = encodeURIComponent(`Re: your message to MINTEX (${topicLabel(m.topic)})`);
  const replyHref = `mailto:${m.email}?subject=${subject}`;

  return (
    <AdminDialog
      onClose={onClose}
      size="lg"
      title={fullName(m)}
      description={`${topicLabel(m.topic)} · received ${formatUtcForDisplay(m.created_at)}`}
      status={<Badge variant={STATUS_VARIANT[m.status]}>{STATUS_LABEL[m.status]}</Badge>}
    >
      <div className="space-y-6">
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-600">Email</dt>
            <dd>
              <a href={`mailto:${m.email}`} className="break-all font-medium text-primary underline-offset-4 hover:underline">
                {m.email}
              </a>
            </dd>
          </div>
          {m.phone && (
            <div>
              <dt className="text-slate-600">Phone</dt>
              <dd>
                <a href={`tel:${m.phone.replace(/(?!^\+)[^\d]/g, "")}`} className="inline-flex items-center gap-1.5 font-medium text-primary underline-offset-4 hover:underline">
                  <Phone className="size-3.5" aria-hidden="true" />
                  {m.phone}
                </a>
              </dd>
            </div>
          )}
          {m.organization && (
            <div>
              <dt className="text-slate-600">Organisation</dt>
              <dd className="font-medium text-slate-900">{m.organization}</dd>
            </div>
          )}
          {m.locale && (
            <div>
              <dt className="text-slate-600">Site language</dt>
              <dd className="font-medium text-slate-900">{m.locale === "am" ? "Amharic" : "English"}</dd>
            </div>
          )}
          {m.handler && m.handled_at && (
            <div className="sm:col-span-2">
              <dt className="text-slate-600">Last handled</dt>
              <dd className="font-medium text-slate-900">
                {m.handler.name} · {formatUtcForDisplay(m.handled_at)}
              </dd>
            </div>
          )}
        </dl>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Message</h3>
          <p className="whitespace-pre-wrap break-words rounded-lg border border-border bg-slate-50 p-4 leading-relaxed text-slate-800">
            {m.message}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="message-notes">Internal notes</Label>
          <Textarea
            id="message-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={!canUpdate}
            placeholder="Only staff see these notes, for example who replied and what was agreed."
          />
          {canUpdate && (
            <Button
              variant="outline"
              size="sm"
              onClick={saveNotes}
              loading={saving}
              disabled={notes === (m.admin_notes ?? "")}
            >
              Save notes
            </Button>
          )}
        </div>

        <DialogActions>
          {canUpdate && m.status !== "ARCHIVED" && (
            <Button variant="ghost" onClick={() => setStatus("ARCHIVED", "Message archived")} disabled={saving}>
              <Archive aria-hidden="true" />
              Archive
            </Button>
          )}
          {canUpdate && m.status === "ARCHIVED" && (
            <Button variant="ghost" onClick={() => setStatus("READ", "Moved back to the inbox")} disabled={saving}>
              <Undo2 aria-hidden="true" />
              Move to inbox
            </Button>
          )}
          {canUpdate && m.status !== "REPLIED" && (
            <Button variant="outline" onClick={() => setStatus("REPLIED", "Marked as replied")} disabled={saving}>
              <CheckCheck aria-hidden="true" />
              Mark as replied
            </Button>
          )}
          <Button asChild>
            <a href={replyHref}>
              <Reply aria-hidden="true" />
              Reply by email
            </a>
          </Button>
        </DialogActions>
      </div>
    </AdminDialog>
  );
}
