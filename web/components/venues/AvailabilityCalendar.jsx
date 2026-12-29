"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, CheckCircle2, Ban, AlertCircle, RotateCcw, Loader2 } from "lucide-react";
import { getAvailability } from "../../lib/venuesApi";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LEGEND_ITEMS = [
  {
    key: "available",
    label: "Available",
    icon: CheckCircle2,
    chipClass: "border-[#DFDBD0] bg-[#FAF6EF] text-ink",
  },
  {
    key: "limited",
    label: "Limited",
    icon: AlertCircle,
    chipClass: "border-gold bg-[#FBF0D6] text-[#7C5616]",
  },
  {
    key: "unavailable",
    label: "Unavailable",
    icon: Ban,
    chipClass: "border-[#CBC5B9] bg-[#E9E5DC] text-[#57544D]",
  },
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getTodayIndiaYmd() {
  const ist = new Date(Date.now() + 330 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${pad2(ist.getUTCMonth() + 1)}-${pad2(ist.getUTCDate())}`;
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
    timeZone: "UTC",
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
      ymd: `${y}-${pad2(m)}-${pad2(day)}`,
    });
  }
  return cells;
}

function getStatusVisual(status) {
  if (status === "unavailable") {
    return {
      cell: "border-[#CBC5B9] bg-[#E9E5DC] text-[#4C4942] hover:border-[#9F988A]",
      mutedText: "text-[#6D685E]",
      Icon: Ban,
      label: "Unavailable",
    };
  }
  if (status === "limited") {
    return {
      cell: "border-gold bg-[#FBF0D6] text-[#6B4810] hover:border-[#9E7533]",
      mutedText: "text-[#8A6320]",
      Icon: AlertCircle,
      label: "Limited",
    };
  }
  return {
    cell: "border-[#E5E0D5] bg-[#FAF6EF] text-ink hover:border-emerald",
    mutedText: "text-muted",
    Icon: CheckCircle2,
    label: "Available",
  };
}

export default function AvailabilityCalendar({
  slug,
  selectedDate,
  selectedSlot,
  onDateSelect,
  onSlotSelect,
  disabled = false,
}) {
  const todayYmd = useMemo(() => getTodayIndiaYmd(), []);
  const initialMonth = todayYmd.slice(0, 7);

  const [monthKey, setMonthKey] = useState(initialMonth);
  const [availabilityData, setAvailabilityData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loadedMonths, setLoadedMonths] = useState(new Set());

  const loadMonth = useCallback(async (targetMonth) => {
    if (loadedMonths.has(targetMonth)) return;
    setLoading(true);
    setError("");
    try {
      const res = await getAvailability(slug, targetMonth);
      if (res.success) {
        const daysMap = new Map();
        res.data.days.forEach((d) => daysMap.set(d.date, d));
        setAvailabilityData((prev) => ({ ...prev, [targetMonth]: daysMap }));
        setLoadedMonths((prev) => new Set(prev).add(targetMonth));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug, loadedMonths]);

  useEffect(() => {
    loadMonth(monthKey);
  }, [monthKey, loadMonth]);

  const canGoPrevMonth = monthKey > initialMonth;
  const maxYmd = `${new Date().getFullYear() + 2}-${pad2(new Date().getMonth() + 1)}`;
  const canGoNextMonth = monthKey < maxYmd.slice(0, 7);

  const calendarCells = useMemo(() => buildCalendarGrid(monthKey), [monthKey]);
  const monthData = availabilityData[monthKey] || new Map();

  function handlePrevMonth() {
    if (canGoPrevMonth) {
      const prev = shiftMonth(monthKey, -1);
      setMonthKey(prev);
      loadMonth(prev);
    }
  }

  function handleNextMonth() {
    if (canGoNextMonth) {
      const next = shiftMonth(monthKey, 1);
      setMonthKey(next);
      loadMonth(next);
    }
  }

  function handleDateClick(ymd) {
    if (disabled) return;
    const dayInfo = monthData.get(ymd);
    if (!dayInfo) return;
    if (dayInfo.status === "unavailable") return;
    if (ymd < todayYmd) return;
    onDateSelect(ymd, dayInfo);
  }

  function handleRetry() {
    setError("");
    loadMonth(monthKey);
  }

  if (loading && monthData.size === 0) {
    return (
      <div className="rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-sm">
        <div className="mb-5 border-b border-[#EFECE4] pb-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Availability</p>
          <h2 className="mt-1 font-display text-2xl text-emerald">{formatMonthHeading(monthKey)}</h2>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              {day}
            </div>
          ))}
          {Array.from({ length: 35 }).map((_, idx) => (
            <div key={idx} className="h-20 animate-pulse rounded-2xl border border-[#ECE8DF] bg-[#FAF8F3]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#E5E0D5] bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#EFECE4] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Availability</p>
          <h2 className="mt-1 font-display text-2xl text-emerald">{formatMonthHeading(monthKey)}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canGoPrevMonth || loading}
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="rounded-xl border border-[#DFDBD0] p-2.5 text-ink transition hover:border-emerald disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            disabled={!canGoNextMonth || loading}
            onClick={handleNextMonth}
            aria-label="Next month"
            className="rounded-xl border border-[#DFDBD0] p-2.5 text-ink transition hover:border-emerald disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center gap-3 rounded-2xl border border-[#E6C3BE] bg-[#FDF1EF] px-5 py-4 text-sm text-[#8D2F26]"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={handleRetry}
            className="flex items-center gap-1.5 rounded-xl border border-[#E6C3BE] bg-white px-3 py-1.5 text-xs font-semibold text-[#8D2F26] transition hover:bg-[#FDF1EF]"
          >
            <RotateCcw size={14} /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1.5">
            {day}
          </div>
        ))}
      </div>

      <div role="grid" aria-label={`Availability calendar for ${formatMonthHeading(monthKey)}`} className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2.5 select-none">
        {calendarCells.map((cell, index) => {
          if (!cell) {
            return <div key={`empty-${index}`} className="h-20 sm:h-24" aria-hidden="true" />;
          }

          const { day, ymd } = cell;
          const dayInfo = monthData.get(ymd);
          const isToday = ymd === todayYmd;
          const isPast = ymd < todayYmd;
          const isFuture = !dayInfo && ymd > todayYmd;
          const status = dayInfo?.status || (isPast ? "unavailable" : "unavailable");
          const visual = getStatusVisual(status);
          const DominantIcon = visual.Icon;
          const isSelected = selectedDate === ymd;
          const dayAvailable = dayInfo?.day === true;
          const eveningAvailable = dayInfo?.evening === true;

          if (isPast) {
            return (
              <div
                key={ymd}
                className="flex h-20 flex-col justify-between rounded-2xl border p-2 opacity-40 sm:h-24 sm:p-2.5"
                style={{ borderColor: "#ECE8DF", backgroundColor: "#F6F3EC" }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">{day}</span>
                  {isToday && (
                    <span className="hidden rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-semibold text-white sm:inline">
                      Today
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted/50">
                  <DominantIcon size={12} className="shrink-0" />
                  <span className="hidden sm:inline">{visual.label}</span>
                </div>
              </div>
            );
          }

          if (isFuture || !dayInfo) {
            return (
              <div
                key={ymd}
                className="flex h-20 flex-col justify-between rounded-2xl border p-2 sm:h-24 sm:p-2.5"
                style={{ borderColor: "#ECE8DF", backgroundColor: "#FAF8F3" }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted">{day}</span>
                  {isToday && (
                    <span className="hidden rounded-full bg-emerald px-1.5 py-0.5 text-[9px] font-semibold text-white sm:inline">
                      Today
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 text-[10px] text-muted/50">
                  <Loader2 size={12} className="shrink-0 animate-spin text-muted" />
                  <span className="hidden sm:inline">Loading...</span>
                </div>
              </div>
            );
          }

          return (
            <button
              key={ymd}
              type="button"
              disabled={status === "unavailable" || disabled}
              onClick={() => handleDateClick(ymd)}
              aria-label={`${ymd}, ${visual.label}${dayAvailable ? ", day available" : ""}${eveningAvailable ? ", evening available" : ""}`}
              aria-pressed={isSelected}
              className={`relative flex h-20 flex-col justify-between rounded-2xl border p-2 text-left transition sm:h-24 sm:p-2.5 ${
                status === "unavailable"
                  ? "cursor-not-allowed opacity-50"
                  : visual.cell
              } ${isSelected ? "ring-2 ring-gold ring-offset-2 ring-offset-white" : isToday ? "ring-2 ring-emerald/35" : ""}`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-xs font-semibold sm:text-sm">{day}</span>
                <div className="flex items-center gap-1">
                  {isToday && (
                    <span
                      className={`hidden rounded-full px-1.5 py-0.5 text-[9px] font-semibold sm:inline ${
                        status === "unavailable" ? "bg-white/20 text-white" : "bg-emerald text-white"
                      }`}
                    >
                      Today
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <DominantIcon size={12} className="shrink-0" />
                <span className="hidden sm:inline text-[10px] font-medium">{visual.label}</span>
              </div>

              {status === "limited" && (
                <div className="mt-1 flex items-center gap-1 text-[10px] font-medium">
                  {dayAvailable && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-pale/50 px-1.5 py-0.5 text-emerald">
                      <CheckCircle2 size={9} /> Day
                    </span>
                  )}
                  {eveningAvailable && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-gold/10 px-1.5 py-0.5 text-[#7C5616]">
                      <Loader2 size={9} /> Eve
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E7E3D9] bg-white/80 px-5 py-3.5">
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
      </div>
    </div>
  );
}