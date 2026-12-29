"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock3,
  MessageCircle,
  Phone,
  Send,
  Users,
  X
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
  { value: "closed", label: "Closed" },
  { value: "expired", label: "Expired" }
];

const EMPTY_COUNTS = {
  new: 0,
  contacted: 0,
  accepted: 0,
  declined: 0,
  closed: 0,
  expired: 0
};

const ACTIVE_STATUSES = new Set(["new", "contacted", "accepted"]);

function formatEventDate(value) {
  if (!value) return "Date not set";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(new Date(`${value}T00:00:00Z`));
}

function formatTimestamp(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata"
  }).format(new Date(value));
}

function formatBudget(value) {
  if (typeof value !== "number") return "Not shared";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value);
}

function eventTypeLabel(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "Celebration";
}

function statusStyle(status) {
  const styles = {
    new: "border-[#E8D8B8] bg-[#FBF4E4] text-[#805B1E]",
    contacted: "border-[#C9DCCF] bg-[#EAF2EC] text-emerald",
    accepted: "border-[#BDD7C9] bg-[#E5F0E8] text-emerald",
    declined: "border-[#EBCAC5] bg-[#FDF1EF] text-[#963D33]",
    closed: "border-[#E1DED6] bg-[#F4F2ED] text-muted",
    expired: "border-[#E1DED6] bg-[#F4F2ED] text-muted"
  };
  return styles[status] || styles.closed;
}

