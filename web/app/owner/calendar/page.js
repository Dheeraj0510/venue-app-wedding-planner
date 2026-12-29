"use client";

import OwnerShell from "../../../components/owner/OwnerShell";
import AvailabilityCalendar from "../../../components/owner/AvailabilityCalendar";

export default function OwnerCalendarPage() {
  return (
    <OwnerShell backHref="/owner" backLabel="All venues">
      <div className="space-y-8">
        <section className="border-b border-[#E5E0D5] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            Schedule & Slots
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-emerald sm:text-5xl">
            Availability Calendar
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            Reserve auspicious dates for offline phone bookings or mark maintenance days across
            full-day, daytime, and evening slots.
          </p>
        </section>

        <AvailabilityCalendar />
      </div>
    </OwnerShell>
  );
}
