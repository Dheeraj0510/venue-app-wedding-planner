"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Mail, Save, UserRound, Phone } from "lucide-react";
import { motion } from "framer-motion";
import AuthGuard from "@/components/AuthGuard";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";
import { apiRequest, getCurrentUser, updateProfile } from "@/lib/api";

export default function CustomerProfilePage() {
  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUser = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCurrentUser();
      const userData = res.user;
      setUser(userData);
      setName(userData.name || "");
      setPhone(userData.phone || "");
      setEmail(userData.email || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await updateProfile({
        name: name.trim(),
        phone: phone.trim() || undefined
      });
      setUser(res.user);
      setName(res.user.name);
      setPhone(res.user.phone || "");
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <AuthGuard role="customer">
        <div className="min-h-screen bg-ivory text-ink">
          <PublicNavbar />
          <main className="mx-auto max-w-2xl py-16 px-5 sm:px-8">
            <div className="animate-pulse rounded-3xl bg-white/80 h-96" />
          </main>
          <PublicFooter />
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard role="customer">
      <div className="min-h-screen bg-ivory text-ink">
        <PublicNavbar />
        <main className="mx-auto max-w-2xl space-y-8 px-5 py-10 sm:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-3xl border border-[#E5E0D5] bg-white p-6 sm:p-8 shadow-sm"
          >
            <div className="flex items-center gap-3 mb-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald/10 text-emerald">
                <Heart size={22} strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Account</p>
                <h1 className="font-display text-3xl text-emerald">Profile Settings</h1>
              </div>
            </div>

            <p className="mb-6 text-sm leading-6 text-muted">
              Manage your contact details. Your phone number will be shared with venue owners
              only after they accept your enquiry.
            </p>

            {error && (
              <div className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700" role="status">
                {success}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <label htmlFor="name" className="block">
                  <span className="mb-2 block text-xs font-semibold text-ink">Full name</span>
                  <div className="relative">
                    <UserRound className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      required
                      maxLength={100}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-[#DFDBD0] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
                      placeholder="Your name"
                    />
                  </div>
                </label>
              </div>

              <div>
                <label htmlFor="email" className="block">
                  <span className="mb-2 block text-xs font-semibold text-ink">Email address</span>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled
                      className="w-full rounded-xl border border-[#DFDBD0] bg-[#F4F2ED] py-3.5 pl-11 pr-4 text-sm outline-none placeholder:text-[#A5AAA4]"
                      placeholder="you@example.com"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">Email cannot be changed. Contact support if you need to update it.</p>
                </label>
              </div>

              <div>
                <label htmlFor="phone" className="block">
                  <span className="mb-2 block text-xs font-semibold text-ink">
                    Phone number <span className="font-normal text-muted">(optional)</span>
                  </span>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
                    <input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={30}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-xl border border-[#DFDBD0] bg-white py-3.5 pl-11 pr-4 text-sm outline-none transition placeholder:text-[#A5AAA4] focus:border-emerald"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">
                    This will be shared with venue owners after they accept your enquiry.
                  </p>
                </label>
              </div>

              <div className="flex items-center justify-between border-t border-[#EFECE4] pt-6">
                <Link
                  href="/customer/enquiries"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#DFDBD0] px-5 py-2.5 text-sm font-semibold text-ink hover:border-emerald"
                >
                  ← Back to enquiries
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-light disabled:cursor-wait disabled:opacity-70"
                >
                  <Save size={16} /> {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </motion.div>
        </main>

        <PublicFooter />
      </div>
    </AuthGuard>
  );
}