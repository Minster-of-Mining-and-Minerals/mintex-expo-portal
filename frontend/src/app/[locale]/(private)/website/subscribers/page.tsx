"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, MailCheck, MailX, Search } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { KpiTile } from "@/components/common/KpiTile";
import { EmptyState, ErrorState, RowsSkeleton } from "@/components/common/StateViews";
import { confirmDialog } from "@/components/common/confirm-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { usePermissions } from "@/hooks/usePermissions";
import { formatUtcForDisplay } from "@/utils/datetime";
import {
  type NewsletterSubscriber,
  useExportNewsletterSubscribersMutation,
  useGetNewsletterSubscribersQuery,
  useUpdateNewsletterSubscriberMutation,
} from "@/redux/api/websiteApi";

const PAGE_SIZE = 25;
const dateOnly: Intl.DateTimeFormatOptions = { dateStyle: "medium" };

export default function NewsletterSubscribersPage() {
  const { can } = usePermissions();
  const canUpdate = can("NEWSLETTER_SUBSCRIBERS:UPDATE");

  const [status, setStatus] = useState("SUBSCRIBED");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError, refetch } = useGetNewsletterSubscribersQuery({
    status: status || undefined,
    search: search || undefined,
    page,
    limit: PAGE_SIZE,
  });
  const [updateSubscriber] = useUpdateNewsletterSubscriberMutation();
  const [exportCsv, { isLoading: exporting }] = useExportNewsletterSubscribersMutation();

  const rows = data?.data ?? [];
  const counts = data?.counts ?? { SUBSCRIBED: 0, UNSUBSCRIBED: 0 };
  const totalPages = data?.pagination.totalPages ?? 1;
  const filtered = Boolean(search) || status !== "SUBSCRIBED";

  const onExport = async () => {
    try {
      const blob = await exportCsv({ status: status || "SUBSCRIBED", search: search || undefined }).unwrap();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Couldn't export the list. Try again.");
    }
  };

  const toggle = async (sub: NewsletterSubscriber) => {
    const unsubscribing = sub.status === "SUBSCRIBED";
    if (unsubscribing) {
      const ok = await confirmDialog({
        title: `Unsubscribe ${sub.email}?`,
        description:
          "They will be left out of future exports of the mailing list. You can subscribe them again later.",
        confirmLabel: "Unsubscribe",
        destructive: true,
      });
      if (!ok) return;
    }
    setBusyId(sub.subscriber_id);
    try {
      await updateSubscriber({
        id: sub.subscriber_id,
        status: unsubscribing ? "UNSUBSCRIBED" : "SUBSCRIBED",
      }).unwrap();
      toast.success(unsubscribing ? "Unsubscribed" : "Subscribed again");
    } catch {
      toast.error("Couldn't update the subscriber. Try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-8">
      <PageHeader
        title="Newsletter subscribers"
        description="Email addresses signed up through the website footer. Export them to send news with your email tool."
        actions={
          <Button onClick={onExport} loading={exporting} disabled={counts.SUBSCRIBED === 0 && status === "SUBSCRIBED"}>
            <Download aria-hidden="true" />
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4">
        <KpiTile label="Subscribed" value={counts.SUBSCRIBED} icon={MailCheck} tone="success" />
        <KpiTile label="Unsubscribed" value={counts.UNSUBSCRIBED} icon={MailX} />
      </div>

      <section className="space-y-4 rounded-xl border border-border bg-white p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search email"
              aria-label="Search subscribers"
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
            <option value="SUBSCRIBED">Subscribed</option>
            <option value="UNSUBSCRIBED">Unsubscribed</option>
            <option value="">All</option>
          </NativeSelect>
        </div>

        {isLoading ? (
          <RowsSkeleton rows={6} />
        ) : isError ? (
          <ErrorState title="Couldn't load subscribers." onRetry={refetch} retrying={isFetching} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={MailCheck}
            title={filtered ? "No subscribers match these filters" : "No subscribers yet"}
            description={
              filtered
                ? "Try another status or search."
                : "People who use the “Stay informed” box in the website footer will appear here."
            }
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="hidden w-32 sm:table-cell">Language</TableHead>
                  <TableHead className="hidden w-40 md:table-cell">Subscribed</TableHead>
                  {canUpdate && <TableHead className="w-36 text-right">Action</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((sub) => (
                  <TableRow key={sub.subscriber_id}>
                    <TableCell className="max-w-[18rem] truncate font-medium">{sub.email}</TableCell>
                    <TableCell>
                      <Badge variant={sub.status === "SUBSCRIBED" ? "success" : "neutral"}>
                        {sub.status === "SUBSCRIBED" ? "Subscribed" : "Unsubscribed"}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden text-slate-600 sm:table-cell">
                      {sub.locale === "am" ? "Amharic" : sub.locale === "en" ? "English" : "—"}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-slate-600 md:table-cell">
                      {formatUtcForDisplay(sub.subscribed_at ?? sub.created_at, dateOnly)}
                    </TableCell>
                    {canUpdate && (
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggle(sub)}
                          loading={busyId === sub.subscriber_id}
                        >
                          {sub.status === "SUBSCRIBED" ? "Unsubscribe" : "Subscribe again"}
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-3 pt-2">
                <span className="text-sm text-slate-600">
                  Page {page} of {totalPages} · {data?.pagination.total} addresses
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
    </div>
  );
}
