"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  Plus,
  Send
} from "lucide-react";
import OwnerShell from "./OwnerShell";
import LocationPicker from "./LocationPicker";
import StepHalls from "./StepHalls";
import StepMedia from "./StepMedia";
import StepPackagesTerms from "./StepPackagesTerms";
import { apiRequest } from "../../lib/api";
import {
  AMENITY_OPTIONS,
  formatCategoryLabel,
  formatINR,
  STATUS_META
} from "../../lib/constants";

const STEPS = [
  { id: 1, title: "Basics", subtitle: "Name, category & story" },
  { id: 2, title: "Location", subtitle: "Address, PIN & coordinates" },
  { id: 3, title: "Capacity & Halls", subtitle: "Spaces & guest limits" },
  { id: 4, title: "Amenities", subtitle: "Event types, indoor/outdoor & comforts" },
  { id: 5, title: "Photos & Videos", subtitle: "Gallery & cover photo" },
  { id: 6, title: "Packages & Terms", subtitle: "Pricing & house rules" },
  { id: 7, title: "Review & Submit", subtitle: "Final readiness check" }
];

const INITIAL_FORM = {
  name: "",
  category: "",
  description: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  maxCapacity: "",
  indoorOutdoor: "both",
  amenities: [],
  suitableEvents: [],
  packages: [],
  terms: "",
  cancellationPolicy: ""
};

