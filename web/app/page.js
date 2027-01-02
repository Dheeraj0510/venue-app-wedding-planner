"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calculator,
  Calendar,
  CalendarHeart,
  CheckSquare,
  HeartHandshake,
  Home,
  MapPin,
  Palmtree,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Trees,
  Users
} from "lucide-react";
import PublicNavbar from "../components/venues/PublicNavbar";
import PublicFooter from "../components/venues/PublicFooter";
import VenueCard from "../components/venues/VenueCard";
import EventTypeCard from "../components/venues/EventTypeCard";
import {
  getPublicCategories,
  getPublicCities,
  searchVenues,
  getEventTypes
} from "../lib/venuesApi";
import { getNextMuhurtham, getTodayIndiaYmd } from "../lib/muhurthamDates";
import { useShortlist } from "../lib/shortlist";

const CATEGORY_ICONS = {
  "marriage-hall": Building2,
  "banquet-hall": Sparkles,
  "wedding-lawn": Trees,
  resort: Palmtree,
  farmhouse: Home
};

const OCCASION_CHIPS = [
  { label: "Available today", href: "" },
  { label: "Budget-friendly", href: "/search?maxPrice=100000&sort=price" },
  { label: "Featured & Premium", href: "/search?sort=featured" },
  { label: "Outdoor lawns", href: "/search?indoorOutdoor=outdoor" }
];

