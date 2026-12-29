"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MessageSquare, Send, Users } from "lucide-react";
import AuthGuard from "@/components/AuthGuard";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import { apiRequest } from "@/lib/api";

export default function CustomerEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/enquiries/mine");
      setEnquiries(res.enquiries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  async function openThread(id) {
    setError("");
    try {
      const res = await apiRequest(`/enquiries/mine/${id}`);
      setSelected(res.enquiry);
      await apiRequest(`/enquiries/${id}/read`, { method: "POST", body: JSON.stringify({}) }).catch(() => {});
    } catch (err) {
      setError(err.message);
    }
  }

  async function sendReply(event) {
    event.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await apiRequest(`/enquiries/${selected.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: replyText.trim() })
      });
      setSelected(res.enquiry);
      setReplyText("");
      loadList();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <AuthGuard role="customer">
      <div className="min-h-screen bg-ivory text-ink">
        <PublicNavbar />

        <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D5] pb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Your requests
              </p>
              <h1 className="mt-2 font-display text-4xl text-emerald">My Enquiries</h1>
            </div>
            <Link
              href="/search"
              className="rounded-xl bg-emerald px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-light"
            >
              Browse more venues
            </Link>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-xs text-red-700">
              {error}
            </p>
          )}

          {loading ? (
            <div className="h-64 animate-pulse rounded-3xl bg-white/80" />
          ) : enquiries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C6] bg-white/75 p-14 text-center">
              <MessageSquare className="mx-auto h-10 w-10 text-muted/60" />
              <p className="mt-4 font-display text-2xl text-ink">No enquiries sent yet</p>
              <p className="mt-2 text-xs text-muted">
                Pick a venue and select an event date to request pricing directly from the owner.
              </p>
              <Link
                href="/search"
                className="mt-6 inline-block rounded-xl bg-emerald px-5 py-3 text-xs font-semibold text-white"
              >
                Explore venues
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-5">
              <div className="space-y-3 lg:col-span-2">
                {enquiries.map((enq) => (
                  <button
                    key={enq.id}
                    type="button"
                    onClick={() => openThread(enq.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      selected?.id === enq.id
                        ? "border-emerald bg-white shadow-sm"
                        : "border-[#E5E0D5] bg-white/80 hover:border-emerald/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg text-ink">
                        {enq.venue?.name || "Venue"}
                      </span>
                      <span className="rounded-full bg-[#F4F1E8] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald">
                        {enq.status}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} /> {enq.eventDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={12} /> {enq.guestCount} guests
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-3xl border border-[#E5E0D5] bg-white p-6 lg:col-span-3">
                {!selected ? (
                  <p className="py-16 text-center text-sm text-muted">
                    Select an enquiry to view messages and owner replies.
                  </p>
                ) : (
                  <div className="flex h-full flex-col justify-between space-y-5">
                    <div className="border-b border-[#EFECE4] pb-4">
                      <h2 className="font-display text-2xl text-emerald">
                        {selected.venue?.name}
                      </h2>
                      <p className="mt-1 text-xs text-muted">
                        {selected.eventDate} &middot; {selected.slot} &middot; {selected.guestCount}{" "}
                        guests
                      </p>
                    </div>

                    <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
                      {(selected.messages || []).map((msg, idx) => (
                        <div
                          key={idx}
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-5 ${
                            msg.sender === "customer"
                              ? "ml-auto bg-emerald text-white"
                              : "bg-[#FAF6EF] text-ink"
                          }`}
                        >
                          <p className="mb-1 text-[10px] font-semibold uppercase opacity-75">
                            {msg.sender === "customer" ? "You" : "Venue owner"}
                          </p>
                          <p>{msg.text}</p>
                        </div>
                      ))}
                    </div>

                    {["new", "contacted", "accepted"].includes(selected.status) && (
                      <form onSubmit={sendReply} className="flex gap-2 border-t border-[#EFECE4] pt-4">
                        <input
                          type="text"
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Write a reply..."
                          className="flex-1 rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
                        />
                        <button
                          type="submit"
                          disabled={sending}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-light disabled:opacity-60"
                        >
                          <Send size={14} /> Send
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        <PublicFooter />
      </div>
    </AuthGuard>
  );
}
