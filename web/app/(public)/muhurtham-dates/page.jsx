"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarHeart, Sparkles } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import {
  formatMuhurthamDate,
  getDaysUntilYmd,
  getNextMuhurtham,
  MUHURTHAM_DATES
} from "@/lib/muhurthamDates";

const SEASONS = ["All", "Winter", "Spring", "Summer", "Monsoon"];

export default function MuhurthamDatesPage() {
  const [season, setSeason] = useState("All");
  const next = getNextMuhurtham();

  const filtered =
    season === "All"
      ? MUHURTHAM_DATES
      : MUHURTHAM_DATES.filter((item) => item.season === season);

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-8">
        <section className="flex flex-col justify-between gap-6 border-b border-[#E5E0D5] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Auspicious calendar
            </p>
            <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
              Muhurtham Dates
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Browse auspicious wedding dates and jump straight into searching venues with free
              halls on your chosen day.
            </p>
          </div>

          <div className="rounded-2xl border border-[#E3CFA4] bg-[#FBF4E4] px-5 py-3.5 text-xs">
            <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#7C5616]">
              <Sparkles size={13} /> Next auspicious date
            </span>
            <p className="mt-1 font-display text-lg text-emerald">
              {next.formatted} <span className="font-sans text-xs text-muted">(in {next.daysAway} days)</span>
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          {SEASONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSeason(s)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                season === s
                  ? "border-emerald bg-emerald text-white"
                  : "border-[#DFDBD0] bg-white text-muted hover:border-emerald hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const days = getDaysUntilYmd(item.date);
            return (
              <div
                key={item.date}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-xs transition hover:border-emerald hover:shadow-card"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF0D6] px-3 py-1 text-[11px] font-semibold text-[#7C5616]">
                      <CalendarHeart size={12} />
                      {item.auspiciousness}
                    </span>
                    <span className="text-xs text-muted">{item.season}</span>
                  </div>
                  <h2 className="mt-4 font-display text-2xl text-emerald">
                    {formatMuhurthamDate(item.date)}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-ink">{item.label}</p>
                  <p className="mt-2 text-xs text-muted">
                    {days >= 0 ? `In ${days} days` : "Past date"}
                  </p>
                </div>

                <Link
                  href={`/search?date=${item.date}`}
                  className="mt-6 inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald/25 bg-emerald-pale/60 px-4 py-2.5 text-xs font-semibold text-emerald transition hover:bg-emerald hover:text-white"
                >
                  Check available venues <ArrowRight size={14} />
                </Link>
              </div>
            );
          })}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
