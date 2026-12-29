"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Heart, LogOut } from "lucide-react";
import AuthGuard from "./AuthGuard";
import { apiRequest } from "../lib/api";

export default function DashboardPlaceholder({ role, title, description }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    try {
      await apiRequest("/auth/logout", { method: "POST", body: JSON.stringify({}) });
      router.replace("/login");
    } catch (logoutError) {
      setError(logoutError.message);
    }
  }

  return (
    <AuthGuard role={role}>
      <main className="min-h-screen bg-ivory px-6 py-10">
        <header className="mx-auto flex max-w-5xl items-center justify-between">
          <a href="/" className="flex items-center gap-2 text-sm font-semibold tracking-[0.16em] text-emerald">
            <Heart size={17} className="text-gold" /> VENUEAPP
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-full border border-[#E1E3DD] bg-white px-4 py-2.5 text-sm text-ink transition hover:border-emerald"
          >
            <LogOut size={15} /> Sign out
          </button>
        </header>
        <section className="mx-auto mt-24 max-w-5xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            {role} account
          </p>
          <h1 className="mt-4 font-display text-5xl text-emerald">{title}</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted">{description}</p>
          <div className="mt-10 inline-flex items-center gap-2 rounded-xl border border-[#E7E8E2] bg-white px-5 py-4 text-sm text-muted">
            Module 1 account access is ready. More features are coming in a later module.
            <ArrowUpRight size={16} className="text-gold" />
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        </section>
      </main>
    </AuthGuard>
  );
}
