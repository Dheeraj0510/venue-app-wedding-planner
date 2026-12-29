import Link from "next/link";
import { Heart } from "lucide-react";

export default function PublicFooter() {
  return (
    <footer className="mt-20 border-t border-[#E5E0D5] bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-4">
        <div className="md:col-span-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-display text-xl text-emerald"
          >
            <Heart size={17} className="text-gold" />
            VenueApp
          </Link>
          <p className="mt-3 text-xs leading-6 text-muted">
            Curated wedding halls, lawns, banquets, and resorts with transparent pricing, real-time
            availability, and direct owner enquiries.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Explore Venues
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li>
              <Link href="/search" className="hover:text-emerald">
                All venues
              </Link>
            </li>
            <li>
              <Link href="/search?category=marriage-hall" className="hover:text-emerald">
                Marriage halls
              </Link>
            </li>
            <li>
              <Link href="/search?category=banquet-hall" className="hover:text-emerald">
                Banquet halls
              </Link>
            </li>
            <li>
              <Link href="/search?category=wedding-lawn" className="hover:text-emerald">
                Wedding lawns
              </Link>
            </li>
            <li>
              <Link href="/search?category=resort" className="hover:text-emerald">
                Destination resorts
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Plan Your Function
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li>
              <Link href="/muhurtham-dates" className="hover:text-emerald">
                Muhurtham dates
              </Link>
            </li>
            <li>
              <Link href="/budget" className="hover:text-emerald">
                Budget calculator
              </Link>
            </li>
            <li>
              <Link href="/saved" className="hover:text-emerald">
                Shortlist & compare
              </Link>
            </li>
            <li>
              <Link href="/plan" className="hover:text-emerald">
                Function planner
              </Link>
            </li>
            <li>
              <Link href="/save-the-date" className="hover:text-emerald">
                Save-the-Date card
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            For Venue Owners
          </p>
          <ul className="mt-4 space-y-2.5 text-sm text-muted">
            <li>
              <Link href="/owner/register" className="hover:text-emerald">
                List your venue free
              </Link>
            </li>
            <li>
              <Link href="/owner" className="hover:text-emerald">
                Owner studio
              </Link>
            </li>
            <li>
              <Link href="/owner/calendar" className="hover:text-emerald">
                Availability calendar
              </Link>
            </li>
            <li>
              <Link href="/owner/enquiries" className="hover:text-emerald">
                Enquiries inbox
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#EFECE4] bg-ivory/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 text-xs text-muted sm:px-8">
          <span>VenueApp &middot; Celebrate beautifully</span>
          <span>Direct enquiries · No hidden markups</span>
        </div>
      </div>
    </footer>
  );
}
