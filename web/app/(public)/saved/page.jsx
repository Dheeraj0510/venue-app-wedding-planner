"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, MapPin, Scale, Trash2, Users } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import { useShortlist } from "@/lib/shortlist";
import { formatCategoryLabel, formatINR } from "@/lib/constants";

export default function SavedComparePage() {
  const { saved, compare, isCompared, toggleSave, toggleCompare, clearCompare } = useShortlist();

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl space-y-14 px-5 py-10 sm:px-8">
        <section className="border-b border-[#E5E0D5] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            No sign-in needed
          </p>
          <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
            Shortlist & Compare
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Save your favourite venues as you browse and compare up to three side by side.
          </p>
        </section>

        {/* Side-by-side compare section */}
        <section id="compare" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Scale size={18} className="text-emerald" />
              <h2 className="font-display text-2xl text-ink">
                Side-by-side comparison ({compare.length}/3)
              </h2>
            </div>
            {compare.length > 0 && (
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs font-semibold text-muted underline underline-offset-2 hover:text-emerald"
              >
                Clear comparison
              </button>
            )}
          </div>

          {compare.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C6] bg-white/75 p-10 text-center">
              <Scale className="mx-auto h-10 w-10 text-muted/60" />
              <p className="mt-3 font-display text-xl text-ink">No venues selected to compare</p>
              <p className="mt-1 text-xs text-muted">
                Tap the scale icon on any venue card or saved listing to compare up to 3 venues.
              </p>
              <Link
                href="/search"
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald px-5 py-2.5 text-xs font-semibold text-white"
              >
                Browse venues <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-[#E5E0D5] bg-white shadow-sm">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#EFECE4] bg-[#FAF8F3]">
                    <th className="w-40 px-5 py-4 text-xs font-semibold uppercase tracking-wider text-muted">
                      Detail
                    </th>
                    {compare.map((v) => (
                      <th key={v.slug} className="px-5 py-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/venues/${v.slug}`}
                            className="font-display text-lg text-emerald hover:underline"
                          >
                            {v.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleCompare(v)}
                            aria-label={`Remove ${v.name} from comparison`}
                            className="text-muted hover:text-red-700"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE5] text-xs">
                  <tr>
                    <td className="px-5 py-3.5 font-semibold text-muted">Location</td>
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-3.5 text-ink">
                        {v.city}
                        {v.state ? `, ${v.state}` : ""}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-semibold text-muted">Category</td>
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-3.5 text-ink">
                        {formatCategoryLabel(v.category)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-semibold text-muted">Starting price</td>
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-3.5 font-display text-base text-emerald">
                        {v.priceMin !== null ? formatINR(v.priceMin) : "On request"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-semibold text-muted">Max capacity</td>
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-3.5 text-ink">
                        {v.maxCapacity ? `${v.maxCapacity} guests` : "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-semibold text-muted">Setting</td>
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-3.5 capitalize text-ink">
                        {v.indoorOutdoor || "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-5 py-3.5 font-semibold text-muted">Amenities</td>
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-3.5 text-muted">
                        {v.amenities?.length ? v.amenities.slice(0, 5).join(", ") : "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-5 py-4" />
                    {compare.map((v) => (
                      <td key={v.slug} className="px-5 py-4">
                        <Link
                          href={`/venues/${v.slug}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-light"
                        >
                          View & enquire <ArrowRight size={13} />
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Saved shortlist grid */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Heart size={18} className="fill-gold text-gold" />
            <h2 className="font-display text-2xl text-ink">Saved venues ({saved.length})</h2>
          </div>

          {saved.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#D8D3C6] bg-white/75 p-10 text-center">
              <p className="font-display text-xl text-ink">Your shortlist is empty</p>
              <p className="mt-1 text-xs text-muted">
                Tap the heart icon on any venue to keep track of favourites for your family.
              </p>
              <Link
                href="/search"
                className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-emerald px-5 py-2.5 text-xs font-semibold text-white"
              >
                Explore venues <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {saved.map((venue) => {
                const inCompare = isCompared(venue.slug);
                const img =
                  venue.coverImage ||
                  "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80";

                return (
                  <article
                    key={venue.slug}
                    className="overflow-hidden rounded-3xl border border-[#E5E0D5] bg-white shadow-sm"
                  >
                    <Link href={`/venues/${venue.slug}`} className="relative block aspect-[4/3] bg-[#EFECE3]">
                      <Image src={img} alt={venue.name} fill sizes="400px" className="object-cover" />
                    </Link>
                    <div className="p-5">
                      <Link
                        href={`/venues/${venue.slug}`}
                        className="font-display text-xl text-emerald hover:underline"
                      >
                        {venue.name}
                      </Link>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                        <MapPin size={13} className="text-emerald" />
                        {venue.city}
                        {venue.state ? `, ${venue.state}` : ""}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1 text-muted">
                          <Users size={13} /> {venue.maxCapacity || "—"} guests
                        </span>
                        <span className="font-display text-base text-emerald">
                          {venue.priceMin !== null ? formatINR(venue.priceMin) : "On request"}
                        </span>
                      </div>
                      <div className="mt-4 flex items-center gap-2 border-t border-[#F0EDE5] pt-3">
                        <button
                          type="button"
                          onClick={() => toggleCompare(venue)}
                          className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            inCompare
                              ? "border-emerald bg-emerald text-white"
                              : "border-[#DFDBD0] bg-[#FAF8F3] text-ink hover:border-emerald"
                          }`}
                        >
                          {inCompare ? "In compare" : "+ Compare"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSave(venue)}
                          aria-label={`Remove ${venue.name}`}
                          className="rounded-xl border border-[#DFDBD0] p-2 text-muted hover:border-red-300 hover:text-red-700"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
