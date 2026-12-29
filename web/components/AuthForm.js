"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, LockKeyhole, Mail, UserRound } from "lucide-react";
import { motion } from "framer-motion";
import { apiRequest, dashboardForRole } from "../lib/api";

export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const [role, setRole] = useState("customer");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const formData = new FormData(event.currentTarget);
    const body = {
      email: formData.get("email"),
      password: formData.get("password")
    };
    if (isRegister) {
      body.name = formData.get("name");
      body.phone = formData.get("phone") || undefined;
      body.role = role;
    }

    try {
      const result = await apiRequest(isRegister ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify(body)
      });
      router.replace(dashboardForRole(result.user.role));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="pointer-events-none absolute -left-32 top-[-7rem] h-96 w-96 rounded-full bg-[#e8eee6] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-[#f0e5d0] opacity-60 blur-3xl" />

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="relative grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-card lg:grid-cols-[1fr_0.92fr]"
      >
        <div className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-emerald p-12 text-white lg:flex">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute -right-16 top-16 h-72 w-72 rounded-full border border-white/50" />
            <div className="absolute -right-4 top-28 h-72 w-72 rounded-full border border-white/30" />
            <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-gold/80" />
          </div>
          <div className="relative flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 text-gold">
              <Heart size={18} strokeWidth={1.6} />
            </span>
            <span className="text-sm font-semibold tracking-[0.18em]">VENUEAPP</span>
          </div>
          <div className="relative max-w-sm">
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.26em] text-[#D8C393]">
              Every detail, in its place
            </p>
            <h1 className="font-display text-5xl leading-[1.13]">
              A beautiful beginning starts here.
            </h1>
            <p className="mt-6 max-w-xs text-sm leading-7 text-white/70">
              Discover spaces made for the moments you will remember forever.
            </p>
          </div>
          <p className="relative text-xs tracking-wide text-white/50">
            Find your place. Make it yours.
          </p>
        </div>

        <div className="flex items-center px-7 py-10 sm:px-12 lg:px-14">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-10 lg:hidden">
              <span className="text-xs font-semibold tracking-[0.2em] text-emerald">VENUEAPP</span>
            </div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-gold">
              {isRegister ? "Your celebration awaits" : "Welcome back"}
            </p>
            <h2 className="font-display text-4xl leading-tight text-ink">
              {isRegister ? "Create your account" : "Come on in."}
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              {isRegister
                ? "A thoughtful place to begin planning something wonderful."
                : "Sign in to pick up where your plans left off."}
            </p>

            {isRegister && (
              <div className="mt-8 grid grid-cols-2 rounded-xl bg-[#F4F2ED] p-1">
                {["customer", "owner"].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setRole(item)}
                    className={`rounded-lg py-2.5 text-sm font-medium capitalize transition ${
                      role === item ? "bg-white text-emerald shadow-sm" : "text-muted"
                    }`}
                  >
                    {item === "customer" ? "I'm planning" : "I'm a venue owner"}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              {isRegister && (
                <>
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-ink">Full name</span>
                    <span className="relative block">
                      <UserRound className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
                      <input
                        name="name"
                        autoComplete="name"
                        required
                        maxLength={100}
                        placeholder="Your name"
                        className="w-full rounded-xl border border-[#E6E6E0] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
                      />
                    </span>
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold text-ink">Phone number <span className="font-normal text-muted">(optional)</span></span>
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={30}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#E6E6E0] bg-white px-4 py-3.5 text-sm outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
                    />
                  </label>
                </>
              )}
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-ink">Email address</span>
                <span className="relative block">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#E6E6E0] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
                  />
                </span>
              </label>
              <label className="block">
                <span className="mb-2 block text-xs font-semibold text-ink">Password</span>
                <span className="relative block">
                  <LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
                  <input
                    name="password"
                    type="password"
                    autoComplete={isRegister ? "new-password" : "current-password"}
                    required
                    minLength={isRegister ? 8 : 1}
                    maxLength={72}
                    placeholder={isRegister ? "At least 8 characters" : "Your password"}
                    className="w-full rounded-xl border border-[#E6E6E0] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
                  />
                </span>
              </label>

              {error && (
                <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-emerald py-3.5 text-sm font-semibold text-white transition hover:bg-emerald-light disabled:cursor-wait disabled:opacity-70"
              >
                {busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"}
                {!busy && <ArrowRight size={16} className="transition group-hover:translate-x-1" />}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-muted">
              {isRegister ? "Already have an account?" : "New to VenueApp?"}{" "}
              <a
                href={isRegister ? "/login" : "/register"}
                className="font-semibold text-emerald underline decoration-emerald/30 underline-offset-4 hover:decoration-emerald"
              >
                {isRegister ? "Sign in" : "Create an account"}
              </a>
            </p>
          </div>
        </div>
      </motion.section>
    </main>
  );
}
