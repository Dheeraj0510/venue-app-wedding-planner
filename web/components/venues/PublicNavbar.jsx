"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Calculator,
  CalendarHeart,
  CheckSquare,
  ChevronDown,
  Heart,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Scale,
  Sparkles,
  UserRound,
  X
} from "lucide-react";
import { getCurrentUser, dashboardForRole } from "../../lib/api";
import { useShortlist } from "../../lib/shortlist";

const PLAN_LINKS = [
  {
    href: "/muhurtham-dates",
    label: "Muhurtham Dates",
    desc: "Auspicious dates & venue availability",
    icon: CalendarHeart
  },
  {
    href: "/budget",
    label: "Budget Calculator",
    desc: "Hall, catering & decor estimator",
    icon: Calculator
  },
  {
    href: "/saved",
    label: "Shortlist & Compare",
    desc: "Compare up to 3 venues side by side",
    icon: Scale
  },
  {
    href: "/plan",
    label: "Function Planner",
    desc: "Checklist & milestone tracker",
    icon: CheckSquare
  },
  {
    href: "/save-the-date",
    label: "Save-the-Date Card",
    desc: "Shareable invitation card maker",
    icon: Sparkles
  }
];

export default function PublicNavbar() {
  const pathname = usePathname();
  const { saved } = useShortlist();
  const [planOpen, setPlanOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const dropdownRef = useRef(null);
  const accountRef = useRef(null);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((res) => {
        if (active && res?.user) setUser(res.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setPlanOpen(false);
    setMobileOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setPlanOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const accountHref =
    user?.role === "customer"
      ? "/customer/enquiries"
      : user
        ? dashboardForRole(user.role)
        : "/login";

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E2D8] bg-ivory/95 backdrop-blur-md">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.18em] text-emerald"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFD8C8] bg-white text-gold shadow-xs">
              <Heart size={16} />
            </span>
            <span className="font-display text-lg tracking-normal text-emerald">VenueApp</span>
          </Link>

          <ul className="hidden items-center gap-6 lg:flex">
            <li>
              <Link
                href="/search"
                className={`text-sm font-medium transition hover:text-emerald ${
                  pathname === "/search" ? "text-emerald font-semibold" : "text-muted"
                }`}
              >
                Browse Halls
              </Link>
            </li>

            <li className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={planOpen}
                onClick={() => setPlanOpen((prev) => !prev)}
                className="inline-flex items-center gap-1 text-sm font-medium text-muted transition hover:text-emerald"
              >
                Plan Your Function
                <ChevronDown
                  size={15}
                  className={`transition-transform ${planOpen ? "rotate-180 text-emerald" : ""}`}
                />
              </button>

              {planOpen && (
                <div className="absolute left-0 top-full mt-3 w-80 rounded-2xl border border-[#E5E0D5] bg-white p-2 shadow-card">
                  {PLAN_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-start gap-3 rounded-xl px-3.5 py-2.5 transition hover:bg-[#FAF6EF]"
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-pale text-emerald">
                          <Icon size={15} />
                        </span>
                        <span>
                          <span className="block text-sm font-semibold text-ink">{item.label}</span>
                          <span className="block text-xs text-muted">{item.desc}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </li>

            <li>
              <Link
                href="/owner/register"
                className="text-sm font-medium text-muted transition hover:text-emerald"
              >
                List Your Venue
              </Link>
            </li>
          </ul>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/saved"
            className="relative inline-flex items-center gap-1.5 rounded-full border border-[#DFDBD0] bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-emerald hover:text-emerald"
          >
            <Heart size={14} className={saved.length > 0 ? "fill-gold text-gold" : "text-muted"} />
            Saved
            {saved.length > 0 && (
              <span className="rounded-full bg-emerald px-1.5 py-0.5 text-[10px] text-white">
                {saved.length}
              </span>
            )}
          </Link>

          {user ? (
            user.role === "customer" ? (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-full bg-emerald px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-light"
                >
                  <MessageSquare size={14} />
                  My Enquiries
                  <ChevronDown size={12} className={accountOpen ? "rotate-180" : ""} />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-full mt-2 w-48 rounded-2xl border border-[#E5E0D5] bg-white p-2 shadow-card">
                    <Link
                      href="/customer/enquiries"
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-[#FAF6EF]"
                      onClick={() => setAccountOpen(false)}
                    >
                      <MessageSquare size={16} /> My Enquiries
                    </Link>
                    <Link
                      href="/customer/profile"
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink transition hover:bg-[#FAF6EF]"
                      onClick={() => setAccountOpen(false)}
                    >
                      <UserRound size={16} /> Profile
                    </Link>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href={accountHref}
                className="inline-flex items-center gap-2 rounded-full bg-emerald px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-light"
              >
                <LayoutDashboard size={14} />
                {user.role} Studio
              </Link>
            )
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-full px-3.5 py-2 text-xs font-semibold text-ink transition hover:text-emerald"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-emerald px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-light"
              >
                Get started
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Link
            href="/saved"
            aria-label="Saved venues"
            className="relative inline-flex h-9 items-center gap-1 rounded-full border border-[#DFDBD0] bg-white px-3 text-xs font-semibold text-ink"
          >
            <Heart size={14} className={saved.length > 0 ? "fill-gold text-gold" : "text-muted"} />
            {saved.length > 0 && <span>{saved.length}</span>}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFDBD0] bg-white text-ink"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-[#E6E2D8] bg-white px-5 py-5 lg:hidden">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Link
                href="/search"
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-[#FAF6EF]"
              >
                Browse Halls
              </Link>
              <Link
                href="/owner/register"
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-[#FAF6EF]"
              >
                List Your Venue
              </Link>
            </div>

            <div className="border-t border-[#EFECE4] pt-3">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
                Plan Your Function
              </p>
              <div className="mt-2 space-y-1">
                {PLAN_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-xl px-3 py-2 text-sm text-muted hover:bg-[#FAF6EF] hover:text-emerald"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="border-t border-[#EFECE4] pt-3">
              {user ? (
                user.role === "customer" ? (
                  <div className="space-y-2">
                    <Link
                      href="/customer/enquiries"
                      className="block rounded-xl bg-emerald px-4 py-3 text-center text-sm font-semibold text-white"
                    >
                      My Enquiries
                    </Link>
                    <Link
                      href="/customer/profile"
                      className="block rounded-xl border border-[#DFDBD0] px-4 py-3 text-center text-sm font-semibold text-ink hover:border-emerald hover:text-emerald"
                    >
                      Profile
                    </Link>
                  </div>
                ) : (
                  <Link
                    href={accountHref}
                    className="block rounded-xl bg-emerald px-4 py-3 text-center text-sm font-semibold text-white"
                  >
                    Open {user.role} dashboard
                  </Link>
                )
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    className="rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-center text-sm font-semibold text-ink"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-xl bg-emerald px-4 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
