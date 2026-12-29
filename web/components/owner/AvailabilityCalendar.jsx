"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Ban,
  Building2,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Layers,
  Lock,
  Sparkles
} from "lucide-react";
import { apiRequest } from "../../lib/api";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LEGEND_ITEMS = [
  {
    key: "available",
    label: "Available",
    icon: CheckCircle2,
    chipClass: "border-[#DFDBD0] bg-[#FAF6EF] text-ink"
  },
  {
    key: "unavailable",
    label: "Unavailable",
    icon: Ban,
    chipClass: "border-[#CBC5B9] bg-[#E9E5DC] text-[#57544D]"
  },
  {
    key: "booked",
    label: "Booked",
    icon: CalendarCheck,
    chipClass: "border-emerald bg-emerald text-white"
  },
  {
    key: "held",
    label: "Held",
    icon: Clock3,
    chipClass: "border-gold bg-[#FBF0D6] text-[#7C5616]"
  }
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getTodayIndiaYmd() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(ist.getUTCDate())}`;
}

function getMaxIndiaYmd(todayYmd) {
  const [y, m, d] = todayYmd.split("-").map(Number);
  const totalMonths = y * 12 + (m - 1) + 18;
  const targetY = Math.floor(totalMonths / 12);
  const targetM = (totalMonths % 12) + 1;
  const lastDay = new Date(Date.UTC(targetY, targetM, 0)).getUTCDate();
  return `${targetY}-${pad2(targetM)}-${pad2(Math.min(d, lastDay))}`;
}

function shiftMonth(monthKey, delta) {
  const [y, m] = monthKey.split("-").map(Number);
  const total = y * 12 + (m - 1) + delta;
  const nextY = Math.floor(total / 12);
  const nextM = (total % 12) + 1;
  return `${nextY}-${pad2(nextM)}`;
}

function formatMonthHeading(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  }).format(d);
}

function buildCalendarGrid(monthKey) {
  const [y, m] = monthKey.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      ymd: `${y}-${pad2(m)}-${pad2(day)}`
    });
  }
  return cells;
}

function listDateRange(startYmd, endYmd, minYmd, maxYmd) {
  const [a, b] = startYmd <= endYmd ? [startYmd, endYmd] : [endYmd, startYmd];
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const cursor = new Date(Date.UTC(ay, am - 1, ad));
  const end = new Date(Date.UTC(by, bm - 1, bd));
  const out = [];

  while (cursor <= end) {
    const ymd = `${cursor.getUTCFullYear()}-${pad2(cursor.getUTCMonth() + 1)}-${pad2(
      cursor.getUTCDate()
    )}`;
    if (ymd >= minYmd && ymd <= maxYmd) {
      out.push(ymd);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return out;
}

function getDominantStatus(dayBlocks) {
  if (!dayBlocks || dayBlocks.length === 0) return "available";
  const statuses = new Set(dayBlocks.map((b) => b.status));
  if (statuses.has("booked")) return "booked";
  if (statuses.has("held")) return "held";
  return "unavailable";
}

function getStatusVisual(status) {
  if (status === "booked") {
    return {
      cell: "border-emerald bg-emerald text-white hover:bg-emerald-light",
      mutedText: "text-white/80",
      Icon: CalendarCheck,
      label: "Booked"
    };
  }
  if (status === "held") {
    return {
      cell: "border-gold bg-[#FBF0D6] text-[#6B4810] hover:border-[#9E7533]",
      mutedText: "text-[#8A6320]",
      Icon: Clock3,
      label: "Held"
    };
  }
  if (status === "unavailable") {
    return {
      cell: "border-[#CBC5B9] bg-[#E9E5DC] text-[#4C4942] hover:border-[#9F988A]",
      mutedText: "text-[#6D685E]",
      Icon: Ban,
      label: "Unavailable"
    };
  }
  return {
    cell: "border-[#E5E0D5] bg-[#FAF6EF] text-ink hover:border-emerald",
    mutedText: "text-muted",
    Icon: CheckCircle2,
    label: "Available"
  };
}

export default function AvailabilityCalendar() {
  const todayYmd = useMemo(() => getTodayIndiaYmd(), []);
  const maxYmd = useMemo(() => getMaxIndiaYmd(todayYmd), [todayYmd]);
  const initialMonth = todayYmd.slice(0, 7);

  const [venues, setVenues] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [selectedHallId, setSelectedHallId] = useState("all"); // hallId or "all"
  const [monthKey, setMonthKey] = useState(initialMonth);
  const [hallsData, setHallsData] = useState([]);
  const [selectedDates, setSelectedDates] = useState([]);
  const [lastClickedYmd, setLastClickedYmd] = useState(null);
  const [dragOriginYmd, setDragOriginYmd] = useState(null);
  const [slot, setSlot] = useState("full");
  const [note, setNote] = useState("");
  const [loadingVenues, setLoadingVenues] = useState(true);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const gridButtonRefs = useRef(new Map());

  useEffect(() => {
    let active = true;
    apiRequest("/venues/mine")
      .then((res) => {
        if (!active) return;
        const list = res.venues || [];
        setVenues(list);
        if (list.length > 0) {
          setSelectedVenueId(list[0]._id);
          const firstHall = list[0].halls?.[0];
          setSelectedHallId(
            list[0].halls?.length > 1 ? "all" : firstHall?._id || "all"
          );
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingVenues(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const loadMonthOverview = useCallback(async (venueId, targetMonth) => {
    if (!venueId) return;
    setLoadingMonth(true);
    setError("");
    try {
      const res = await apiRequest(
        `/venues/mine/${venueId}/availability?month=${targetMonth}`
      );
      setHallsData(res.halls || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMonth(false);
    }
  }, []);

  useEffect(() => {
    if (selectedVenueId) {
      loadMonthOverview(selectedVenueId, monthKey);
    }
  }, [selectedVenueId, monthKey, loadMonthOverview]);

  useEffect(() => {
    function handleWindowMouseUp() {
      setDragOriginYmd(null);
    }
    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => window.removeEventListener("mouseup", handleWindowMouseUp);
  }, []);

  function handleVenueChange(nextVenueId) {
    setSelectedVenueId(nextVenueId);
    setSelectedDates([]);
    setLastClickedYmd(null);
    setError("");
    setSuccessMsg("");
    const venue = venues.find((v) => v._id === nextVenueId);
    const hallCount = venue?.halls?.length || 0;
    setSelectedHallId(hallCount === 1 ? venue.halls[0]._id : "all");
  }

  const activeHall = useMemo(
    () => hallsData.find((h) => h.id === selectedHallId) || null,
    [hallsData, selectedHallId]
  );

  const isOverviewMode = selectedHallId === "all" && hallsData.length > 1;
  const effectiveHall = isOverviewMode ? null : activeHall || hallsData[0] || null;

  const blocksByDateForHall = useMemo(() => {
    const map = new Map();
    if (!effectiveHall) return map;
    for (const block of effectiveHall.blocks || []) {
      if (!map.has(block.date)) {
        map.set(block.date, []);
      }
      map.get(block.date).push(block);
    }
    return map;
  }, [effectiveHall]);

  const calendarCells = useMemo(() => buildCalendarGrid(monthKey), [monthKey]);
  const editableDatesInMonth = useMemo(
    () =>
      calendarCells
        .filter((cell) => cell && cell.ymd >= todayYmd && cell.ymd <= maxYmd)
        .map((cell) => cell.ymd),
    [calendarCells, todayYmd, maxYmd]
  );

  function isEditableDate(ymd) {
    return ymd >= todayYmd && ymd <= maxYmd;
  }

  function handleDateMouseDown(event, ymd) {
    if (isOverviewMode || !isEditableDate(ymd)) return;
    if (event.shiftKey && lastClickedYmd) {
      const range = listDateRange(lastClickedYmd, ymd, todayYmd, maxYmd);
      setSelectedDates((prev) => Array.from(new Set([...prev, ...range])).sort());
      setLastClickedYmd(ymd);
      return;
    }
    setDragOriginYmd(ymd);
  }

  function handleDateMouseEnter(ymd) {
    if (!dragOriginYmd || isOverviewMode || !isEditableDate(ymd)) return;
    const range = listDateRange(dragOriginYmd, ymd, todayYmd, maxYmd);
    setSelectedDates(range);
  }

  function handleDateClick(event, ymd) {
    if (isOverviewMode || !isEditableDate(ymd)) return;
    setSuccessMsg("");
    setError("");

    if (event.shiftKey && lastClickedYmd) {
      const range = listDateRange(lastClickedYmd, ymd, todayYmd, maxYmd);
      setSelectedDates((prev) => Array.from(new Set([...prev, ...range])).sort());
      setLastClickedYmd(ymd);
      return;
    }

    // If a drag just spanned multiple dates, keep that range intact.
    if (dragOriginYmd && dragOriginYmd !== ymd) {
      return;
    }

    setSelectedDates((prev) =>
      prev.includes(ymd) ? prev.filter((item) => item !== ymd) : [...prev, ymd].sort()
    );
    setLastClickedYmd(ymd);
  }

  function handleDateKeyDown(event, ymd) {
    const offsets = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7
    };
    const delta = offsets[event.key];
    if (!delta) return;

    event.preventDefault();
    const [y, m, d] = ymd.split("-").map(Number);
    const nextDate = new Date(Date.UTC(y, m - 1, d + delta));
    const nextYmd = `${nextDate.getUTCFullYear()}-${pad2(nextDate.getUTCMonth() + 1)}-${pad2(
      nextDate.getUTCDate()
    )}`;
    const nextBtn = gridButtonRefs.current.get(nextYmd);
    if (nextBtn && !nextBtn.disabled) {
      nextBtn.focus();
    }
  }

  async function applyAvailabilityChange(nextStatus) {
    if (!effectiveHall || selectedDates.length === 0) return;

    setError("");
    setSuccessMsg("");

    if (selectedDates.length > 90) {
      setError("You can update at most 90 dates at a time.");
      return;
    }

    const snapshot = hallsData;
    const targetDateSet = new Set(selectedDates);
    const trimmedNote = note.trim();

    // Optimistic update on local state
    setHallsData((prev) =>
      prev.map((hall) => {
        if (hall.id !== effectiveHall.id) return hall;
        const remaining = (hall.blocks || []).filter(
          (b) => !(targetDateSet.has(b.date) && b.slot === slot)
        );
        if (nextStatus === "available") {
          return { ...hall, blocks: remaining };
        }
        const added = selectedDates.map((date) => ({
          date,
          slot,
          status: nextStatus,
          source: "owner",
          note: nextStatus === "booked" ? trimmedNote : ""
        }));
        return { ...hall, blocks: [...remaining, ...added] };
      })
    );

    setSaving(true);
    try {
      await apiRequest(`/halls/${effectiveHall.id}/availability`, {
        method: "PUT",
        body: JSON.stringify({
          dates: selectedDates,
          slot,
          status: nextStatus,
          ...(nextStatus === "booked" && trimmedNote ? { note: trimmedNote } : {})
        })
      });

      // Refresh authoritative month blocks from server
      await loadMonthOverview(selectedVenueId, monthKey);
      setSuccessMsg(
        `Updated ${selectedDates.length} ${selectedDates.length === 1 ? "date" : "dates"} (${slot}) to ${nextStatus}.`
      );
      setSelectedDates([]);
      if (nextStatus === "booked") {
        setNote("");
      }
    } catch (err) {
      // Roll back optimistic state on 409 conflict or validation failure
      setHallsData(snapshot);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const selectedDateDetails = useMemo(() => {
    if (selectedDates.length === 0 || !effectiveHall) return [];
    return selectedDates.map((ymd) => ({
      ymd,
      blocks: blocksByDateForHall.get(ymd) || []
    }));
  }, [selectedDates, effectiveHall, blocksByDateForHall]);

  if (loadingVenues) {
    return (
      <div className="space-y-6">
        <div className="h-12 w-72 animate-pulse rounded-2xl bg-white/80" />
        <div className="h-96 animate-pulse rounded-3xl border border-[#E5E0D5] bg-white/75" />
      </div>
    );
  }

  if (venues.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-[#D8D3C6] bg-white/75 px-6 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-pale text-emerald">
          <Building2 size={22} />
        </div>
        <h2 className="mt-5 font-display text-2xl text-ink">Create a venue first</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
          Once you add a venue and at least one hall or lawn, you can manage dates and offline
          bookings here.
        </p>
        <Link
          href="/owner/venues/new"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-light"
        >
          Add your venue
        </Link>
      </div>
    );
  }

  const canGoPrevMonth = monthKey > initialMonth;
  const canGoNextMonth = monthKey < maxYmd.slice(0, 7);

  return (
    <div className="space-y-7">
      {/* Controls & Selectors */}
      <div className="grid gap-4 rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-6">
        <label className="block">
          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            Venue
          </span>
          <select
            value={selectedVenueId}
            onChange={(e) => handleVenueChange(e.target.value)}
            className="w-full rounded-xl border border-[#DFDBD0] bg-ivory/60 px-4 py-3 text-sm font-medium text-ink outline-none focus:border-emerald"
          >
            {venues.map((v) => (
              <option key={v._id} value={v._id}>
                {v.name} {v.city ? `(${v.city})` : ""}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-gold">
            Hall / Space
          </span>
          {hallsData.length === 0 && !loadingMonth ? (
            <p className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F3] px-4 py-3 text-xs text-muted">
              No halls added to this venue yet.{" "}
              <Link href={`/owner/venues/${selectedVenueId}`} className="font-semibold text-emerald underline">
                Add halls
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {hallsData.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedHallId("all");
                    setSelectedDates([]);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                    isOverviewMode
                      ? "border-emerald bg-emerald text-white"
                      : "border-[#DFDBD0] bg-[#FAF8F3] text-ink hover:border-emerald"
                  }`}
                >
                  <Layers size={14} />
                  All halls overview
                </button>
              )}
              {hallsData.map((hall) => {
                const active = effectiveHall?.id === hall.id && !isOverviewMode;
                return (
                  <button
                    key={hall.id}
                    type="button"
                    onClick={() => {
                      setSelectedHallId(hall.id);
                      setSelectedDates([]);
                      setError("");
                    }}
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? "border-emerald bg-emerald text-white"
                        : "border-[#DFDBD0] bg-white text-ink hover:border-emerald"
                    }`}
                  >
                    {hall.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Always-visible Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E3D9] bg-white/80 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {LEGEND_ITEMS.map(({ key, label, icon: Icon, chipClass }) => (
            <span
              key={key}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${chipClass}`}
            >
              <Icon size={13} />
              {label}
            </span>
          ))}
        </div>
        <p className="text-xs text-muted">
          {isOverviewMode
            ? "Select an individual hall above to block or unblock dates."
            : "Click or tap dates to multi-select; shift-click or drag for a range."}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#E6C3BE] bg-[#FDF1EF] px-5 py-4 text-sm text-[#8D2F26]"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[#BDD7C9] bg-[#E8F2EC] px-5 py-3.5 text-xs font-semibold text-emerald">
          <Sparkles size={15} className="text-gold" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Calendar Card */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-card sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFECE4] pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">
              {isOverviewMode ? "All halls overview" : effectiveHall?.name || "Calendar"}
            </p>
            <h2 className="mt-1 font-display text-2xl text-emerald sm:text-3xl">
              {formatMonthHeading(monthKey)}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {!isOverviewMode && editableDatesInMonth.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedDates((prev) =>
                    prev.length === editableDatesInMonth.length ? [] : editableDatesInMonth
                  )
                }
                className="rounded-xl border border-[#DFDBD0] bg-[#FAF8F3] px-3 py-2 text-xs font-medium text-ink transition hover:border-emerald"
              >
                {selectedDates.length === editableDatesInMonth.length
                  ? "Deselect month"
                  : "Select month"}
              </button>
            )}
            <button
              type="button"
              disabled={!canGoPrevMonth}
              onClick={() => setMonthKey((prev) => shiftMonth(prev, -1))}
              aria-label="Previous month"
              className="rounded-xl border border-[#DFDBD0] p-2.5 text-ink transition hover:border-emerald disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              disabled={!canGoNextMonth}
              onClick={() => setMonthKey((prev) => shiftMonth(prev, 1))}
              aria-label="Next month"
              className="rounded-xl border border-[#DFDBD0] p-2.5 text-ink transition hover:border-emerald disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="mt-5 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          {WEEKDAYS.map((dayName) => (
            <div key={dayName} className="py-1.5">
              {dayName}
            </div>
          ))}
        </div>

        {/* Loading Skeleton or Month Grid */}
        {loadingMonth ? (
          <div className="mt-2 grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, idx) => (
              <div
                key={idx}
                className="h-20 animate-pulse rounded-2xl border border-[#ECE8DF] bg-[#FAF8F3] sm:h-24"
              />
            ))}
          </div>
        ) : hallsData.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted">
            Add at least one hall to this venue to start managing availability.
          </div>
        ) : (
          <div
            role="grid"
            aria-label={`Availability calendar for ${formatMonthHeading(monthKey)}`}
            className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2.5 select-none"
          >
            {calendarCells.map((cell, index) => {
              if (!cell) {
                return <div key={`empty-${index}`} className="h-20 sm:h-24" aria-hidden="true" />;
              }

              const { day, ymd } = cell;
              const isToday = ymd === todayYmd;
              const editable = isEditableDate(ymd);

              if (isOverviewMode) {
                return (
                  <div
                    key={ymd}
                    className={`flex h-20 flex-col justify-between rounded-2xl border p-2 sm:h-24 sm:p-2.5 ${
                      !editable
                        ? "border-[#ECE8DF] bg-[#F7F4EC]/70 opacity-50"
                        : isToday
                          ? "border-emerald bg-[#FAF6EF] ring-2 ring-emerald/25"
                          : "border-[#E5E0D5] bg-[#FAF6EF]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink">{day}</span>
                      {isToday && (
                        <span className="hidden rounded-full bg-emerald px-1.5 py-0.5 text-[9px] font-semibold text-white sm:inline">
                          Today
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 overflow-hidden">
                      {hallsData.slice(0, 3).map((hall) => {
                        const hallBlocks = (hall.blocks || []).filter((b) => b.date === ymd);
                        const dom = getDominantStatus(hallBlocks);
                        const vis = getStatusVisual(dom);
                        const Icon = vis.Icon;
                        return (
                          <button
                            key={hall.id}
                            type="button"
                            onClick={() => {
                              setSelectedHallId(hall.id);
                              if (editable) setSelectedDates([ymd]);
                            }}
                            title={`${hall.name}: ${vis.label}`}
                            className={`flex w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${vis.cell}`}
                          >
                            <Icon size={10} className="shrink-0" />
                            <span className="truncate">{hall.name}</span>
                          </button>
                        );
                      })}
                      {hallsData.length > 3 && (
                        <span className="block text-[9px] text-muted">
                          +{hallsData.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              }

              const dayBlocks = blocksByDateForHall.get(ymd) || [];
              const dominant = getDominantStatus(dayBlocks);
              const visual = getStatusVisual(dominant);
              const DominantIcon = visual.Icon;
              const isSelected = selectedDates.includes(ymd);
              const hasBookingLock = dayBlocks.some((b) => b.source === "booking");

              const ariaSummary =
                dayBlocks.length === 0
                  ? "Available"
                  : dayBlocks.map((b) => `${b.slot} ${b.status}`).join(", ");

              return (
                <button
                  key={ymd}
                  ref={(el) => {
                    if (el) gridButtonRefs.current.set(ymd, el);
                    else gridButtonRefs.current.delete(ymd);
                  }}
                  type="button"
                  disabled={!editable || saving}
                  aria-label={`${ymd}, ${ariaSummary}`}
                  aria-pressed={isSelected}
                  onMouseDown={(e) => handleDateMouseDown(e, ymd)}
                  onMouseEnter={() => handleDateMouseEnter(ymd)}
                  onClick={(e) => handleDateClick(e, ymd)}
                  onKeyDown={(e) => handleDateKeyDown(e, ymd)}
                  className={`relative flex h-20 flex-col justify-between rounded-2xl border p-2 text-left transition sm:h-24 sm:p-2.5 ${
                    !editable
                      ? "cursor-not-allowed border-[#ECE8DF] bg-[#F6F3EC] text-muted/50 opacity-55"
                      : visual.cell
                  } ${
                    isSelected
                      ? "ring-2 ring-gold ring-offset-2 ring-offset-white"
                      : isToday
                        ? "ring-2 ring-emerald/35"
                        : ""
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-xs font-semibold sm:text-sm">{day}</span>
                    <div className="flex items-center gap-1">
                      {hasBookingLock && (
                        <Lock size={11} aria-label="Booking locked" className="opacity-85" />
                      )}
                      {isToday && (
                        <span
                          className={`hidden rounded-full px-1.5 py-0.5 text-[9px] font-semibold sm:inline ${
                            dominant === "booked"
                              ? "bg-white/20 text-white"
                              : "bg-emerald text-white"
                          }`}
                        >
                          Today
                        </span>
                      )}
                    </div>
                  </div>

                  {dayBlocks.length === 0 ? (
                    <div className={`flex items-center gap-1 text-[10px] ${visual.mutedText}`}>
                      <DominantIcon size={12} className="shrink-0" />
                      <span className="hidden sm:inline">Available</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {dayBlocks.map((b) => {
                        const slotVis = getStatusVisual(b.status);
                        const SlotIcon = slotVis.Icon;
                        return (
                          <span
                            key={`${b.date}-${b.slot}`}
                            className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                              dominant === "booked"
                                ? "bg-white/15 text-white"
                                : "bg-white/80 text-ink"
                            }`}
                          >
                            <SlotIcon size={9} />
                            {b.slot === "full" ? "Full" : b.slot === "day" ? "Day" : "Eve"}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </motion.section>

      {/* Action Bar & Selected Dates Details */}
      {!isOverviewMode && effectiveHall && (
        <section className="rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
                  {selectedDates.length === 0
                    ? "Select dates above to update"
                    : `${selectedDates.length} ${
                        selectedDates.length === 1 ? "date" : "dates"
                      } selected`}
                </span>
                {selectedDates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDates([])}
                    className="text-xs font-medium text-muted underline underline-offset-2 hover:text-ink"
                  >
                    Clear selection
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-ink">Slot:</span>
                {[
                  { value: "full", label: "Full day" },
                  { value: "day", label: "Day" },
                  { value: "evening", label: "Evening" }
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSlot(opt.value)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      slot === opt.value
                        ? "border-emerald bg-emerald-pale text-emerald"
                        : "border-[#DFDBD0] bg-white text-muted hover:text-ink"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 lg:max-w-xl">
              <input
                type="text"
                maxLength={200}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional offline booking note (e.g. Sharma family reception — advance paid)"
                className="w-full rounded-xl border border-[#DFDBD0] bg-[#FAF8F3] px-4 py-2.5 text-xs outline-none focus:border-emerald"
              />

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={selectedDates.length === 0 || saving}
                  onClick={() => applyAvailabilityChange("unavailable")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBC5B9] bg-[#E9E5DC] px-4 py-2.5 text-xs font-semibold text-[#4C4942] transition hover:bg-[#DDD7CB] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Ban size={14} />
                  Mark unavailable
                </button>

                <button
                  type="button"
                  disabled={selectedDates.length === 0 || saving}
                  onClick={() => applyAvailabilityChange("booked")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-light disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CalendarCheck size={14} />
                  Mark booked (offline)
                </button>

                <button
                  type="button"
                  disabled={selectedDates.length === 0 || saving}
                  onClick={() => applyAvailabilityChange("available")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DFDBD0] bg-[#FAF6EF] px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-emerald disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 size={14} className="text-emerald" />
                  Make available
                </button>
              </div>
            </div>
          </div>

          {selectedDateDetails.some((d) => d.blocks.length > 0) && (
            <div className="mt-5 border-t border-[#F0EDE5] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Existing blocks on selected dates
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {selectedDateDetails
                  .filter((d) => d.blocks.length > 0)
                  .map((d) => (
                    <div
                      key={d.ymd}
                      className="rounded-xl bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-ink"
                    >
                      <span className="font-semibold">{d.ymd}:</span>{" "}
                      {d.blocks.map((b, i) => (
                        <span key={`${b.slot}-${i}`} className="ml-1.5 inline-block">
                          <strong className="capitalize">{b.slot}</strong> ({b.status}
                          {b.source === "booking" ? ", platform booking" : ""}
                          {b.note ? ` — "${b.note}"` : ""})
                        </span>
                      ))}
                    </div>
                  ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
