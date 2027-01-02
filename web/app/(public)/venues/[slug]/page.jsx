"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  MapPin,
  Scale,
  Share2,
  Users,
  Wind
} from "lucide-react";
import { motion } from "framer-motion";
import Image from "next/image";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import AvailabilityCalendar from "@/components/venues/AvailabilityCalendar";
import SlotSelector from "@/components/venues/SlotSelector";
import EnquiryModal from "@/components/venues/EnquiryModal";
import { EventChips } from "@/components/venues/EventChips";
import { getVenueBySlug } from "@/lib/venuesApi";
import { formatCategoryLabel, formatINR, PRICE_TYPES } from "@/lib/constants";
import { useShortlist } from "@/lib/shortlist";

const SLOT_LABELS = {
  full: "Full day",
  day: "Day",
  evening: "Evening"
};

function formatDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export default function VenueDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const slug = params.slug;

  const { isSaved, isCompared, toggleSave, toggleCompare } = useShortlist();

  // Extract location params from URL for event type API
  const locationParams = {
    city: searchParams.get("city") || "",
    lat: searchParams.get("lat") || null,
    lng: searchParams.get("lng") || null,
    radiusKm: searchParams.get("radiusKm") || null
  };

  // Default event type from URL (e.g., from /events/wedding link)
  const defaultEventType = searchParams.get("eventType") || "";

  const [venue, setVenue] = useState(null);
  const [halls, setHalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState(searchParams.get("date") || "");
  const [selectedDayInfo, setSelectedDayInfo] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(searchParams.get("slot") || "");
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getVenueBySlug(slug)
      .then((res) => {
        if (!active) return;
        setVenue(res.venue);
        setHalls(res.halls || []);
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
  }, [slug]);

  function handleDateSelect(ymd, dayInfo) {
    setSelectedDate(ymd);
    setSelectedDayInfo(dayInfo);
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("date", ymd);
    if (selectedSlot && dayInfo && !dayInfo[selectedSlot]) {
      nextParams.delete("slot");
      setSelectedSlot("");
    }
    router.replace(`/venues/${slug}?${nextParams.toString()}`, { scroll: false });
  }

  function handleSlotSelect(slot) {
    setSelectedSlot(slot);
    const nextParams = new URLSearchParams(searchParams.toString());
    if (slot) nextParams.set("slot", slot);
    else nextParams.delete("slot");
    router.replace(`/venues/${slug}?${nextParams.toString()}`, { scroll: false });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory">
        <PublicNavbar />
        <div className="mx-auto max-w-6xl space-y-6 px-5 py-10 sm:px-8">
          <div className="h-96 animate-pulse rounded-3xl bg-white/80" />
          <div className="grid gap-6 md:grid-cols-3">
            <div className="h-64 animate-pulse rounded-2xl bg-white/75 md:col-span-2" />
            <div className="h-64 animate-pulse rounded-2xl bg-white/75" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !venue) {
    return (
      <div className="min-h-screen bg-ivory">
        <PublicNavbar />
        <main className="mx-auto flex max-w-lg flex-col items-center justify-center px-6 py-24 text-center">
          <h1 className="font-display text-4xl text-emerald">Venue not found</h1>
          <p className="mt-3 text-sm text-muted">
            The venue you&apos;re looking for doesn&apos;t exist or isn&apos;t live yet.
          </p>
          <Link
            href="/search"
            className="mt-6 rounded-xl bg-emerald px-5 py-3 text-xs font-semibold text-white"
          >
            Browse approved venues
          </Link>
        </main>
      </div>
    );
  }

  const images = (venue.media || []).filter((item) => item.type === "image");
  const gallery =
    images.length > 0
      ? images.map((item) => item.url)
      : ["https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80"];

  const saved = isSaved(venue.slug);
  const compared = isCompared(venue.slug);

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link href="/search" className="text-xs font-semibold text-muted hover:text-emerald">
            &larr; Back to search
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSave(venue)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                saved
                  ? "border-gold bg-[#FBF4E4] text-[#7C5616]"
                  : "border-[#DFDBD0] bg-white text-ink hover:border-gold"
              }`}
            >
              <Heart size={14} className={saved ? "fill-gold text-gold" : ""} />
              {saved ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(venue)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                compared
                  ? "border-emerald bg-emerald text-white"
                  : "border-[#DFDBD0] bg-white text-ink hover:border-emerald"
              }`}
            >
              <Scale size={14} />
              {compared ? "In compare" : "Compare"}
            </button>
          </div>
        </div>

        {/* Gallery */}
        <div className="relative overflow-hidden rounded-3xl border border-[#E5E0D5] bg-white">
          <div className="relative aspect-[16/9] max-h-[500px] w-full bg-[#EFECE3]">
            <Image
              src={gallery[currentImageIndex]}
              alt={`${venue.name} photo ${currentImageIndex + 1}`}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 shadow-lg transition hover:bg-white"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentImageIndex((prev) => (prev + 1) % gallery.length)}
                  aria-label="Next photo"
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 shadow-lg transition hover:bg-white"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto bg-white p-3">
              {gallery.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setCurrentImageIndex(idx)}
                  className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    idx === currentImageIndex ? "border-emerald" : "border-transparent opacity-70"
                  }`}
                >
                  <Image src={url} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          {/* Left details column */}
          <div className="space-y-8 lg:col-span-2">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="font-semibold uppercase tracking-[0.18em] text-gold">
                  {formatCategoryLabel(venue.category)}
                </span>
                {venue.owner?.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-pale px-2.5 py-0.5 font-semibold text-emerald">
                    <BadgeCheck size={12} /> Verified owner
                  </span>
                )}
              </div>
              <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
                {venue.name}
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                <MapPin size={15} className="shrink-0 text-emerald" />
                {venue.address ? `${venue.address}, ` : ""}
                {venue.city}, {venue.state} {venue.pincode ? `— ${venue.pincode}` : ""}
              </p>
              {venue.suitableEvents && venue.suitableEvents.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <EventChips suitableEvents={venue.suitableEvents} maxChips={5} showMore={true} />
                </div>
              )}
              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-ink/85">
                {venue.description}
              </p>
            </div>

            {venue.amenities?.length > 0 && (
              <section className="rounded-2xl border border-[#E5E0D5] bg-white p-6">
                <h2 className="font-display text-xl text-ink">Amenities & comforts</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {venue.amenities.map((amenity) => (
                    <span
                      key={amenity}
                      className="rounded-full border border-[#DFDBD0] bg-[#FAF8F3] px-3.5 py-1.5 text-xs font-medium text-ink"
                    >
                      {amenity}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {halls.length > 0 && (
              <section className="rounded-2xl border border-[#E5E0D5] bg-white p-6">
                <h2 className="font-display text-xl text-ink">Halls & lawns ({halls.length})</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {halls.map((hall) => (
                    <div
                      key={hall._id}
                      className="rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-ink">{hall.name}</h3>
                        <span className="font-display text-base text-emerald">
                          {formatINR(hall.price)}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} /> {hall.capacity} guests
                        </span>
                        <span className="capitalize">{hall.type}</span>
                        {hall.isAC && (
                          <span className="inline-flex items-center gap-1 text-emerald">
                            <Wind size={12} /> AC
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {venue.packages?.length > 0 && (
              <section className="rounded-2xl border border-[#E5E0D5] bg-white p-6">
                <h2 className="font-display text-xl text-ink">Packages</h2>
                <div className="mt-4 space-y-3">
                  {venue.packages.map((pkg, idx) => (
                    <div
                      key={`${pkg.name}-${idx}`}
                      className="rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-ink">{pkg.name}</h3>
                        <span className="font-display text-lg text-emerald">
                          {formatINR(pkg.price)}{" "}
                          <span className="font-sans text-xs text-muted">
                            ({PRICE_TYPES.find((p) => p.value === pkg.priceType)?.label || pkg.priceType})
                          </span>
                        </span>
                      </div>
                      {pkg.inclusions?.length > 0 && (
                        <p className="mt-2 text-xs text-muted">
                          Includes: {pkg.inclusions.join(" · ")}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-4">
              <div>
                <h2 className="font-display text-2xl text-ink">Check live availability</h2>
                <p className="mt-1 text-xs text-muted">
                  Pick a date below to inspect daytime and evening slots before sending an enquiry.
                </p>
              </div>

              <AvailabilityCalendar
                slug={venue.slug}
                selectedDate={selectedDate}
                selectedSlot={selectedSlot}
                onDateSelect={handleDateSelect}
                onSlotSelect={handleSlotSelect}
              />

              {selectedDate && selectedDayInfo && (
                <SlotSelector
                  dayInfo={selectedDayInfo}
                  selectedSlot={selectedSlot}
                  onSlotSelect={handleSlotSelect}
                />
              )}
            </section>

            {(venue.terms || venue.cancellationPolicy) && (
              <section className="rounded-2xl border border-[#E5E0D5] bg-white p-6 space-y-4">
                {venue.terms && (
                  <div>
                    <h2 className="font-display text-lg text-ink">Terms & house rules</h2>
                    <p className="mt-2 whitespace-pre-line text-xs leading-6 text-muted">
                      {venue.terms}
                    </p>
                  </div>
                )}
                {venue.cancellationPolicy && (
                  <div className="border-t border-[#EFECE4] pt-4">
                    <h2 className="font-display text-lg text-ink">Cancellation policy</h2>
                    <p className="mt-2 whitespace-pre-line text-xs leading-6 text-muted">
                      {venue.cancellationPolicy}
                    </p>
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Sticky Booking Card */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="sticky top-24 space-y-4"
            >
              <div className="rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-card">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-muted">Starting from</span>
                  <p className="font-display text-3xl text-emerald">
                    {typeof venue.priceMin === "number" ? formatINR(venue.priceMin) : "On request"}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-5 text-muted">
                  Direct booking request with zero platform fees. Owner replies with tailored pricing.
                </p>

                {selectedDate && (
                  <div className="mt-4 rounded-2xl border border-emerald/20 bg-emerald-pale/50 p-4 text-xs">
                    <p className="font-semibold uppercase tracking-[0.14em] text-emerald">
                      Selected date
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 font-medium text-ink">
                      <Calendar size={14} className="text-emerald" />
                      {formatDate(selectedDate)}
                    </p>
                    {selectedSlot && (
                      <p className="mt-1 flex items-center gap-2 font-medium text-ink">
                        <Clock size={14} className="text-gold" />
                        {SLOT_LABELS[selectedSlot]}
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={!selectedDate}
                  onClick={() => setIsEnquiryOpen(true)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-light disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Calendar size={16} />
                  {selectedDate ? "Send free enquiry" : "Select a date on calendar"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({ title: venue.name, url: window.location.href }).catch(() => {});
                    } else if (navigator.clipboard) {
                      navigator.clipboard.writeText(window.location.href);
                    }
                  }}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFDBD0] bg-white px-5 py-3 text-xs font-semibold text-ink transition hover:border-emerald"
                >
                  <Share2 size={14} />
                  Share venue
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </main>

      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        venue={venue}
        halls={halls}
        selectedDate={selectedDate}
        selectedSlot={selectedSlot}
        locationParams={locationParams}
        defaultEventType={defaultEventType}
      />

      <PublicFooter />
    </div>
  );
}
