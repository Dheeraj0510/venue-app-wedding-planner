"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  CheckCircle2,
  Clock3,
  MapPin,
  ShieldCheck,
  Wind,
  X,
  XCircle
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import {
  formatCategoryLabel,
  formatINR,
  PRICE_TYPES,
  STATUS_META
} from "../../lib/constants";

export default function AdminReviewDrawer({
  detail,
  categories,
  onClose,
  onVenueUpdated,
  onOwnerVerified
}) {
  const [reason, setReason] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState("");

  if (!detail?.venue) return null;

  const { venue, halls = [] } = detail;
  const owner = venue.owner;
  const statusMeta = STATUS_META[venue.status] || STATUS_META.pending;
  const coords = venue.location?.coordinates;

  async function handleVerifyOwner() {
    if (!owner?._id) return;
    setError("");
    setBusyAction("verify");
    try {
      const res = await apiRequest(`/admin/users/${owner._id}/verify`, {
        method: "PATCH",
        body: JSON.stringify({ isVerified: true })
      });
      onOwnerVerified(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleApprove() {
    setError("");
    setBusyAction("approve");
    try {
      const res = await apiRequest(`/admin/venues/${venue._id}/approve`, {
        method: "PATCH",
        body: JSON.stringify({})
      });
      onVenueUpdated(res.venue);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleReject(event) {
    event.preventDefault();
    setError("");
    if (reason.trim().length < 3) {
      setError("Please enter a clear rejection reason (at least 3 characters).");
      return;
    }

    setBusyAction("reject");
    try {
      const res = await apiRequest(`/admin/venues/${venue._id}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ reason: reason.trim() })
      });
      setReason("");
      setRejectOpen(false);
      onVenueUpdated(res.venue);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/35 backdrop-blur-xs">
      <motion.aside
        initial={{ opacity: 0, x: 32 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 32 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="flex h-full w-full max-w-2xl flex-col bg-ivory shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E0D5] bg-white px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.classes}`}
              >
                {statusMeta.label}
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
                {formatCategoryLabel(venue.category, categories)}
              </span>
            </div>
            <h2 className="mt-2 font-display text-2xl text-emerald sm:text-3xl">
              {venue.name}
            </h2>
            <p className="mt-1 text-xs text-muted">
              Slug: <code className="text-ink">{venue.slug}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail view"
            className="rounded-full border border-[#E5E0D5] p-2 text-muted transition hover:border-emerald hover:text-emerald"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {/* Owner Verification Card */}
          <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Venue Owner
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-ink">
                    {owner?.name || "Unknown owner"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      owner?.isVerified
                        ? "border-[#BDD7C9] bg-[#E8F2EC] text-emerald"
                        : "border-[#E3CFA4] bg-[#FBF4E4] text-[#8A6320]"
                    }`}
                  >
                    {owner?.isVerified ? <BadgeCheck size={12} /> : <Clock3 size={12} />}
                    {owner?.isVerified ? "Verified owner" : "Unverified owner"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {owner?.email}
                  {owner?.phone ? ` · ${owner.phone}` : ""}
                </p>
              </div>

              {owner && !owner.isVerified && (
                <button
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={handleVerifyOwner}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald bg-emerald-pale/70 px-4 py-2 text-xs font-semibold text-emerald transition hover:bg-emerald hover:text-white disabled:opacity-60"
                >
                  <ShieldCheck size={15} />
                  {busyAction === "verify" ? "Verifying..." : "Verify owner"}
                </button>
              )}
            </div>
          </section>

          {/* Media Gallery */}
          {venue.media?.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-display text-lg text-ink">
                Media ({venue.media.length})
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {venue.media.map((item, idx) => (
                  <div
                    key={item.publicId || idx}
                    className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#EFECE3]"
                  >
                    {item.type === "video" ? (
                      <video src={item.url} controls className="h-full w-full object-cover" />
                    ) : (
                      <img
                        src={item.url}
                        alt={`${venue.name} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    )}
                    {item.isCover && (
                      <span className="absolute left-2 top-2 rounded-full bg-emerald px-2 py-0.5 text-[10px] font-semibold text-white">
                        Cover
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Description & Location */}
          <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5 space-y-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                Editorial Overview
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink">
                {venue.description || "No description provided."}
              </p>
            </div>

            <div className="border-t border-[#F0EDE5] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                Location & Setting
              </p>
              <p className="mt-2 flex items-start gap-2 text-sm text-ink">
                <MapPin size={15} className="mt-0.5 shrink-0 text-emerald" />
                <span>
                  {venue.address}, {venue.city}, {venue.state} — {venue.pincode}
                </span>
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Coordinates:{" "}
                {Array.isArray(coords) && coords.length === 2
                  ? `${coords[1]}° N, ${coords[0]}° E (GeoJSON [${coords[0]}, ${coords[1]}])`
                  : "Not provided"}{" "}
                &middot; Setting: <strong className="capitalize text-ink">{venue.indoorOutdoor || "—"}</strong>{" "}
                &middot; Max capacity: <strong className="text-ink">{venue.maxCapacity || "—"}</strong>
              </p>
            </div>

            {venue.amenities?.length > 0 && (
              <div className="border-t border-[#F0EDE5] pt-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Amenities
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {venue.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-full bg-[#F5F2EA] px-3 py-1 text-xs text-ink"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Halls */}
          <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-ink">Halls & lawns ({halls.length})</h3>
              <span className="text-xs font-semibold text-emerald">
                Starting {formatINR(venue.priceMin)}
              </span>
            </div>
            <div className="mt-3 space-y-2.5">
              {halls.map((hall) => (
                <div
                  key={hall._id}
                  className="flex items-center justify-between rounded-xl bg-[#FAF8F3] px-4 py-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-ink">{hall.name}</span>
                    <span className="ml-2 capitalize text-muted">({hall.type})</span>
                    {hall.isAC && (
                      <span className="ml-2 inline-flex items-center gap-0.5 text-emerald">
                        <Wind size={11} /> AC
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-emerald">{formatINR(hall.price)}</span>
                    <span className="ml-2 text-muted">{hall.capacity} guests</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Packages & Policies */}
          <section className="rounded-2xl border border-[#E5E0D5] bg-white p-5 space-y-4">
            {venue.packages?.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Packages
                </p>
                <div className="mt-2 space-y-2">
                  {venue.packages.map((pkg, idx) => (
                    <div key={idx} className="rounded-xl bg-[#FAF8F3] px-4 py-3 text-xs">
                      <div className="flex justify-between font-semibold text-ink">
                        <span>{pkg.name}</span>
                        <span className="text-emerald">
                          {formatINR(pkg.price)} (
                          {PRICE_TYPES.find((pt) => pt.value === pkg.priceType)?.label ||
                            pkg.priceType}
                          )
                        </span>
                      </div>
                      {pkg.inclusions?.length > 0 && (
                        <p className="mt-1 text-muted">{pkg.inclusions.join(" · ")}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                Terms & house rules
              </p>
              <p className="mt-1.5 whitespace-pre-line text-xs leading-5 text-ink">
                {venue.terms || "Not provided."}
              </p>
            </div>

            {venue.cancellationPolicy && (
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                  Cancellation policy
                </p>
                <p className="mt-1.5 whitespace-pre-line text-xs leading-5 text-ink">
                  {venue.cancellationPolicy}
                </p>
              </div>
            )}
          </section>

          {venue.status === "rejected" && venue.rejectionReason && (
            <section className="rounded-2xl border border-[#EBCAC5] bg-[#FDF4F2] p-4 text-xs text-[#8D2F26]">
              <p className="font-semibold">Recorded rejection reason</p>
              <p className="mt-1 leading-5">{venue.rejectionReason}</p>
            </section>
          )}
        </div>

        {/* Sticky Moderation Footer */}
        <div className="border-t border-[#E5E0D5] bg-white px-6 py-5">
          {error && (
            <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {error}
            </p>
          )}

          {venue.status === "pending" ? (
            <div className="space-y-4">
              {!owner?.isVerified && (
                <p className="text-xs text-[#8A6320]">
                  Verify the venue owner above before approving this listing.
                </p>
              )}

              {rejectOpen && (
                <form onSubmit={handleReject} className="space-y-3 rounded-2xl bg-[#FDF7F6] p-4">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-[#8D2F26]">
                      Reason for rejection (shared with the owner)
                    </span>
                    <textarea
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Explain what needs to be updated before approval..."
                      className="w-full rounded-xl border border-[#E6C3BE] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#9A342B]"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={busyAction !== ""}
                      className="rounded-xl bg-[#9A342B] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#7D2820] disabled:opacity-60"
                    >
                      {busyAction === "reject" ? "Rejecting..." : "Confirm rejection"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectOpen(false);
                        setError("");
                      }}
                      className="rounded-xl px-3 py-2 text-xs text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3">
                {!rejectOpen && (
                  <button
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => setRejectOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6C3BE] bg-white px-4 py-2.5 text-xs font-semibold text-[#9A342B] transition hover:bg-[#FDF1EF]"
                  >
                    <XCircle size={15} />
                    Reject
                  </button>
                )}

                <button
                  type="button"
                  disabled={!owner?.isVerified || busyAction !== ""}
                  onClick={handleApprove}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-light disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <CheckCircle2 size={15} />
                  {busyAction === "approve" ? "Approving..." : "Approve venue"}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-muted">
              <span>This venue is currently {statusMeta.label.toLowerCase()}.</span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DFDBD0] px-4 py-2 font-semibold text-ink hover:border-emerald"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </motion.aside>
    </div>
  );
}