function EnquiryCard({ enquiry, active, onSelect }) {
  const unread = enquiry.ownerUnread > 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl border p-4 text-left transition ${
        active
          ? "border-emerald bg-emerald-pale/60 shadow-sm"
          : "border-[#E9E5DC] bg-white hover:border-[#B9C9BD]"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium text-ink">{enquiry.customer?.name || "Customer"}</p>
          <p className="mt-1 text-xs text-muted">
            {eventTypeLabel(enquiry.eventType)} · {formatEventDate(enquiry.eventDate)}
          </p>
        </div>
        <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${statusStyle(enquiry.status)}`}>
          {enquiry.status}
        </span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="line-clamp-2 text-xs leading-5 text-muted">
          {enquiry.message || "No message"}
        </p>
        <span className="flex shrink-0 items-center gap-2">
          {unread && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2EC] px-2 py-1 text-[10px] font-semibold text-emerald">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
              Unread
            </span>
          )}
          <span className="text-[10px] text-muted">{formatTimestamp(enquiry.lastMessageAt)}</span>
        </span>
      </div>
      {enquiry.hasFlaggedMessages && (
        <p className="mt-2 flex items-center gap-1.5 text-[10px] leading-4 text-[#8A6320]">
          <AlertTriangle size={11} />
          Contact details mentioned; bookings are protected through VenueApp.
        </p>
      )}
    </button>
  );
}

function MessageThread({
  enquiry,
  onSend,
  onAccept,
  onDecline,
  sending,
  messageText,
  setMessageText,
  error
}) {
  const contactNotice = enquiry.messages?.some((message) => message.flagged);
  const canMessage = ACTIVE_STATUSES.has(enquiry.status);

  return (
    <div className="flex min-h-[560px] flex-1 flex-col">
      <div className="border-b border-[#EEEAE1] px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              {enquiry.venue?.name || "Your venue"}
            </p>
            <h2 className="mt-1 font-display text-2xl text-emerald">
              {eventTypeLabel(enquiry.eventType)} enquiry
            </h2>
            <p className="mt-1 text-sm text-muted">
              From {enquiry.customer?.name || "Customer"}
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(enquiry.status)}`}>
            {enquiry.status}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DetailItem icon={CalendarDays} label="Event date">
            {formatEventDate(enquiry.eventDate)}
            <span className="mt-1 block text-[10px] font-medium">
              {enquiry.dateAvailable
                ? <span className="text-emerald">Date still available</span>
                : <span className="text-[#9A5A36]">A block is currently in place</span>}
            </span>
          </DetailItem>
          <DetailItem icon={Clock3} label="Slot">
            <span className="capitalize">{enquiry.slot}</span>
          </DetailItem>
          <DetailItem icon={Users} label="Guests">
            {enquiry.guestCount}
          </DetailItem>
          <DetailItem icon={Building2} label="Space & budget">
            {enquiry.hall?.name || "Venue-wide"}
            <span className="mt-1 block text-[10px] text-muted">{formatBudget(enquiry.budget)}</span>
          </DetailItem>
        </div>

        {enquiry.customer?.phone && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-pale/60 px-3.5 py-2.5 text-xs text-emerald">
            <Phone size={14} />
            <span>{enquiry.customer.phone}</span>
          </div>
        )}
        {enquiry.status !== "accepted" && (
          <p className="mt-3 text-[11px] leading-5 text-muted">
            Contact details are shared after you accept the enquiry.
          </p>
        )}
        {enquiry.status === "accepted" && (
          <p className="mt-3 text-[11px] leading-5 text-muted">
            Accepted means you are happy to proceed; it does not confirm or reserve a booking.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-[#EEEAE1] px-5 py-3 sm:px-7">
        {enquiry.status === "contacted" && (
          <>
            <button
              type="button"
              onClick={onAccept}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-light"
            >
              <Check size={14} /> Accept enquiry
            </button>
            <button
              type="button"
              onClick={onDecline}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5CBC6] bg-white px-3.5 py-2 text-xs font-semibold text-[#8F3D34] transition hover:bg-[#FDF4F2]"
            >
              <X size={14} /> Decline
            </button>
          </>
        )}
        {enquiry.status === "new" && (
          <p className="text-xs text-muted">Reply to this enquiry to start the conversation.</p>
        )}
        {enquiry.status === "accepted" && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald">
            <CircleCheck size={15} /> Accepted — date not reserved
          </span>
        )}
        {["declined", "closed", "expired"].includes(enquiry.status) && (
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <CircleX size={15} /> This conversation is closed
          </span>
        )}
      </div>

      {enquiry.declineReason && (
        <p className="mx-5 mt-4 rounded-xl bg-[#FDF4F2] px-4 py-3 text-xs text-[#8F3D34] sm:mx-7">
          Decline note: {enquiry.declineReason}
        </p>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto bg-[#FCFBF8] px-5 py-5 sm:px-7">
        {(enquiry.messages || []).map((message, index) => {
          const ownMessage = message.sender === "owner";
          return (
            <div key={`${message.createdAt}-${index}`} className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}>
              <article className={`max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[78%] ${
                ownMessage
                  ? "rounded-br-md bg-emerald text-white"
                  : "rounded-bl-md border border-[#EAE6DD] bg-white text-ink"
              }`}>
                <div className={`mb-1.5 flex items-center justify-between gap-5 text-[10px] ${
                  ownMessage ? "text-white/70" : "text-muted"
                }`}>
                  <span>{message.senderName || (ownMessage ? "You" : "Customer")}</span>
                  <time>{formatTimestamp(message.createdAt)}</time>
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-6">{message.text}</p>
                {message.flagged && (
                  <p className={`mt-2 inline-flex items-center gap-1 text-[10px] ${
                    ownMessage ? "text-[#E8D7B3]" : "text-[#9A6B25]"
                  }`}>
                    <AlertTriangle size={11} /> Contact details detected
                  </p>
                )}
              </article>
            </div>
          );
        })}
      </div>

      {contactNotice && (
        <div className="flex items-start gap-2 border-t border-[#E7D7B6] bg-[#FBF5E9] px-5 py-3 text-[11px] leading-5 text-[#785B2B] sm:px-7">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <p>
            A message may contain contact details. Bookings are protected only when made through
            VenueApp.
          </p>
        </div>
      )}

      {canMessage ? (
        <form onSubmit={onSend} className="border-t border-[#EEEAE1] bg-white p-4 sm:px-6">
          {error && <p role="alert" className="mb-3 text-xs text-red-700">{error}</p>}
          <div className="flex items-end gap-3">
            <textarea
              value={messageText}
              onChange={(event) => setMessageText(event.target.value)}
              maxLength={1000}
              rows={2}
              placeholder="Write a thoughtful reply..."
              className="min-h-[52px] flex-1 resize-y rounded-xl border border-[#E6E2D9] bg-[#FCFBF8] px-4 py-3 text-sm text-ink outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
            />
            <button
              type="submit"
              disabled={sending || !messageText.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald text-white transition hover:bg-emerald-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={17} />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
            <span>Messages are limited to 1,000 characters.</span>
            <span>{messageText.length}/1000</span>
          </div>
        </form>
      ) : (
        <div className="border-t border-[#EEEAE1] bg-white px-5 py-4 text-xs text-muted sm:px-7">
          This enquiry can no longer receive messages.
        </div>
      )}
    </div>
  );
}

function DetailItem({ icon: Icon, label, children }) {
  return (
    <div className="min-w-0 rounded-xl bg-[#F8F6F0] px-3 py-2.5">
      <span className="flex items-center gap-1.5 text-[10px] font-medium text-muted">
        <Icon size={12} /> {label}
      </span>
      <span className="mt-1 block truncate text-xs font-semibold text-ink">{children}</span>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-5 p-6">
      <div className="h-7 w-48 animate-pulse rounded-lg bg-[#EDEAE2]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-xl bg-[#F3F1EB]" />
        ))}
      </div>
      <div className="h-56 animate-pulse rounded-2xl bg-[#F8F6F0]" />
    </div>
  );
}

