"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Clock3, Heart, LogOut } from "lucide-react";
import AuthGuard from "../AuthGuard";
import { apiRequest, getCurrentUser } from "../../lib/api";

export default function OwnerShell({ children, backHref, backLabel }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setLogoutError("");
    try {
      await apiRequest("/auth/logout", { method: "POST", body: JSON.stringify({}) });
      router.replace("/login");
    } catch (err) {
      setLogoutError(err.message);
    }
  }

  return (
    <AuthGuard role="owner">
      <div className="min-h-screen bg-ivory text-ink">
        <header className="border-b border-[#E6E2D8] bg-ivory/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div className="flex items-center gap-6">
              <Link
                href="/owner"
                className="flex items-center gap-2.5 text-sm font-semibold tracking-[0.18em] text-emerald"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DFD8C8] bg-white text-gold">
                  <Heart size={15} />
                </span>
                VENUEAPP
              </Link>
              {backHref && (
                <Link
                  href={backHref}
                  className="text-xs font-medium text-muted transition hover:text-emerald"
                >
                  &larr; {backLabel || "Back to dashboard"}
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {user && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${
                    user.isVerified
                      ? "border-[#BDD7C9] bg-[#E8F2EC] text-emerald"
                      : "border-[#E3CFA4] bg-[#FBF4E4] text-[#8A6320]"
                  }`}
                >
                  {user.isVerified ? <BadgeCheck size={14} /> : <Clock3 size={14} />}
                  {user.isVerified ? "Verified owner" : "Verification pending"}
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full border border-[#DFDBD0] bg-white px-4 py-2 text-xs font-medium text-ink transition hover:border-emerald"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </div>
          {logoutError && (
            <p role="alert" className="mx-auto max-w-6xl px-5 pb-3 text-xs text-red-700 sm:px-8">
              {logoutError}
            </p>
          )}
        </header>

        <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
          {typeof children === "function" ? children(user) : children}
        </main>
      </div>
    </AuthGuard>
  );
}