export default function VenueWizard({ initialVenueId = null }) {
  const router = useRouter();
  const [venueId, setVenueId] = useState(initialVenueId);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL_FORM);
  const [halls, setHalls] = useState([]);
  const [media, setMedia] = useState([]);
  const [venueMeta, setVenueMeta] = useState({
    status: "draft",
    slug: "",
    priceMin: undefined,
    rejectionReason: ""
  });
  const [categories, setCategories] = useState([]);
  const [eventTypes, setEventTypes] = useState([]);
  const [customAmenity, setCustomAmenity] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [loading, setLoading] = useState(Boolean(initialVenueId));
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const catRes = await apiRequest("/categories");
        if (!active) return;
        const cats = catRes.categories || [];
        setCategories(cats);
        const eventTypeRes = await apiRequest("/event-types");
        if (!active) return;
        const activeEventTypes = eventTypeRes.data?.eventTypes || [];
        setEventTypes(activeEventTypes);

        if (initialVenueId) {
          const venueRes = await apiRequest(`/venues/mine/${initialVenueId}`);
          if (!active) return;
          const v = venueRes.venue;
          const coords = v.location?.coordinates;

          setForm({
            name: v.name || "",
            category: v.category || (cats[0]?.slug ?? ""),
            description: v.description || "",
            address: v.address || "",
            city: v.city || "",
            state: v.state || "",
            pincode: v.pincode || "",
            longitude: Array.isArray(coords) && coords.length === 2 ? String(coords[0]) : "",
            latitude: Array.isArray(coords) && coords.length === 2 ? String(coords[1]) : "",
            maxCapacity: v.maxCapacity ? String(v.maxCapacity) : "",
            indoorOutdoor: v.indoorOutdoor || "both",
            amenities: v.amenities || [],
            suitableEvents: (v.suitableEvents || []).filter((slug) =>
              activeEventTypes.some((eventType) => eventType.slug === slug)
            ),
            packages: v.packages || [],
            terms: v.terms || "",
            cancellationPolicy: v.cancellationPolicy || ""
          });
          setHalls(venueRes.halls || []);
          setMedia(v.media || []);
          setVenueMeta({
            status: v.status,
            slug: v.slug,
            priceMin: v.priceMin,
            rejectionReason: v.rejectionReason || ""
          });
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, category: prev.category || cats[0].slug }));
        }
      } catch (err) {
        if (active) setBannerError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [initialVenueId]);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function syncVenueFromServer(venue) {
    if (!venue) return;
    setVenueMeta({
      status: venue.status,
      slug: venue.slug,
      priceMin: venue.priceMin,
      rejectionReason: venue.rejectionReason || ""
    });
  }

  function validateCurrentStep(targetStep) {
    const errors = {};

    if (targetStep === 1) {
      if (!form.name.trim() || form.name.trim().length < 2) {
        errors.name = "Please enter a venue name (at least 2 characters).";
      }
      if (!form.category.trim()) {
        errors.category = "Please choose a venue category.";
      }
      if (!form.description.trim()) {
        errors.description = "Please add a short editorial description of your venue.";
      }
    }

    if (targetStep === 2) {
      if (!form.address.trim()) errors.address = "Street address is required.";
      if (!form.city.trim()) errors.city = "City is required.";
      if (!form.state.trim()) errors.state = "State is required.";
      if (!/^\d{6}$/.test(form.pincode.trim())) {
        errors.pincode = "PIN code must be exactly 6 digits.";
      }
      const lat = Number(form.latitude);
      const lng = Number(form.longitude);
      if (form.latitude === "" || !Number.isFinite(lat) || lat < -90 || lat > 90) {
        errors.latitude = "Latitude must be between -90 and 90.";
      }
      if (form.longitude === "" || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        errors.longitude = "Longitude must be between -180 and 180.";
      }
    }

    if (targetStep === 3) {
      if (form.maxCapacity !== "") {
        const cap = Number(form.maxCapacity);
        if (!Number.isInteger(cap) || cap < 1) {
          errors.maxCapacity = "Maximum capacity must be a whole number of at least 1.";
        }
      }
    }

    if (targetStep === 4 && form.suitableEvents.length === 0) {
      errors.suitableEvents = "Choose at least one event type this venue can host.";
    }

    if (targetStep === 6) {
      if (!form.terms.trim()) {
        errors.terms = "Please add your venue terms and house rules before continuing.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function buildPayloadForStep(currentStep) {
    if (currentStep === 1) {
      return {
        name: form.name.trim(),
        category: form.category.trim(),
        description: form.description.trim()
      };
    }

    if (currentStep === 2) {
      return {
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        coordinates: [Number(form.longitude), Number(form.latitude)]
      };
    }

    if (currentStep === 3) {
      return form.maxCapacity !== "" ? { maxCapacity: Number(form.maxCapacity) } : {};
    }

    if (currentStep === 4) {
      return {
        indoorOutdoor: form.indoorOutdoor,
        amenities: form.amenities,
        suitableEvents: form.suitableEvents
      };
    }

    if (currentStep === 6) {
      return {
        packages: form.packages,
        terms: form.terms.trim(),
        cancellationPolicy: form.cancellationPolicy.trim() || undefined
      };
    }

    return {};
  }

  async function persistStep(currentStep) {
    const payload = buildPayloadForStep(currentStep);

    if (!venueId) {
      const res = await apiRequest("/venues", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setVenueId(res.venue._id);
      syncVenueFromServer(res.venue);
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", `/owner/venues/${res.venue._id}`);
      }
      return res.venue;
    }

    if (Object.keys(payload).length === 0) {
      return null;
    }

    const res = await apiRequest(`/venues/${venueId}`, {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
    syncVenueFromServer(res.venue);
    return res.venue;
  }

  async function handleNext() {
    setBannerError("");
    setSaveNotice("");

    if (!validateCurrentStep(step)) {
      return;
    }

    setSaving(true);
    try {
      await persistStep(step);
      setSaveNotice("Draft saved");
      setStep((prev) => Math.min(7, prev + 1));
    } catch (err) {
      setBannerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAndExit() {
    setBannerError("");
    if (step === 1 && (!form.name.trim() || !form.category.trim())) {
      validateCurrentStep(1);
      return;
    }

    if (step === 2 && !validateCurrentStep(2)) {
      return;
    }

    setSaving(true);
    try {
      await persistStep(step);
      router.push("/owner");
    } catch (err) {
      setBannerError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function toggleAmenity(label) {
    setForm((prev) => {
      const exists = prev.amenities.includes(label);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((item) => item !== label)
          : [...prev.amenities, label]
      };
    });
  }

  function toggleSuitableEvent(slug) {
    const selected = form.suitableEvents.includes(slug);
    updateField(
      "suitableEvents",
      selected
        ? form.suitableEvents.filter((item) => item !== slug)
        : [...form.suitableEvents, slug]
    );
  }

  function addCustomAmenity() {
    const trimmed = customAmenity.trim();
    if (!trimmed) return;
    if (!form.amenities.includes(trimmed)) {
      updateField("amenities", [...form.amenities, trimmed]);
    }
    setCustomAmenity("");
  }

  async function handleSubmitForApproval() {
    if (!venueId) return;
    setBannerError("");
    setSubmitting(true);
    try {
      const res = await apiRequest(`/venues/${venueId}/submit`, {
        method: "POST",
        body: JSON.stringify({})
      });
      syncVenueFromServer(res.venue);
      router.push("/owner");
    } catch (err) {
      setBannerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const coordsReady =
    form.latitude !== "" &&
    form.longitude !== "" &&
    Number.isFinite(Number(form.latitude)) &&
    Number(form.latitude) >= -90 &&
    Number(form.latitude) <= 90 &&
    Number.isFinite(Number(form.longitude)) &&
    Number(form.longitude) >= -180 &&
    Number(form.longitude) <= 180 &&
    /^\d{6}$/.test(form.pincode.trim()) &&
    Boolean(form.address.trim() && form.city.trim() && form.state.trim());

  const readinessChecks = [
    {
      label: "Venue name, category & description",
      ok: Boolean(form.name.trim() && form.category.trim() && form.description.trim()),
      goStep: 1
    },
    {
      label: "Complete address, 6-digit PIN & valid coordinates",
      ok: coordsReady,
      goStep: 2
    },
    {
      label: "At least one hall or wedding lawn",
      ok: halls.length >= 1,
      goStep: 3
    },
    {
      label: "At least one event type",
      ok: form.suitableEvents.length > 0,
      goStep: 4
    },
    {
      label: "At least one uploaded photo",
      ok: media.some((item) => item.type === "image"),
      goStep: 5
    },
    {
      label: "Terms and house rules",
      ok: Boolean(form.terms.trim()),
      goStep: 6
    }
  ];

  const allReady = readinessChecks.every((check) => check.ok);
  const statusMeta = STATUS_META[venueMeta.status] || STATUS_META.draft;
  const amenityPool = Array.from(new Set([...AMENITY_OPTIONS, ...form.amenities]));

  return (
    <OwnerShell backHref="/owner" backLabel="All venues">
      {loading ? (
        <div className="flex min-h-[50vh] items-center justify-center">
          <span className="flex items-center gap-2 text-sm text-muted">
            <Loader2 size={16} className="animate-spin text-emerald" />
            Loading your venue details...
          </span>
        </div>
      ) : (
        <div className="mx-auto max-w-4xl space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
                {venueId ? "Venue Editor" : "New Venue"}
              </p>
              <h1 className="mt-2 font-display text-3xl text-emerald sm:text-4xl">
                {form.name.trim() || "Craft your venue listing"}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {saveNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald">
                  <Check size={13} />
                  {saveNotice}
                </span>
              )}
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusMeta.classes}`}
              >
                {statusMeta.label}
              </span>
            </div>
          </div>

          {venueMeta.status === "rejected" && venueMeta.rejectionReason && (
            <div className="flex items-start gap-3 rounded-2xl border border-[#EBCAC5] bg-[#FDF4F2] px-5 py-4 text-sm text-[#8D2F26]">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Changes requested by reviewer</p>
                <p className="mt-1 text-xs leading-5">{venueMeta.rejectionReason}</p>
              </div>
            </div>
          )}

          {venueMeta.status === "approved" && (
            <div className="rounded-2xl border border-[#E3CFA4] bg-[#FBF6EA] px-5 py-3.5 text-xs leading-5 text-[#6F5019]">
              This venue is currently live. Updating core details will save your changes and move
              the listing back to <strong>Pending review</strong> for quick verification.
            </div>
          )}

          {/* Step progress indicator */}
          <nav aria-label="Venue creation steps" className="overflow-x-auto pb-1">
            <ol className="grid min-w-[640px] grid-cols-7 gap-2">
              {STEPS.map((item) => {
                const isCurrent = step === item.id;
                const isReachable = venueId ? true : item.id <= step;
                const isCompleted = item.id < step;

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={!isReachable || saving}
                      onClick={() => isReachable && setStep(item.id)}
                      className={`flex w-full flex-col rounded-2xl border px-3 py-3 text-left transition ${
                        isCurrent
                          ? "border-emerald bg-emerald text-white shadow-sm"
                          : isCompleted
                            ? "border-[#C7DBD0] bg-[#EEF5F1] text-emerald hover:border-emerald"
                            : isReachable
                              ? "border-[#E5E0D5] bg-white text-ink hover:border-emerald/50"
                              : "cursor-not-allowed border-[#ECE8DF] bg-[#F7F4EC] text-muted/70"
                      }`}
                    >
                      <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em]">
                        <span>Step {item.id}</span>
                        {isCompleted && <Check size={12} />}
                      </span>
                      <span className="mt-1.5 text-xs font-semibold leading-snug">
                        {item.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {bannerError && (
            <p
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-700"
            >
              {bannerError}
            </p>
          )}

          {/* Main step card */}
          <section className="overflow-hidden rounded-[2rem] border border-[#E5E0D5] bg-white p-6 shadow-card sm:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="space-y-6"
              >
                <div className="border-b border-[#EFECE4] pb-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
                    Step {step} of {STEPS.length}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl text-ink sm:text-3xl">
                    {STEPS[step - 1].title}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{STEPS[step - 1].subtitle}</p>
                </div>

                {step === 1 && (
                  <div className="space-y-5">
                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold text-ink">
                        Venue name <span className="text-red-700">*</span>
                      </span>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => updateField("name", e.target.value)}
                        placeholder="e.g. Suryagarh Heritage Courtyard"
                        className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald"
                      />
                      {fieldErrors.name && (
                        <p className="mt-1.5 text-xs text-red-700">{fieldErrors.name}</p>
                      )}
                    </label>

                    <div>
                      <span className="mb-2 block text-xs font-semibold text-ink">
                        Venue category <span className="text-red-700">*</span>
                      </span>
                      {categories.length > 0 ? (
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          {categories.map((cat) => {
                            const selected = form.category === cat.slug;
                            return (
                              <button
                                key={cat._id || cat.slug}
                                type="button"
                                onClick={() => updateField("category", cat.slug)}
                                className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                                  selected
                                    ? "border-emerald bg-emerald-pale/70 text-emerald"
                                    : "border-[#DFDBD0] bg-white text-ink hover:border-emerald/50"
                                }`}
                              >
                                {cat.name}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={form.category}
                          onChange={(e) => updateField("category", e.target.value)}
                          placeholder="marriage-hall"
                          className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                        />
                      )}
                      {fieldErrors.category && (
                        <p className="mt-1.5 text-xs text-red-700">{fieldErrors.category}</p>
                      )}
                    </div>

                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold text-ink">
                        Editorial description <span className="text-red-700">*</span>
                      </span>
                      <textarea
                        rows={5}
                        value={form.description}
                        onChange={(e) => updateField("description", e.target.value)}
                        placeholder="Describe the architecture, ambience, heritage details, and the kinds of celebrations your venue hosts best."
                        className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-emerald"
                      />
                      {fieldErrors.description && (
                        <p className="mt-1.5 text-xs text-red-700">{fieldErrors.description}</p>
                      )}
                    </label>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <label className="block">
                      <span className="mb-2 block text-xs font-semibold text-ink">
                        Full street address <span className="text-red-700">*</span>
                      </span>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => updateField("address", e.target.value)}
                        placeholder="14 Palace Road, Near Lake Pichola"
                        className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                      />
                      {fieldErrors.address && (
                        <p className="mt-1.5 text-xs text-red-700">{fieldErrors.address}</p>
                      )}
                    </label>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-ink">
                          City <span className="text-red-700">*</span>
                        </span>
                        <input
                          type="text"
                          value={form.city}
                          onChange={(e) => updateField("city", e.target.value)}
                          placeholder="Udaipur"
                          className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                        />
                        {fieldErrors.city && (
                          <p className="mt-1.5 text-xs text-red-700">{fieldErrors.city}</p>
                        )}
                      </label>

                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-ink">
                          State <span className="text-red-700">*</span>
                        </span>
                        <input
                          type="text"
                          value={form.state}
                          onChange={(e) => updateField("state", e.target.value)}
                          placeholder="Rajasthan"
                          className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                        />
                        {fieldErrors.state && (
                          <p className="mt-1.5 text-xs text-red-700">{fieldErrors.state}</p>
                        )}
                      </label>

                      <label className="block">
                        <span className="mb-2 block text-xs font-semibold text-ink">
                          PIN code (6 digits) <span className="text-red-700">*</span>
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={form.pincode}
                          onChange={(e) => updateField("pincode", e.target.value)}
                          placeholder="313001"
                          className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                        />
                        {fieldErrors.pincode && (
                          <p className="mt-1.5 text-xs text-red-700">{fieldErrors.pincode}</p>
                        )}
                      </label>
                    </div>

                    <LocationPicker
                      latitude={form.latitude}
                      longitude={form.longitude}
                      fieldErrors={fieldErrors}
                      onCoordinatesChange={(latVal, lngVal) => {
                        setForm((prev) => ({
                          ...prev,
                          latitude: latVal,
                          longitude: lngVal
                        }));
                        setFieldErrors((prev) => {
                          if (!prev.latitude && !prev.longitude) return prev;
                          const next = { ...prev };
                          delete next.latitude;
                          delete next.longitude;
                          return next;
                        });
                      }}
                      onPlaceSelect={(place) => {
                        setForm((prev) => ({
                          ...prev,
                          address: place.address || prev.address,
                          city: place.city || prev.city,
                          state: place.state || prev.state,
                          pincode: place.pincode || prev.pincode
                        }));
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          if (place.address) delete next.address;
                          if (place.city) delete next.city;
                          if (place.state) delete next.state;
                          if (place.pincode) delete next.pincode;
                          return next;
                        });
                      }}
                    />
                  </div>
                )}

                {step === 3 && (
                  <StepHalls
                    venueId={venueId}
                    maxCapacity={form.maxCapacity}
                    onMaxCapacityChange={(val) => updateField("maxCapacity", val)}
                    halls={halls}
                    onHallsChange={(nextHalls, updatedVenue) => {
                      setHalls(nextHalls);
                      syncVenueFromServer(updatedVenue);
                    }}
                    fieldErrors={fieldErrors}
                  />
                )}

                {step === 4 && (
                  <div className="space-y-7">
                    <div>
                      <span className="mb-1 block text-xs font-semibold text-ink">
                        Event types <span className="text-red-700">*</span>
                      </span>
                      <p className="mb-3 text-xs text-muted">
                        What can guests book this venue for?
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {eventTypes.map((eventType) => {
                          const active = form.suitableEvents.includes(eventType.slug);
                          return (
                            <button
                              key={eventType.slug}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleSuitableEvent(eventType.slug)}
                              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
                                active
                                  ? "border-emerald bg-emerald-pale text-emerald"
                                  : "border-[#DFDBD0] bg-white text-muted hover:border-emerald/50 hover:text-ink"
                              }`}
                            >
                              {active && <Check size={13} />}
                              {eventType.name}
                            </button>
                          );
                        })}
                      </div>
                      {fieldErrors.suitableEvents && (
                        <p role="alert" className="mt-2 text-xs text-red-700">
                          {fieldErrors.suitableEvents}
                        </p>
                      )}
                    </div>

                    <div>
                      <span className="mb-2.5 block text-xs font-semibold text-ink">
                        Space setting
                      </span>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {[
                          { value: "indoor", label: "Indoor" },
                          { value: "outdoor", label: "Outdoor" },
                          { value: "both", label: "Indoor & Outdoor" }
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => updateField("indoorOutdoor", option.value)}
                            className={`rounded-xl border px-4 py-3 text-sm font-medium transition ${
                              form.indoorOutdoor === option.value
                                ? "border-emerald bg-emerald text-white"
                                : "border-[#DFDBD0] bg-white text-ink hover:border-emerald/50"
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-2.5 block text-xs font-semibold text-ink">
                        Amenities & guest comforts
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        {amenityPool.map((item) => {
                          const active = form.amenities.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => toggleAmenity(item)}
                              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
                                active
                                  ? "border-emerald bg-emerald-pale text-emerald"
                                  : "border-[#DFDBD0] bg-white text-muted hover:border-emerald/50 hover:text-ink"
                              }`}
                            >
                              {active && <Check size={13} />}
                              {item}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-5 flex max-w-md gap-2">
                        <input
                          type="text"
                          value={customAmenity}
                          onChange={(e) => setCustomAmenity(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addCustomAmenity();
                            }
                          }}
                          placeholder="Add custom amenity (e.g. Helipad, Boat Arrival)"
                          className="flex-1 rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-xs outline-none focus:border-emerald"
                        />
                        <button
                          type="button"
                          onClick={addCustomAmenity}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#DFDBD0] bg-[#FAF8F3] px-3.5 py-2.5 text-xs font-semibold text-ink hover:border-emerald"
                        >
                          <Plus size={14} /> Add
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <StepMedia
                    venueId={venueId}
                    media={media}
                    onMediaChange={(nextMedia, updatedVenue) => {
                      setMedia(nextMedia);
                      syncVenueFromServer(updatedVenue);
                    }}
                  />
                )}

                {step === 6 && (
                  <StepPackagesTerms
                    packages={form.packages}
                    onPackagesChange={(nextPkgs) => updateField("packages", nextPkgs)}
                    halls={halls}
                    terms={form.terms}
                    onTermsChange={(val) => updateField("terms", val)}
                    cancellationPolicy={form.cancellationPolicy}
                    onCancellationChange={(val) => updateField("cancellationPolicy", val)}
                    fieldErrors={fieldErrors}
                  />
                )}

                {step === 7 && (
                  <div className="space-y-7">
                    <div className="rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-5">
                      <h3 className="font-display text-lg text-ink">Submission checklist</h3>
                      <ul className="mt-3 space-y-2.5">
                        {readinessChecks.map((check) => (
                          <li
                            key={check.label}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <span
                              className={`flex items-center gap-2 ${
                                check.ok ? "text-emerald" : "text-[#9A342B]"
                              }`}
                            >
                              {check.ok ? (
                                <CheckCircle2 size={15} />
                              ) : (
                                <AlertCircle size={15} />
                              )}
                              {check.label}
                            </span>
                            {!check.ok && (
                              <button
                                type="button"
                                onClick={() => setStep(check.goStep)}
                                className="font-semibold text-emerald underline underline-offset-2"
                              >
                                Complete step {check.goStep}
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[#ECE8DD] p-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                          Event types
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {form.suitableEvents.length > 0 ? (
                            form.suitableEvents.map((slug) => {
                              const eventType = eventTypes.find((item) => item.slug === slug);
                              return (
                                <span
                                  key={slug}
                                  className="rounded-full border border-[#C7DBD0] bg-[#EEF5F1] px-3 py-1 text-[11px] font-medium text-emerald"
                                >
                                  {eventType?.name || slug}
                                </span>
                              );
                            })
                          ) : (
                            <p className="text-xs text-muted">Choose at least one event type.</p>
                          )}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#ECE8DD] p-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                          Basics & Location
                        </p>
                        <h4 className="mt-2 font-display text-xl text-ink">{form.name}</h4>
                        <p className="mt-1 text-xs font-medium text-emerald">
                          {formatCategoryLabel(form.category, categories)} &middot;{" "}
                          {form.indoorOutdoor}
                        </p>
                        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted">
                          <MapPin size={13} className="mt-0.5 shrink-0 text-gold" />
                          <span>
                            {form.address}, {form.city}, {form.state} — {form.pincode}
                          </span>
                        </p>
                        <p className="mt-3 line-clamp-4 text-xs leading-5 text-muted">
                          {form.description}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#ECE8DD] p-5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                          Spaces, Media & Pricing
                        </p>
                        <dl className="mt-3 space-y-2 text-xs">
                          <div className="flex justify-between">
                            <dt className="text-muted">Halls / lawns</dt>
                            <dd className="font-semibold text-ink">{halls.length}</dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-muted">Max capacity</dt>
                            <dd className="font-semibold text-ink">
                              {form.maxCapacity || "—"} guests
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-muted">Photos & videos</dt>
                            <dd className="font-semibold text-ink">
                              {media.filter((m) => m.type === "image").length} photos,{" "}
                              {media.filter((m) => m.type === "video").length} videos
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-muted">Packages</dt>
                            <dd className="font-semibold text-ink">{form.packages.length}</dd>
                          </div>
                          <div className="flex justify-between border-t border-[#F0EDE5] pt-2">
                            <dt className="text-muted">Starting price</dt>
                            <dd className="font-semibold text-emerald">
                              {formatINR(venueMeta.priceMin)}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer navigation */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#EFECE4] pt-6">
              <div className="flex items-center gap-3">
                {step > 1 && (
                  <button
                    type="button"
                    disabled={saving || submitting}
                    onClick={() => {
                      setBannerError("");
                      setFieldErrors({});
                      setStep((prev) => Math.max(1, prev - 1));
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-xs font-semibold text-ink transition hover:border-emerald"
                  >
                    <ArrowLeft size={14} />
                    Previous
                  </button>
                )}

                {step < 7 && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveAndExit}
                    className="rounded-xl px-3 py-2 text-xs font-medium text-muted transition hover:text-ink"
                  >
                    Save draft & exit
                  </button>
                )}
              </div>

              <div>
                {step < 7 ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-light disabled:opacity-60"
                  >
                    {saving ? "Saving draft..." : "Save & continue"}
                    {!saving && <ArrowRight size={15} />}
                  </button>
                ) : venueMeta.status === "pending" ? (
                  <Link
                    href="/owner"
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-light"
                  >
                    Submitted &middot; Return to dashboard
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={!allReady || submitting}
                    onClick={handleSubmitForApproval}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-light disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send size={15} />
                    {submitting ? "Submitting..." : "Submit for approval"}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </OwnerShell>
  );
}
