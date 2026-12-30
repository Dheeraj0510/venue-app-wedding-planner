"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CalendarDays,
  MapPin,
  MessageSquareHeart,
  Plus,
  Sparkles,
  Users
} from "lucide-react";
import OwnerShell from "../../components/owner/OwnerShell";
import { apiRequest } from "../../lib/api";
import { formatCategoryLabel, formatINR, STATUS_META } from "../../lib/constants";

function getCoverUrl(media = []) {
  const cover = media.find((item) => item.type === "image" && item.isCover);
  if (cover) return cover.url;
  const firstImage = media.find((item) => item.type === "image");
  return firstImage ? firstImage.url : null;
}

export default function OwnerDashboardPage() {
  const [venues, setVenues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [nextEnquiry, setNextEnquiry] = useState(null);
  const [enquiryError, setEnquiryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/venues/mine"), apiRequest("/categories")])
      .then(([venuesRes, categoriesRes]) => {
        if (!active) return;
        setVenues(venuesRes.venues || []);
        setCategories(categoriesRes.categories || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/owner/enquiries?status=new&limit=1")
      .then((result) => {
        if (active) setNextEnquiry(result.enquiries?.[0] || null);
      })
      .catch((err) => {
        if (active) setEnquiryError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <OwnerShell>
      {(user) => (
        <div className="space-y-12">
          <section className="flex flex-col justify-between gap-6 border-b border-[#E5E0D5] pb-10 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                Owner Studio
              </p>
              <h1 className="mt-3 font-display text-4xl leading-tight text-emerald sm:text-5xl">
                {user?.name ? `Welcome back, ${user.name.split(" ")[0]}.` : "Your celebration spaces."}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                Curate your halls, lawns, photography, and event packages. Submit drafts whenever
                every detail feels right.
              </p>
            </div>
            <Link
              href="/owner/venues/new"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-light"
            >
              <Plus size={17} />
              Add your venue
            </Link>
          </section>

          {user && !user.isVerified && (
            <div className="flex items-start gap-3.5 rounded-2xl border border-[#E5D4B0] bg-[#FBF6EA] px-5 py-4 text-sm text-[#6F5019]">
              <Sparkles size={18} className="mt-0.5 shrink-0 text-gold" />
              <div>
                <p className="font-medium text-ink">Account verification pending</p>
                <p className="mt-1 text-xs leading-5 text-[#6F5019]">
                  You can create and submit venues immediately. An administrator will verify your
                  owner profile before approving your first listing.
                </p>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {nextEnquiry && (
            <Link
              href={`/owner/enquiries?enquiryId=${nextEnquiry.id}`}
              className="group flex flex-col justify-between gap-5 rounded-3xl border border-[#D5DFD5] bg-gradient-to-br from-white to-[#EAF1E9] p-6 shadow-sm transition hover:shadow-card sm:flex-row sm:items-center sm:px-8"
            >
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
                  Your next enquiry
                </p>
                <h2 className="mt-2 font-display text-2xl text-emerald">
                  {nextEnquiry.customer?.name || "A couple"} is planning a {nextEnquiry.eventType}
                </h2>
                <p className="mt-2 text-sm text-muted">
                  {nextEnquiry.venue?.name} · {nextEnquiry.eventDate} · {nextEnquiry.guestCount} guests
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald px-5 py-3 text-xs font-semibold text-white transition group-hover:bg-emerald-light">
                Open conversation <ArrowUpRight size={15} />
              </span>
            </Link>
          )}
          {enquiryError && (
            <p role="alert" className="text-xs text-red-700">
              Could not load the next enquiry: {enquiryError}
            </p>
          )}

          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-ink">Your venues</h2>
              <span className="text-xs text-muted">
                {venues.length} {venues.length === 1 ? "listing" : "listings"}
              </span>
            </div>

            {loading ? (
              <div className="grid gap-6 md:grid-cols-2">
                {[0, 1].map((idx) => (
                  <div
                    key={idx}
                    className="h-72 animate-pulse rounded-3xl border border-[#E7E3D9] bg-white/70"
                  />
                ))}
              </div>
            ) : venues.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#D8D3C6] bg-white/70 px-6 py-16 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-pale text-emerald">
                  <Building2 size={22} />
                </div>
                <h3 className="mt-5 font-display text-2xl text-ink">No venues yet</h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
                  Begin with the name and character of your space. Your progress saves as a draft
                  after every step.
                </p>
                <Link
                  href="/owner/venues/new"
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-emerald px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-light"
                >
                  <Plus size={16} />
                  Add your venue
                </Link>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {venues.map((venue, index) => {
                  const coverUrl = getCoverUrl(venue.media);
                  const statusMeta = STATUS_META[venue.status] || STATUS_META.draft;
                  const canEdit = ["draft", "rejected", "approved"].includes(venue.status);

                  return (
                    <motion.article
                      key={venue._id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, delay: index * 0.05 }}
                      className="flex flex-col overflow-hidden rounded-3xl border border-[#E7E3D9] bg-white shadow-sm transition hover:shadow-card"
                    >
                      <div className="relative h-48 bg-[#EFECE3]">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={venue.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted">
                            <Building2 size={26} strokeWidth={1.5} className="text-gold" />
                            <span className="text-xs tracking-wide">No cover photo yet</span>
                          </div>
                        )}
                        <span
                          className={`absolute left-4 top-4 rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.classes}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                            {formatCategoryLabel(venue.category, categories)}
                          </p>
                          <h3 className="mt-1.5 font-display text-2xl text-ink">{venue.name}</h3>
                          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                            <MapPin size={13} className="shrink-0 text-emerald" />
                            {venue.city && venue.state
                              ? `${venue.city}, ${venue.state}`
                              : "Location not added yet"}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {(venue.suitableEventTypes || []).map((eventType) => (
                              <span
                                key={eventType.slug}
                                className="rounded-full border border-[#C7DBD0] bg-[#EEF5F1] px-2.5 py-1 text-[10px] font-medium text-emerald"
                              >
                                {eventType.name}
                              </span>
                            ))}
                            {(!venue.suitableEventTypes || venue.suitableEventTypes.length === 0) && (
                              <span className="text-[11px] text-muted">No event types selected</span>
                            )}
                          </div>

                          <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-[#FAF8F3] px-4 py-3 text-xs">
                            <div>
                              <span className="block text-[11px] text-muted">Spaces</span>
                              <span className="mt-0.5 block font-semibold text-ink">
                                {venue.hallsCount || 0}{" "}
                                {(venue.hallsCount || 0) === 1 ? "hall" : "halls"}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[11px] text-muted">Capacity</span>
                              <span className="mt-0.5 flex items-center gap-1 font-semibold text-ink">
                                <Users size={12} className="text-muted" />
                                {venue.maxCapacity ? `${venue.maxCapacity}` : "—"}
                              </span>
                            </div>
                            <div>
                              <span className="block text-[11px] text-muted">Starting</span>
                              <span className="mt-0.5 block font-semibold text-emerald">
                                {formatINR(venue.priceMin)}
                              </span>
                            </div>
                          </div>

                          {venue.status === "rejected" && venue.rejectionReason && (
                            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#EBCAC5] bg-[#FDF4F2] px-4 py-3 text-xs text-[#8D2F26]">
                              <AlertCircle size={15} className="mt-0.5 shrink-0" />
                              <div>
                                <p className="font-semibold">Reviewer feedback</p>
                                <p className="mt-0.5 leading-5">{venue.rejectionReason}</p>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-[#F0EDE5] pt-4">
                          <span className="text-[11px] text-muted">
                            Slug: <code className="text-ink">{venue.slug}</code>
                          </span>
                          {canEdit ? (
                            <Link
                              href={`/owner/venues/${venue._id}`}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald/25 bg-emerald-pale/60 px-4 py-2 text-xs font-semibold text-emerald transition hover:bg-emerald hover:text-white"
                            >
                              {venue.status === "draft"
                                ? "Continue draft"
                                : venue.status === "rejected"
                                  ? "Edit & resubmit"
                                  : "Edit listing"}
                              <ArrowUpRight size={14} />
                            </Link>
                          ) : (
                            <span className="text-xs font-medium text-muted">
                              Awaiting review
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-xl text-ink">Owner tools</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Link
                href="/owner/calendar"
                className="group rounded-2xl border border-[#E7E3D9] bg-white p-6 transition hover:border-emerald hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-pale text-emerald">
                    <CalendarDays size={18} />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-pale/70 px-3 py-1 text-[11px] font-semibold text-emerald">
                    Manage dates
                    <ArrowUpRight size={13} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg text-ink">Availability Calendar</h3>
                <p className="mt-1.5 text-xs leading-5 text-muted">
                  Block auspicious dates and manage full-day, morning, and evening slots per hall.
                </p>
              </Link>

              <Link
                href="/owner/enquiries"
                className="group rounded-2xl border border-[#E7E3D9] bg-white/75 p-6 transition hover:border-emerald hover:shadow-card"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF4E4] text-gold">
                    <MessageSquareHeart size={18} />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-pale/70 px-3 py-1 text-[11px] font-semibold text-emerald">
                    Open inbox <ArrowUpRight size={13} />
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg text-ink">Enquiries</h3>
                <p className="mt-1.5 text-xs leading-5 text-muted">
                  Reply to couples and manage conversations about your venues.
                </p>
              </Link>
            </div>
          </section>
        </div>
      )}
    </OwnerShell>
  );
}
