"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import {
  BadgeCheck,
  Clock3,
  Eye,
  Heart,
  LogOut,
  ShieldCheck
} from "lucide-react";
import AuthGuard from "../../components/AuthGuard";
import AdminReviewDrawer from "../../components/admin/AdminReviewDrawer";
import EventTypesPanel from "./EventTypesPanel";
import { apiRequest } from "../../lib/api";
import { formatCategoryLabel, formatINR, STATUS_META } from "../../lib/constants";

const FILTER_TABS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" }
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("pending");
  const [activeView, setActiveView] = useState("venues");
  const [venues, setVenues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetailId, setLoadingDetailId] = useState("");
  const [error, setError] = useState("");

  const loadVenues = useCallback(async (status) => {
    setLoading(true);
    setError("");
    try {
      const [venuesRes, catRes] = await Promise.all([
        apiRequest(`/admin/venues?status=${status}`),
        apiRequest("/categories")
      ]);
      setVenues(venuesRes.venues || []);
      setCategories(catRes.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVenues(statusFilter);
  }, [statusFilter, loadVenues]);

  async function openVenueDetail(venueId) {
    setError("");
    setLoadingDetailId(venueId);
    try {
      const res = await apiRequest(`/admin/venues/${venueId}`);
      setSelectedDetail({ venue: res.venue, halls: res.halls });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDetailId("");
    }
  }

  async function handleQuickVerifyOwner(ownerId) {
    setError("");
    try {
      const res = await apiRequest(`/admin/users/${ownerId}/verify`, {
        method: "PATCH",
        body: JSON.stringify({ isVerified: true })
      });
      handleOwnerVerified(res.user);
    } catch (err) {
      setError(err.message);
    }
  }

  function handleOwnerVerified(verifiedUser) {
    setVenues((prev) =>
      prev.map((venue) =>
        venue.owner && venue.owner._id === verifiedUser.id
          ? { ...venue, owner: { ...venue.owner, isVerified: verifiedUser.isVerified } }
          : venue
      )
    );
    setSelectedDetail((prev) =>
      prev && prev.venue?.owner?._id === verifiedUser.id
        ? {
            ...prev,
            venue: {
              ...prev.venue,
              owner: { ...prev.venue.owner, isVerified: verifiedUser.isVerified }
            }
          }
        : prev
    );
  }

  function handleVenueUpdated(updatedVenue) {
    setSelectedDetail((prev) => (prev ? { ...prev, venue: updatedVenue } : prev));
    loadVenues(statusFilter);
  }

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", { method: "POST", body: JSON.stringify({}) });
      router.replace("/login");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AuthGuard role="admin">
      <div className="min-h-screen bg-ivory text-ink">
        <header className="border-b border-[#E6E2D8] bg-ivory/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
            <Link
              href="/admin"
              className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.18em] text-emerald"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD8C8] bg-white text-gold">
                <Heart size={15} />
              </span>
              VENUEAPP
              <span className="rounded-full bg-[#F5F1E6] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.15em] text-gold">
                ADMIN
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-[#DFDBD0] bg-white px-4 py-2 text-xs font-medium text-ink transition hover:border-emerald"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
          <section className="flex flex-col justify-between gap-6 border-b border-[#E5E0D5] pb-8 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                Curation & Trust
              </p>
              <h1 className="mt-3 font-display text-4xl text-emerald sm:text-5xl">
                {activeView === "venues" ? "Venue review queue." : "Event type catalogue."}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
                {activeView === "venues"
                  ? "Verify venue owners, inspect halls and photography, and approve curated spaces for guests to discover."
                  : "Rename, reorder, and manage the event types guests use to find venues."}
              </p>
            </div>

            <div className="flex flex-col items-end gap-3">
              <div className="inline-flex rounded-2xl border border-[#E5E0D5] bg-white p-1">
                {[
                  { value: "venues", label: "Venue reviews" },
                  { value: "event-types", label: "Event types" }
                ].map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setActiveView(tab.value)}
                    className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                      activeView === tab.value ? "bg-emerald text-white" : "text-muted hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {activeView === "venues" && (
                <div className="inline-flex rounded-2xl border border-[#E5E0D5] bg-white p-1">
                  {FILTER_TABS.map((tab) => (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setStatusFilter(tab.value)}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                        statusFilter === tab.value
                          ? "bg-emerald text-white"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {activeView === "venues" && error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {activeView === "event-types" ? (
            <EventTypesPanel />
          ) : loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-2xl border border-[#E7E3D9] bg-white/70"
                />
              ))}
            </div>
          ) : venues.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C6] bg-white/70 px-6 py-16 text-center">
              <p className="font-display text-2xl text-ink">Nothing in this queue</p>
              <p className="mt-2 text-sm text-muted">
                There are no venues matching the &ldquo;{statusFilter}&rdquo; filter right now.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-[#E5E0D5] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#EFECE4] bg-[#FAF8F3] text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                      <th className="px-6 py-4">Venue</th>
                      <th className="px-5 py-4">Location</th>
                      <th className="px-5 py-4">Owner</th>
                      <th className="px-5 py-4">Spaces & Price</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EDE5] text-sm">
                    {venues.map((venue) => {
                      const statusMeta = STATUS_META[venue.status] || STATUS_META.pending;
                      const ownerVerified = Boolean(venue.owner?.isVerified);

                      return (
                        <tr key={venue._id} className="transition hover:bg-[#FCFBF8]">
                          <td className="px-6 py-4">
                            <p className="font-display text-lg text-ink">{venue.name}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {formatCategoryLabel(venue.category, categories)}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-xs text-muted">
                            <span className="font-medium text-ink">
                              {venue.city || "—"}, {venue.state || "—"}
                            </span>
                            <span className="mt-0.5 block">PIN {venue.pincode || "—"}</span>
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-xs font-semibold text-ink">
                              {venue.owner?.name || "—"}
                            </p>
                            <p className="text-[11px] text-muted">{venue.owner?.email}</p>
                            <div className="mt-1.5 flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  ownerVerified
                                    ? "border-[#BDD7C9] bg-[#E8F2EC] text-emerald"
                                    : "border-[#E3CFA4] bg-[#FBF4E4] text-[#8A6320]"
                                }`}
                              >
                                {ownerVerified ? <BadgeCheck size={11} /> : <Clock3 size={11} />}
                                {ownerVerified ? "Verified" : "Unverified"}
                              </span>
                              {!ownerVerified && venue.owner?._id && (
                                <button
                                  type="button"
                                  onClick={() => handleQuickVerifyOwner(venue.owner._id)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald underline underline-offset-2 hover:text-emerald-light"
                                >
                                  <ShieldCheck size={12} />
                                  Verify
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-xs">
                            <span className="font-semibold text-ink">
                              {venue.hallsCount || 0}{" "}
                              {(venue.hallsCount || 0) === 1 ? "hall" : "halls"}
                            </span>
                            <span className="mt-0.5 block text-emerald">
                              From {formatINR(venue.priceMin)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.classes}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              disabled={loadingDetailId === venue._id}
                              onClick={() => openVenueDetail(venue._id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald/25 bg-emerald-pale/60 px-3.5 py-2 text-xs font-semibold text-emerald transition hover:bg-emerald hover:text-white disabled:opacity-60"
                            >
                              <Eye size={14} />
                              {loadingDetailId === venue._id ? "Opening..." : "Inspect"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>

        <AnimatePresence>
          {selectedDetail && (
            <AdminReviewDrawer
              detail={selectedDetail}
              categories={categories}
              onClose={() => setSelectedDetail(null)}
              onVenueUpdated={handleVenueUpdated}
              onOwnerVerified={handleOwnerVerified}
            />
          )}
        </AnimatePresence>
      </div>
    </AuthGuard>
  );
}
