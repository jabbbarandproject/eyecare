import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Eye, Mail, MailOpen, RefreshCw, Reply, RotateCcw, Trash2 } from "lucide-react";
import { adminMessagesApi } from "../../api/admin";
import { getErrorMessage } from "../../api/axiosClient";
import { cn, formatDateTime, titleCase } from "../../lib/utils";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useResourceList } from "../hooks/useResourceList";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Pagination } from "../components/ui/pagination";
import { SearchInput } from "../components/ui/search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";

const STATUSES = ["NEW", "READ", "REPLIED"];

function replyHref(message) {
  const subject = message.subject ? `Re: ${message.subject}` : "Re: your message to Lumen Eye Care";
  const quoted = String(message.message ?? "")
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const body = `Hi ${message.name},\n\n\n\n—\nOn ${formatDateTime(message.createdAt)} you wrote:\n${quoted}`;
  return `mailto:${message.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export default function Messages() {
  const { items, meta, filters, loading, error, refresh, updateFilters, setPage } =
    useResourceList(adminMessagesApi.list, { limit: 10 });

  const [search, setSearch] = useState(filters.search ?? "");
  const debouncedSearch = useDebouncedValue(search);

  const [open, setOpen] = useState(null);
  const [savingStatus, setSavingStatus] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const next = debouncedSearch.trim() || undefined;
    if ((filters.search || undefined) === next) return;
    updateFilters({ search: next });
  }, [debouncedSearch, filters.search, updateFilters]);

  async function setStatus(message, status, { quiet = false } = {}) {
    setSavingStatus(status);
    try {
      const updated = await adminMessagesApi.updateStatus(message.id, { status });
      setOpen((current) => (current && current.id === message.id ? updated : current));
      if (!quiet) toast.success(`Marked as ${titleCase(status).toLowerCase()}.`);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to update the message."));
    } finally {
      setSavingStatus(null);
    }
  }

  function openMessage(message) {
    setOpen(message);
    // Opening a new message marks it as read.
    if (message.status === "NEW") setStatus(message, "READ", { quiet: true });
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await adminMessagesApi.remove(deleteTarget.id);
      toast.success("Message deleted.");
      if (open?.id === deleteTarget.id) setOpen(null);
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError, "Unable to delete the message."));
    }
  }

  const hasFilters = Boolean(filters.search || filters.status);

  function resetFilters() {
    setSearch("");
    updateFilters({ search: undefined, status: undefined });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Operations"
        title="Messages"
        description="Questions sent through the storefront contact form."
        actions={
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-solid border-sand-200 p-4 lg:flex-row lg:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, email, subject, or message…"
            className="lg:max-w-sm lg:flex-1"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={filters.status ?? "all"}
              onValueChange={(value) => updateFilters({ status: value === "all" ? undefined : value })}
            >
              <SelectTrigger className="w-[9.5rem]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All messages</SelectItem>
                {STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {titleCase(status)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw />
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        {error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : loading && !items.length ? (
          <LoadingState label="Loading messages…" />
        ) : items.length ? (
          <>
            <Table className="min-w-[760px]">
              <TableHeader>
                <TableRow>
                  <TableHead>From</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((message) => {
                  const unread = message.status === "NEW";
                  return (
                    <TableRow key={message.id}>
                      <TableCell>
                        <p
                          className={cn(
                            "max-w-[12rem] truncate text-xs text-ink-800",
                            unread ? "font-bold" : "font-semibold"
                          )}
                        >
                          {message.name}
                        </p>
                        <p className="max-w-[12rem] truncate text-[0.7rem] text-ink-500">
                          {message.email}
                        </p>
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => openMessage(message)}
                          className="block max-w-[22rem] text-left"
                        >
                          <span
                            className={cn(
                              "block truncate text-xs text-ink-900 hover:text-amber-700",
                              unread ? "font-bold" : "font-semibold"
                            )}
                          >
                            {message.subject || "(no subject)"}
                          </span>
                          <span className="block truncate text-[0.7rem] text-ink-500">
                            {message.message}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-ink-500">
                        {formatDateTime(message.createdAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge value={message.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => openMessage(message)}>
                            <Eye />
                            Open
                          </Button>
                          <Button
                            variant="ghost"
                            size="iconSm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => setDeleteTarget(message)}
                            aria-label={`Delete message from ${message.name}`}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        ) : (
          <EmptyState
            icon={Mail}
            title={hasFilters ? "No messages match these filters" : "No messages yet"}
            description={
              hasFilters
                ? "Try a different status or search term."
                : "Messages sent from the storefront contact page will appear here."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              ) : null
            }
          />
        )}
      </Card>

      <Dialog open={Boolean(open)} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="max-w-xl">
          {open ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{open.subject || "(no subject)"}</DialogTitle>
                  <StatusBadge value={open.status} />
                </div>
                <DialogDescription>
                  From {open.name} &lt;{open.email}&gt; · {formatDateTime(open.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="max-h-[50vh] overflow-y-auto whitespace-pre-line rounded-xl border border-solid border-sand-200 bg-sand-50/60 p-4 text-sm leading-relaxed text-ink-800">
                {open.message}
              </div>

              <DialogFooter className="flex-wrap">
                <Button
                  variant="ghost"
                  className="mr-auto text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => setDeleteTarget(open)}
                >
                  <Trash2 />
                  Delete
                </Button>
                {open.status !== "NEW" ? (
                  <Button
                    variant="outline"
                    disabled={Boolean(savingStatus)}
                    onClick={() => setStatus(open, "NEW")}
                  >
                    <MailOpen />
                    Mark unread
                  </Button>
                ) : null}
                {open.status !== "REPLIED" ? (
                  <Button
                    variant="outline"
                    disabled={Boolean(savingStatus)}
                    onClick={() => setStatus(open, "REPLIED")}
                  >
                    Mark replied
                  </Button>
                ) : null}
                <Button asChild>
                  <a
                    href={replyHref(open)}
                    onClick={() => {
                      if (open.status !== "REPLIED") setStatus(open, "REPLIED", { quiet: true });
                    }}
                  >
                    <Reply />
                    Reply by email
                  </a>
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(value) => {
          if (!value) setDeleteTarget(null);
        }}
        title="Delete this message?"
        description={
          deleteTarget ? `The message from ${deleteTarget.name} will be permanently removed.` : undefined
        }
        confirmLabel="Delete message"
        onConfirm={handleDelete}
      />
    </div>
  );
}
