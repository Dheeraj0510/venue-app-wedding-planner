"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Plus, Sparkles, Trash2 } from "lucide-react";
import PublicNavbar from "@/components/venues/PublicNavbar";
import PublicFooter from "@/components/venues/PublicFooter";

const STORAGE_KEY = "venueapp_function_planner_v1";

const DEFAULT_TASKS = [
  { id: "1", phase: "Venue & Dates", title: "Pick auspicious Muhurtham dates", done: false },
  { id: "2", phase: "Venue & Dates", title: "Shortlist 3 wedding venues and compare", done: false },
  { id: "3", phase: "Venue & Dates", title: "Send enquiries and confirm venue booking", done: false },
  { id: "4", phase: "Catering & Decor", title: "Finalize vegetarian & tasting menu", done: false },
  { id: "5", phase: "Catering & Decor", title: "Approve mandap & stage floral palette", done: false },
  { id: "6", phase: "Invitations", title: "Create Save-the-Date card for family", done: false },
  { id: "7", phase: "Ceremony Week", title: "Confirm priest, musicians & guest rooms", done: false }
];

export default function FunctionPlannerPage() {
  const [tasks, setTasks] = useState(DEFAULT_TASKS);
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState("Venue & Dates");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setTasks(parsed);
      }
    } catch {}
  }, []);

  function persist(next) {
    setTasks(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }

  function addTask(event) {
    event.preventDefault();
    if (!title.trim()) return;
    persist([
      ...tasks,
      { id: String(Date.now()), phase, title: title.trim(), done: false }
    ]);
    setTitle("");
  }

  const completed = tasks.filter((t) => t.done).length;
  const pct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <PublicNavbar />

      <main className="mx-auto max-w-4xl space-y-8 px-5 py-10 sm:px-8">
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D5] pb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              Checklist & milestones
            </p>
            <h1 className="mt-2 font-display text-4xl text-emerald sm:text-5xl">
              Function Planner
            </h1>
            <p className="mt-2 text-sm text-muted">
              Keep track of your wedding milestones, saved automatically in your browser.
            </p>
          </div>

          <Link
            href="/save-the-date"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-xs font-semibold text-emerald hover:border-emerald"
          >
            <Sparkles size={14} className="text-gold" />
            Save-the-Date Card Maker
          </Link>
        </section>

        <div className="rounded-2xl border border-[#E5E0D5] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-ink">
              Progress: {completed} of {tasks.length} tasks done
            </span>
            <span className="text-emerald">{pct}%</span>
          </div>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#EFECE3]">
            <div
              className="h-full rounded-full bg-emerald transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <form onSubmit={addTask} className="flex flex-wrap gap-2.5 rounded-2xl border border-[#E5E0D5] bg-white p-4">
          <select
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
            className="rounded-xl border border-[#DFDBD0] bg-[#FAF8F3] px-3 py-2.5 text-xs font-medium outline-none focus:border-emerald"
          >
            <option value="Venue & Dates">Venue & Dates</option>
            <option value="Catering & Decor">Catering & Decor</option>
            <option value="Invitations">Invitations</option>
            <option value="Ceremony Week">Ceremony Week</option>
          </select>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a planning task..."
            className="min-w-[200px] flex-1 rounded-xl border border-[#DFDBD0] px-4 py-2.5 text-sm outline-none focus:border-emerald"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-light"
          >
            <Plus size={14} /> Add task
          </button>
        </form>

        <div className="space-y-2.5">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E0D5] bg-white px-5 py-3.5"
            >
              <button
                type="button"
                onClick={() =>
                  persist(tasks.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)))
                }
                className="flex flex-1 items-center gap-3 text-left"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                    task.done
                      ? "border-emerald bg-emerald text-white"
                      : "border-[#CFCAC0] bg-white"
                  }`}
                >
                  {task.done && <Check size={12} />}
                </span>
                <div>
                  <span
                    className={`block text-sm font-medium ${
                      task.done ? "text-muted line-through" : "text-ink"
                    }`}
                  >
                    {task.title}
                  </span>
                  <span className="text-[11px] text-gold">{task.phase}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => persist(tasks.filter((t) => t.id !== task.id))}
                aria-label="Delete task"
                className="rounded-lg p-1.5 text-muted hover:bg-[#FAF6EF] hover:text-red-700"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
