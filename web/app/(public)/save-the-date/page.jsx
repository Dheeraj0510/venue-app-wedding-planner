"use client";

import { useState } from "react";
import { Check, Copy, Heart, Sparkles } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";

export default function SaveTheDatePage() {
  const [couple, setCouple] = useState("Aarav & Meera");
  const [occasion, setOccasion] = useState("Save the Date");
  const [dateText, setDateText] = useState("Saturday, 29 January 2027");
  const [location, setLocation] = useState("Pune, Maharashtra");
  const [note, setNote] = useState("Formal invitation to follow. We can’t wait to celebrate with you.");
  const [copied, setCopied] = useState(false);

  const shareText = `✨ ${occasion} ✨\n${couple}\n📅 ${dateText}\n📍 ${location}\n\n${note}`;

  function handleCopy() {
    navigator.clipboard?.writeText(shareText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-5xl space-y-10 px-5 py-10 sm:px-8">
        <section className="border-b border-[#E5E0D5] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Digital invitation
          </p>
          <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
            Save-the-Date Card Maker
          </h1>
          <p className="mt-2 text-sm text-muted">
            Personalize your announcement and copy a ready-to-send WhatsApp invitation note.
          </p>
        </section>

        <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4 rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Header title</span>
              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Couple names</span>
              <input
                type="text"
                value={couple}
                onChange={(e) => setCouple(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Celebration date</span>
              <input
                type="text"
                value={dateText}
                onChange={(e) => setDateText(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Venue / city</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Personal message</span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald px-5 py-3 text-xs font-semibold text-white hover:bg-emerald-light"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? "Copied WhatsApp invite!" : "Copy WhatsApp invite text"}
            </button>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border-2 border-[#D8C393] bg-emerald p-8 text-center text-white shadow-card sm:p-12">
            <div className="pointer-events-none absolute inset-4 rounded-[1.5rem] border border-gold/40" />
            <div className="relative space-y-5 py-6">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-gold">
                <Heart size={18} />
              </span>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#D8C393]">
                {occasion}
              </p>
              <h2 className="font-display text-4xl leading-tight sm:text-5xl">{couple}</h2>
              <div className="mx-auto flex items-center justify-center gap-2 text-xs text-gold">
                <Sparkles size={13} />
                <span>Together with their families</span>
                <Sparkles size={13} />
              </div>
              <p className="pt-2 font-display text-xl text-white">{dateText}</p>
              <p className="text-xs uppercase tracking-[0.18em] text-white/75">{location}</p>
              <p className="mx-auto max-w-xs pt-3 text-xs leading-6 text-white/80">{note}</p>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
