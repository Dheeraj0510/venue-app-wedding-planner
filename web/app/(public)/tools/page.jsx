import Link from "next/link";
import { ArrowRight, Calculator, CalendarHeart, CheckSquare, Scale, Sparkles } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";

const TOOLS = [
  {
    href: "/muhurtham-dates",
    title: "Muhurtham Dates",
    desc: "Explore auspicious wedding dates by season and find venues with free slots.",
    icon: CalendarHeart
  },
  {
    href: "/budget",
    title: "Budget Calculator",
    desc: "Estimate hall, catering per plate, decor, and photography costs in INR.",
    icon: Calculator
  },
  {
    href: "/saved",
    title: "Shortlist & Compare",
    desc: "Save favourite venues without signing in and compare up to three side by side.",
    icon: Scale
  },
  {
    href: "/plan",
    title: "Function Planner",
    desc: "Track venue visits, catering tastings, and ceremony week tasks.",
    icon: CheckSquare
  },
  {
    href: "/save-the-date",
    title: "Save-the-Date Card Maker",
    desc: "Design a keepsake digital card and copy a formatted WhatsApp announcement.",
    icon: Sparkles
  }
];

export default function PlanningToolsHubPage() {
  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-6xl space-y-10 px-5 py-10 sm:px-8">
        <section className="border-b border-[#E5E0D5] pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
            Free planning suite
          </p>
          <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
            Plan your function
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Practical tools for families planning weddings, receptions, and celebrations.
          </p>
        </section>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.href}
                href={tool.href}
                className="group flex flex-col justify-between rounded-3xl border border-[#E5E0D5] bg-white p-6 shadow-xs transition hover:border-emerald hover:shadow-card"
              >
                <div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-pale text-emerald transition group-hover:bg-emerald group-hover:text-white">
                    <Icon size={20} />
                  </span>
                  <h2 className="mt-5 font-display text-2xl text-ink">{tool.title}</h2>
                  <p className="mt-2 text-xs leading-6 text-muted">{tool.desc}</p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald">
                  Open tool <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