export default function EnquiriesInbox() {
  const [venues, setVenues] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [counts, setCounts] = useState(EMPTY_COUNTS);
  const [totalUnread, setTotalUnread] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [status, setStatus] = useState("all");
  const [venueId, setVenueId] = useState("");
  const [page, setPage] = useState(1);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [messageText, setMessageText] = useState("");
  const [messageError, setMessageError] = useState("");
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [declineOpen, setDeclineOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState("");

  const loadList = useCallback(async (silent = false) => {
    if (!silent) {
      setListLoading(true);
      setListError("");
    }

    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (status !== "all") params.set("status", status);
    if (venueId) params.set("venueId", venueId);

    try {
      const result = await apiRequest(`/owner/enquiries?${params.toString()}`);
      setEnquiries(result.enquiries || []);
      setCounts({ ...EMPTY_COUNTS, ...(result.counts || {}) });
      setTotalUnread(result.totalUnread || 0);
      setPagination(result.pagination || { page: 1, limit: 20, total: 0, totalPages: 0 });
    } catch (error) {
      setListError(error.message);
    } finally {
      if (!silent) setListLoading(false);
    }
  }, [page, status, venueId]);

  const loadDetail = useCallback(async (id, silent = false) => {
    if (!silent) {
      setDetailLoading(true);
      setDetailError("");
    }

    try {
      const result = await apiRequest(`/owner/enquiries/${id}`);
      let nextDetail = result.enquiry;
      if (nextDetail.ownerUnread > 0) {
        const readResult = await apiRequest(`/owner/enquiries/${id}/read`, {
          method: "POST",
          body: JSON.stringify({})
        });
        nextDetail = readResult.enquiry;
        await loadList(true);
      }
      setDetail((current) => (!current || current.id === id ? nextDetail : current));
      setEnquiries((current) =>
        current.map((item) => item.id === id ? { ...item, ownerUnread: 0 } : item)
      );
    } catch (error) {
      setDetailError(error.message);
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, [loadList]);

  useEffect(() => {
    let active = true;
    apiRequest("/venues/mine")
      .then((result) => {
        if (active) setVenues(result.venues || []);
      })
      .catch((error) => {
        if (active) setListError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    const initialId = new URLSearchParams(window.location.search).get("enquiryId");
    if (initialId) {
      setSelectedId(initialId);
      loadDetail(initialId);
    }
  }, [loadDetail]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadList(true);
      if (selectedId) loadDetail(selectedId, true);
    }, 20000);
    return () => window.clearInterval(timer);
  }, [loadDetail, loadList, selectedId]);

  function updateSelectionUrl(id) {
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("enquiryId", id);
    else url.searchParams.delete("enquiryId");
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }

  function selectEnquiry(id) {
    setSelectedId(id);
    setDetail(null);
    setDetailError("");
    updateSelectionUrl(id);
    if (id) loadDetail(id);
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!selectedId || !messageText.trim()) return;
    setMessageError("");
    setSending(true);
    try {
      const result = await apiRequest(`/owner/enquiries/${selectedId}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: messageText.trim() })
      });
      setDetail(result.enquiry);
      setMessageText("");
      await loadList(true);
    } catch (error) {
      setMessageError(error.message);
    } finally {
      setSending(false);
    }
  }

  async function changeStatus(action) {
    if (!selectedId) return;
    setActionError("");
    setActionBusy(true);
    try {
      const path = action === "accept" ? "accept" : "decline";
      const body = action === "accept" ? {} : { reason: declineReason.trim() || undefined };
      const result = await apiRequest(`/owner/enquiries/${selectedId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      setDetail(result.enquiry);
      setDeclineOpen(false);
      await loadList(true);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setActionBusy(false);
    }
  }

  function changeStatusFilter(nextStatus) {
    setPage(1);
    setStatus(nextStatus);
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
            Owner inbox
          </p>
          <h1 className="mt-2 font-display text-4xl text-emerald">Enquiries</h1>
          <p className="mt-2 text-sm text-muted">
            A thoughtful conversation is the beginning of a beautiful celebration.
          </p>
        </div>
        <span className="rounded-full bg-emerald-pale px-3.5 py-2 text-xs font-semibold text-emerald">
          {totalUnread} unread
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-[#F0EDE5] p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => changeStatusFilter(tab.value)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                status === tab.value ? "bg-white text-emerald shadow-sm" : "text-muted hover:text-ink"
              }`}
            >
              {tab.label}
              {tab.value !== "all" && (
                <span className="text-[10px] text-muted">{counts[tab.value] || 0}</span>
              )}
            </button>
          ))}
        </div>
        <select
          value={venueId}
          onChange={(event) => {
            setPage(1);
            setVenueId(event.target.value);
          }}
          aria-label="Filter by venue"
          className="rounded-xl border border-[#E4E0D7] bg-white px-3.5 py-2.5 text-xs text-ink outline-none focus:border-emerald"
        >
          <option value="">All venues</option>
          {venues.map((venue) => (
            <option key={venue._id} value={venue._id}>{venue.name}</option>
          ))}
        </select>
      </div>

      {listError && (
        <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {listError}
        </p>
      )}

      <div className="grid min-h-[620px] overflow-hidden rounded-3xl border border-[#E6E2D8] bg-white shadow-sm md:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.18fr)]">
        <div className={`border-b border-[#E6E2D8] bg-[#FCFBF8] p-3 md:border-b-0 md:border-r ${
          selectedId ? "hidden md:block" : "block"
        }`}>
          <div className="flex items-center justify-between px-2 pb-3 pt-1">
            <span className="text-xs font-semibold text-ink">Recent conversations</span>
            <span className="text-[10px] text-muted">{pagination.total} total</span>
          </div>
          <div className="max-h-[690px] space-y-2 overflow-y-auto pr-1">
            {listLoading ? (
              [0, 1, 2, 3].map((item) => (
                <div key={item} className="h-28 animate-pulse rounded-2xl bg-[#F0EEE8]" />
              ))
            ) : enquiries.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DDD8CC] bg-white px-5 py-12 text-center">
                <MessageCircle size={23} className="mx-auto text-gold" />
                <h2 className="mt-4 font-display text-xl text-ink">A little more quiet</h2>
                <p className="mt-2 text-xs leading-5 text-muted">
                  New enquiries from couples will appear here.
                </p>
              </div>
            ) : (
              enquiries.map((enquiry) => (
                <EnquiryCard
                  key={enquiry.id}
                  enquiry={enquiry}
                  active={selectedId === enquiry.id}
                  onSelect={() => selectEnquiry(enquiry.id)}
                />
              ))
            )}
          </div>
          {pagination.totalPages > 1 && (
            <div className="mt-3 flex items-center justify-between px-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:text-emerald disabled:opacity-40"
              >
                <ChevronLeft size={14} /> Newer
              </button>
              <span className="text-[10px] text-muted">{page} / {pagination.totalPages}</span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-muted hover:text-emerald disabled:opacity-40"
              >
                Older <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>

        <div className={`min-w-0 ${selectedId ? "block" : "hidden md:flex md:items-center md:justify-center"}`}>
          {!selectedId ? (
            <div className="hidden max-w-sm px-8 text-center md:block">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-pale text-emerald">
                <MessageCircle size={24} />
              </div>
              <h2 className="mt-5 font-display text-2xl text-ink">Choose a conversation</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Select an enquiry on the left to see the details and reply.
              </p>
            </div>
          ) : detailLoading && !detail ? (
            <DetailSkeleton />
          ) : detailError ? (
            <div className="p-6">
              <button
                type="button"
                onClick={() => selectEnquiry("")}
                className="mb-5 inline-flex items-center gap-1 text-xs text-muted md:hidden"
              >
                <ArrowLeft size={14} /> Back to enquiries
              </button>
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {detailError}
              </p>
            </div>
          ) : detail ? (
            <div className="flex min-h-[620px] flex-col">
              <button
                type="button"
                onClick={() => selectEnquiry("")}
                className="inline-flex items-center gap-1.5 px-5 pt-4 text-xs font-medium text-muted md:hidden"
              >
                <ArrowLeft size={14} /> Back to enquiries
              </button>
              <MessageThread
                enquiry={detail}
                onSend={sendMessage}
                onAccept={() => void changeStatus("accept")}
                onDecline={() => {
                  setDeclineOpen(true);
                  setDeclineReason("");
                }}
                sending={sending}
                messageText={messageText}
                setMessageText={setMessageText}
                error={messageError || actionError}
              />
              {actionError && (
                <p role="alert" className="border-t border-red-100 bg-red-50 px-5 py-2 text-xs text-red-700">
                  {actionError}
                </p>
              )}
            </div>
          ) : (
            <DetailSkeleton />
          )}
        </div>
      </div>

      {declineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#15231F]/35 px-5 py-8">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="decline-title"
            className="w-full max-w-md rounded-3xl border border-white/80 bg-ivory p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Close the conversation
                </p>
                <h2 id="decline-title" className="mt-2 font-display text-2xl text-emerald">
                  Decline this enquiry?
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setDeclineOpen(false)}
                className="rounded-full p-2 text-muted hover:bg-white"
              >
                <X size={17} />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">
              A short note is optional and will be shared with the customer.
            </p>
            <textarea
              value={declineReason}
              onChange={(event) => setDeclineReason(event.target.value)}
              maxLength={500}
              rows={4}
              placeholder="Add an optional reason..."
              className="mt-5 w-full resize-none rounded-xl border border-[#E4E0D7] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
            />
            {actionError && <p role="alert" className="mt-2 text-xs text-red-700">{actionError}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeclineOpen(false)}
                className="rounded-xl border border-[#DED9CD] bg-white px-4 py-2.5 text-xs font-semibold text-ink"
              >
                Keep open
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void changeStatus("decline")}
                className="rounded-xl bg-[#8F3D34] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#783129] disabled:opacity-50"
              >
                {actionBusy ? "Declining..." : "Decline enquiry"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
