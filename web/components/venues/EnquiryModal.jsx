"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Clock, Send, X } from "lucide-react";
import { motion } from "framer-motion";
import { getCurrentUser } from "../../lib/api";
import { createCustomerEnquiry, getEventTypes } from "../../lib/venuesApi";

const SLOT_LABELS = {
  full: "Full day",
  day: "Day",
  evening: "Evening"
};

function formatDate(ymd) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export default function EnquiryModal({
  isOpen,
  onClose,
  venue,
  halls = [],
  selectedDate,
  selectedSlot,
  locationParams = {},
  defaultEventType = ""
}) {
  const [user, setUser] = useState(undefined);
  const [hallId, setHallId] = useState("");
  const [slot, setSlot] = useState(selectedSlot || "full");
  const [eventType, setEventType] = useState(defaultEventType || "wedding");
  const [guestCount, setGuestCount] = useState("250");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentEnquiry, setSentEnquiry] = useState(null);
  const [eventTypes, setEventTypes] = useState([]);

  useEffect(() => {
    setSlot(selectedSlot || "full");
  }, [selectedSlot]);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setSentEnquiry(null);
    document.body.style.overflow = "hidden";

    // Fetch event types from API
    getEventTypes(locationParams)
      .then((res) => {
        if (res.success && res.data?.eventTypes) {
          setEventTypes(res.data.eventTypes);
        }
      })
      .catch(() => {});

    getCurrentUser()
      .then((res) => setUser(res.user || null))
      .catch(() => setUser(null));

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, locationParams]);

  // Default event type from URL if available (e.g., /events/wedding -> wedding)
  useEffect(() => {
    if (!isOpen) return;
    // We could pass the default event type from the parent component
    // For now, the default is "wedding" but it could be enhanced
  }, [isOpen]);

  if (!isOpen || !venue) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!selectedDate) {
      setError("Please select an event date on the availability calendar first.");
      return;
    }

    const guestsNum = Number(guestCount);
    if (!Number.isInteger(guestsNum) || guestsNum < 1) {
      setError("Please enter a valid estimated guest count.");
      return;
    }
    if (!message.trim()) {
      setError("Please write a short note about your celebration.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        venueId: venue._id,
        ...(hallId ? { hallId } : {}),
        eventDate: selectedDate,
        slot,
        guestCount: guestsNum,
        eventType,
        ...(budget !== "" ? { budget: Number(budget) } : {}),
        message: message.trim()
      };
      const res = await createCustomerEnquiry(payload);
      setSentEnquiry(res.enquiry);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.2 }}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="enquiry-modal-title" className="font-display text-2xl text-emerald">
              Send free enquiry
            </h2>
            <p className="mt-1 text-xs text-muted">
              Sent directly to <strong>{venue.name}</strong>. Your contact details remain private.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-muted transition hover:bg-[#F0ECE3] hover:text-ink"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {selectedDate && (
          <div className="mt-4 rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-4 text-xs">
            <div className="flex items-center gap-2.5 text-ink">
              <Calendar size={16} className="text-emerald" />
              <span className="font-semibold">{formatDate(selectedDate)}</span>
            </div>
            <div className="mt-2 flex items-center gap-2.5 text-muted">
              <Clock size={15} className="text-gold" />
              <span>Slot: {SLOT_LABELS[slot] || slot}</span>
            </div>
          </div>
        )}

        {sentEnquiry ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-[#BDD7C9] bg-[#E8F2EC] p-5 text-center">
            <CheckCircle2 size={34} className="mx-auto text-emerald" />
            <h3 className="font-display text-xl text-emerald">Enquiry sent!</h3>
            <p className="text-xs leading-5 text-ink">
              The venue team has received your request for{" "}
              <strong>{formatDate(selectedDate)}</strong>. You can continue chatting in your
              enquiries inbox.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href="/customer/enquiries"
                className="rounded-xl bg-emerald px-5 py-3 text-xs font-semibold text-white hover:bg-emerald-light"
              >
                View my enquiries
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-medium text-muted hover:text-ink"
              >
                Close
              </button>
            </div>
          </div>
        ) : user === undefined ? (
          <p className="py-10 text-center text-xs text-muted">Checking account...</p>
        ) : !user || user.role !== "customer" ? (
          <div className="mt-6 space-y-4 rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-5 text-center">
            <p className="font-display text-lg text-ink">Sign in as a customer to enquire</p>
            <p className="text-xs leading-5 text-muted">
              {user
                ? `You are currently signed in as ${user.role}. Please sign in with a customer account to send booking enquiries.`
                : "Create a free customer account or sign in to message venue owners directly."}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <Link
                href="/login"
                className="rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-xs font-semibold text-ink hover:border-emerald"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-light"
              >
                Create account
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {halls.length > 0 && (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Preferred hall / space <span className="font-normal text-muted">(optional)</span>
                </span>
                <select
                  value={hallId}
                  onChange={(e) => setHallId(e.target.value)}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
                >
                  <option value="">Any available space</option>
                  {halls.map((h) => (
                    <option key={h._id} value={h._id}>
                      {h.name} (up to {h.capacity} guests)
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">Event type</span>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald"
                >
                  {eventTypes.length > 0 ? (
                    eventTypes.map((et) => (
                      <option key={et.slug} value={et.slug}>
                        {et.name}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="wedding">Wedding</option>
                      <option value="reception">Reception</option>
                      <option value="engagement">Engagement</option>
                      <option value="other">Other celebration</option>
                    </>
                  )}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">Time slot</span>
                <select
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald"
                >
                  <option value="full">Full day</option>
                  <option value="day">Day</option>
                  <option value="evening">Evening</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Estimated guests *
                </span>
                <input
                  type="number"
                  min={1}
                  required
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Budget (INR) <span className="font-normal text-muted">(opt.)</span>
                </span>
                <input
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="250000"
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">
                Message to venue *
              </span>
              <textarea
                rows={3}
                required
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your ceremony timings, catering preferences, or questions..."
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-light disabled:opacity-60"
            >
              <Send size={15} />
              {busy ? "Sending enquiry..." : "Send enquiry"}
            </button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
