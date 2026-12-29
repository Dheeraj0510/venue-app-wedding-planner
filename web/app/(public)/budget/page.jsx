"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import { formatINR } from "@/lib/constants";

const PRESETS = [
  { label: "Intimate (150 guests)", guests: 150, perPlate: 1100, hall: 75000, decor: 50000, photo: 45000, music: 25000 },
  { label: "Classic (400 guests)", guests: 400, perPlate: 1500, hall: 140000, decor: 120000, photo: 85000, music: 45000 },
  { label: "Grand (800 guests)", guests: 800, perPlate: 2200, hall: 260000, decor: 250000, photo: 150000, music: 85000 }
];

export default function BudgetCalculatorPage() {
  const [guests, setGuests] = useState(400);
  const [perPlate, setPerPlate] = useState(1500);
  const [hall, setHall] = useState(140000);
  const [decor, setDecor] = useState(120000);
  const [photo, setPhoto] = useState(85000);
  const [music, setMusic] = useState(45000);

  const cateringTotal = guests * perPlate;
  const grandTotal = hall + cateringTotal + decor + photo + music;

  const breakdown = [
    { label: "Catering & dining", amount: cateringTotal, color: "bg-emerald" },
    { label: "Venue / hall rental", amount: hall, color: "bg-gold" },
    { label: "Mandap & floral decor", amount: decor, color: "bg-[#4A7C6F]" },
    { label: "Photography & cinema", amount: photo, color: "bg-[#C7A76C]" },
    { label: "DJ, sound & miscellaneous", amount: music, color: "bg-[#9CA39D]" }
  ];

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-8">
        <section className="border-b border-[#E5E0D5] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Cost estimator
          </p>
          <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
            Wedding Budget Calculator
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Estimate hall rental, per-plate dining, decor, and photography in seconds — then jump
            directly to venues matching your budget and guest count.
          </p>
        </section>

        <div className="flex flex-wrap gap-2.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setGuests(p.guests);
                setPerPlate(p.perPlate);
                setHall(p.hall);
                setDecor(p.decor);
                setPhoto(p.photo);
                setMusic(p.music);
              }}
              className="rounded-full border border-[#DFDBD0] bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:border-emerald hover:text-emerald"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          <div className="space-y-5 rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm lg:col-span-3">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">Guest count</span>
                <input
                  type="number"
                  min={20}
                  max={5000}
                  value={guests}
                  onChange={(e) => setGuests(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Catering per plate (INR)
                </span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={perPlate}
                  onChange={(e) => setPerPlate(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Venue / hall rental (INR)
                </span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={hall}
                  onChange={(e) => setHall(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Mandap & floral decor (INR)
                </span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={decor}
                  onChange={(e) => setDecor(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  Photography & video (INR)
                </span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={photo}
                  onChange={(e) => setPhoto(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-ink">
                  DJ, lighting & misc (INR)
                </span>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={music}
                  onChange={(e) => setMusic(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none focus:border-emerald"
                />
              </label>
            </div>
          </div>

          <div className="space-y-6 rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-card lg:col-span-2">
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                  Estimated total
                </p>
                <p className="mt-1 font-display text-4xl text-emerald">
                  {formatINR(grandTotal)}
                </p>
              </div>
              <Calculator size={24} className="text-gold" />
            </div>

            <div className="space-y-3.5">
              {breakdown.map((item) => {
                const pct = grandTotal > 0 ? Math.round((item.amount / grandTotal) * 100) : 0;
                return (
                  <div key={item.label} className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="font-medium text-ink">{item.label}</span>
                      <span className="font-semibold text-emerald">
                        {formatINR(item.amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F2EFE8]">
                      <div className={`h-full rounded-full ${item.color}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href={`/search?maxPrice=${hall}&minCapacity=${guests}`}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald px-5 py-3.5 text-xs font-semibold text-white transition hover:bg-emerald-light"
            >
              Find venues under {formatINR(hall)} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