export default function HomePage() {
  const router = useRouter();
  const { saved } = useShortlist();
  const nextMuhurtham = getNextMuhurtham();
  const todayYmd = getTodayIndiaYmd();

  const [city, setCity] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState("");
  const [minCapacity, setMinCapacity] = useState("");

  const [featuredVenues, setFeaturedVenues] = useState([]);
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [eventTypes, setEventTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [location, setLocation] = useState({ city: "", lat: "", lng: "", radiusKm: "" });

  useEffect(() => {
    let active = true;
    Promise.all([
      searchVenues({ sort: "featured", limit: 6 }).catch(() => ({ data: { venues: [] } })),
      getPublicCities().catch(() => ({ cities: [] })),
      getPublicCategories().catch(() => ({ categories: [] })),
      getEventTypes({ city: location.city, lat: location.lat || null, lng: location.lng || null, radiusKm: location.radiusKm || null }).catch(() => ({ data: { eventTypes: [] } }))
    ])
      .then(([venuesRes, citiesRes, catsRes, eventTypesRes]) => {
        if (!active) return;
        setFeaturedVenues(venuesRes?.data?.venues || []);
        setCities(citiesRes?.cities || []);
        setCategories(catsRes?.categories || []);
        setEventTypes(eventTypesRes?.data?.eventTypes || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [location]);

  function handleHeroSearch(event) {
    event.preventDefault();
    const qs = new URLSearchParams();
    if (city.trim()) qs.set("city", city.trim());
    if (date) qs.set("date", date);
    if (category) qs.set("category", category);
    if (minCapacity) qs.set("minCapacity", minCapacity);
    router.push(`/search${qs.toString() ? `?${qs.toString()}` : ""}`);
  }

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main>
        {/* Hero & 4-segment Hallnect-style search bar */}
        <section className="relative overflow-hidden border-b border-[#E5E0D5] bg-gradient-to-b from-[#F5EFE3] via-ivory to-ivory px-5 pb-16 pt-14 sm:px-8 sm:pt-20">
          <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-pale/60 blur-3xl" />
          <div className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-[#F1E2C5]/60 blur-3xl" />

          <div className="relative mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#DFD6C3] bg-white/85 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                <Sparkles size={13} />
                Halls for every celebration
              </span>
              <h1 className="mt-5 font-display text-4xl leading-[1.1] text-emerald sm:text-6xl">
                Find a venue for your event.
              </h1>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-muted">
                Weddings, birthdays, conferences, and celebrations — spaces listed directly by venue owners.
                Compare verified photos, guest capacity, and live dates, then send a free enquiry.
              </p>
            </motion.div>

            {/* 4-segment pill search bar */}
            <motion.form
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              onSubmit={handleHeroSearch}
              className="mx-auto mt-9 max-w-5xl rounded-3xl border border-[#DED8CA] bg-white p-3 shadow-card lg:rounded-full lg:p-2"
            >
              <div className="grid gap-2 lg:grid-cols-[1.1fr_1fr_1fr_0.9fr_auto] lg:items-center">
                <label className="flex flex-col rounded-2xl px-4 py-2.5 transition hover:bg-[#FAF8F3] lg:rounded-full">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                    Where
                  </span>
                  <input
                    type="text"
                    list="popular-cities-list"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Any city (e.g. Pune, Mumbai)"
                    className="mt-0.5 bg-transparent text-sm font-medium text-ink outline-none placeholder:font-normal placeholder:text-muted"
                  />
                  <datalist id="popular-cities-list">
                    {cities.map((c) => (
                      <option key={c.city} value={c.city} />
                    ))}
                  </datalist>
                </label>

                <label className="flex flex-col rounded-2xl border-t border-[#F0EDE5] px-4 py-2.5 transition hover:bg-[#FAF8F3] lg:rounded-full lg:border-l lg:border-t-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                    When
                  </span>
                  <input
                    type="date"
                    min={todayYmd}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="mt-0.5 bg-transparent text-sm font-medium text-ink outline-none"
                  />
                </label>

                <label className="flex flex-col rounded-2xl border-t border-[#F0EDE5] px-4 py-2.5 transition hover:bg-[#FAF8F3] lg:rounded-full lg:border-l lg:border-t-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                    Venue type
                  </span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-0.5 bg-transparent text-sm font-medium text-ink outline-none"
                  >
                    <option value="">Any category</option>
                    {categories.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col rounded-2xl border-t border-[#F0EDE5] px-4 py-2.5 transition hover:bg-[#FAF8F3] lg:rounded-full lg:border-l lg:border-t-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                    Guests
                  </span>
                  <select
                    value={minCapacity}
                    onChange={(e) => setMinCapacity(e.target.value)}
                    className="mt-0.5 bg-transparent text-sm font-medium text-ink outline-none"
                  >
                    <option value="">Any capacity</option>
                    <option value="150">150+ guests</option>
                    <option value="300">300+ guests</option>
                    <option value="500">500+ guests</option>
                    <option value="800">800+ guests</option>
                  </select>
                </label>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald px-6 py-4 text-sm font-semibold text-white transition hover:bg-emerald-light lg:rounded-full"
                >
                  <Search size={16} />
                  Find Venues
                </button>
              </div>
            </motion.form>

            {/* Quick filter pills */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {OCCASION_CHIPS.map((chip) => {
                const href = chip.href || `/search?date=${todayYmd}`;
                return (
                  <Link
                    key={chip.label}
                    href={href}
                    className="rounded-full border border-[#DFDBD0] bg-white px-4 py-1.5 text-xs font-medium text-ink transition hover:border-emerald hover:text-emerald"
                  >
                    {chip.label}
                  </Link>
                );
              })}
            </div>

            {/* Trust indicators strip */}
            <div className="mx-auto mt-10 grid max-w-4xl grid-cols-2 gap-4 border-t border-[#E6E0D3] pt-7 text-xs text-muted sm:grid-cols-4">
              {[
                { icon: BadgeCheck, text: "Transparent pricing" },
                { icon: Building2, text: "Listed by venue owners" },
                { icon: ShieldCheck, text: "Approved before going live" },
                { icon: HeartHandshake, text: "Free to enquire" }
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-center justify-center gap-2 font-medium text-ink">
                  <Icon size={16} className="shrink-0 text-emerald" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Browse by event */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Browse by event
              </p>
              <h2 className="mt-2 font-display text-3xl text-emerald">
                What's the occasion?
              </h2>
            </div>
            <Link
              href="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"
            >
              All event types <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-6 overflow-x-auto pb-4 -mx-5 px-5 sm:mx-0 sm:px-0">
            <div className="flex gap-3.5 min-w-max sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:min-w-0">
              {(eventTypes.length > 0
                ? eventTypes
                : [
                    { slug: "wedding", name: "Wedding", icon: "Heart", venueCount: 0 },
                    { slug: "birthday", name: "Birthday", icon: "Cake", venueCount: 0 },
                    { slug: "engagement", name: "Engagement", icon: "Ring", venueCount: 0 },
                    { slug: "party", name: "Party", icon: "Music", venueCount: 0 },
                    { slug: "reception", name: "Reception", icon: "GlassWater", venueCount: 0 },
                    { slug: "conference", name: "Conference", icon: "Mic", venueCount: 0 }
                  ]
              ).map((eventType) => (
                <EventTypeCard
                  key={eventType.slug}
                  eventType={eventType}
                  href={`/events/${eventType.slug}?${new URLSearchParams(location).toString()}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* What are you planning? (Categories) */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Browse by space
              </p>
              <h2 className="mt-2 font-display text-3xl text-emerald">
                What are you planning?
              </h2>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"
            >
              All venues <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {(categories.length > 0
              ? categories
              : [
                  { slug: "marriage-hall", name: "Marriage Hall" },
                  { slug: "banquet-hall", name: "Banquet Hall" },
                  { slug: "wedding-lawn", name: "Wedding Lawn" },
                  { slug: "resort", name: "Resort" },
                  { slug: "farmhouse", name: "Farmhouse" }
                ]
            ).map((cat) => {
              const Icon = CATEGORY_ICONS[cat.slug] || Building2;
              return (
                <Link
                  key={cat.slug}
                  href={`/search?category=${cat.slug}`}
                  className="group rounded-2xl border border-[#E5E0D5] bg-white p-5 transition hover:border-emerald hover:shadow-card"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-pale text-emerald transition group-hover:bg-emerald group-hover:text-white">
                    <Icon size={18} />
                  </span>
                  <h3 className="mt-4 font-display text-lg text-ink">{cat.name}</h3>
                  <p className="mt-1 text-xs text-muted">Explore curated spaces &rarr;</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Plan your function — 4 Hallnect planning tools */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Free planning tools
              </p>
              <h2 className="mt-2 font-display text-3xl text-emerald">
                Plan your function
              </h2>
            </div>
            <Link
              href="/tools"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"
            >
              All tools <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/muhurtham-dates"
              className="group rounded-2xl border border-[#E5E0D5] bg-white p-5 transition hover:border-emerald hover:shadow-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF0D6] text-[#7C5616]">
                <CalendarHeart size={18} />
              </span>
              <h3 className="mt-4 font-display text-xl text-ink">Muhurtham dates</h3>
              <p className="mt-1.5 text-xs text-muted">
                Next: <strong className="text-emerald">{nextMuhurtham.formatted}</strong> (in{" "}
                {nextMuhurtham.daysAway} days)
              </p>
            </Link>

            <Link
              href="/budget"
              className="group rounded-2xl border border-[#E5E0D5] bg-white p-5 transition hover:border-emerald hover:shadow-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-pale text-emerald">
                <Calculator size={18} />
              </span>
              <h3 className="mt-4 font-display text-xl text-ink">Budget calculator</h3>
              <p className="mt-1.5 text-xs text-muted">
                Hall, food per plate, and decoration estimate
              </p>
            </Link>

            <Link
              href="/saved"
              className="group rounded-2xl border border-[#E5E0D5] bg-white p-5 transition hover:border-emerald hover:shadow-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-pale text-emerald">
                <Scale size={18} />
              </span>
              <h3 className="mt-4 font-display text-xl text-ink">Shortlist & compare</h3>
              <p className="mt-1.5 text-xs text-muted">
                {saved.length > 0
                  ? `${saved.length} saved · Compare up to 3 side by side`
                  : "No sign-in needed · Compare up to 3 venues"}
              </p>
            </Link>

            <Link
              href="/plan"
              className="group rounded-2xl border border-[#E5E0D5] bg-white p-5 transition hover:border-emerald hover:shadow-card"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBF0D6] text-[#7C5616]">
                <CheckSquare size={18} />
              </span>
              <h3 className="mt-4 font-display text-xl text-ink">Function planner</h3>
              <p className="mt-1.5 text-xs text-muted">
                Tasks, checklist & Save-the-Date card maker
              </p>
            </Link>
          </div>
        </section>

        {/* Featured Venues */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Handpicked spaces
              </p>
              <h2 className="mt-2 font-display text-3xl text-emerald">Featured venues</h2>
            </div>
            <Link
              href="/search?sort=featured"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald hover:underline"
            >
              See all <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse rounded-3xl border border-[#E5E0D5] bg-white/80"
                />
              ))}
            </div>
          ) : featuredVenues.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-[#D8D3C6] bg-white/75 p-10 text-center">
              <p className="font-display text-xl text-ink">Approved venues will appear here</p>
              <p className="mt-2 text-sm text-muted">
                Run <code>npm run seed:demo</code> in the API or approve a venue from the admin
                queue.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredVenues.map((venue) => (
                <VenueCard key={venue.id} venue={venue} categories={categories} />
              ))}
            </div>
          )}

          <div className="mt-8 text-center">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald/25 bg-white px-6 py-3 text-sm font-semibold text-emerald transition hover:bg-emerald hover:text-white"
            >
              Browse all venues <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        {/* Halls by City */}
        {cities.length > 0 && (
          <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                Popular localities
              </p>
              <h2 className="mt-2 font-display text-3xl text-emerald">Halls by city</h2>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {cities.map((item) => (
                <Link
                  key={item.city}
                  href={`/search?city=${encodeURIComponent(item.city)}`}
                  className="flex items-center justify-between rounded-2xl border border-[#E5E0D5] bg-white p-5 transition hover:border-emerald hover:shadow-card"
                >
                  <div>
                    <h3 className="font-display text-xl text-ink">{item.city}</h3>
                    <p className="mt-1 text-xs text-muted">
                      {item.count} {item.count === 1 ? "venue" : "venues"}
                    </p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-pale text-emerald">
                    <MapPin size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* How VenueApp Works */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
          <div className="rounded-[2rem] border border-[#E5E0D5] bg-white p-7 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Simple & transparent
            </p>
            <h2 className="mt-2 font-display text-3xl text-emerald">How VenueApp works</h2>

            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Discover",
                  desc: "Browse verified halls, lawns, banquets, and resorts with real photos, capacities, amenities, and upfront pricing."
                },
                {
                  step: "02",
                  title: "Compare",
                  desc: "Filter by city, distance, guest count, budget, or check live date and slot availability. Compare up to three side by side."
                },
                {
                  step: "03",
                  title: "Request & Book",
                  desc: "Send a free enquiry with your date, session, and guest count. Chat directly with the venue owner and confirm your date."
                }
              ].map((item) => (
                <div key={item.step} className="space-y-3">
                  <span className="font-display text-3xl text-gold">{item.step}</span>
                  <h3 className="font-display text-2xl text-ink">{item.title}</h3>
                  <p className="text-sm leading-6 text-muted">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* For Venue Owners CTA */}
        <section className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-emerald p-8 text-white sm:p-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/15" />
            <div className="pointer-events-none absolute -bottom-24 right-16 h-64 w-64 rounded-full border border-gold/30" />

            <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D8C393]">
                  For Venue Owners
                </p>
                <h2 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
                  List your venue on VenueApp
                </h2>
                <p className="mt-3 text-sm leading-6 text-white/80">
                  Showcase your halls and lawns in minutes. Families send enquiries with their
                  event date, slot, and guest count — and you manage availability and replies right
                  from your Owner Studio.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/owner/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-emerald transition hover:bg-ivory"
                >
                  List your venue free
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/owner"
                  className="rounded-xl border border-white/30 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Owner Studio
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
