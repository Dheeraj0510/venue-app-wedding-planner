"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCurrentUser, dashboardForRole } from "../lib/api";

export default function AuthGuard({ role, children }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then(({ user }) => {
        if (!active) return;
        if (user.role !== role) {
          router.replace(dashboardForRole(user.role));
          return;
        }
        setAllowed(true);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [role, router]);

  if (!allowed) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ivory">
        <span className="text-sm text-muted">Checking your account...</span>
      </main>
    );
  }

  return children;
}
