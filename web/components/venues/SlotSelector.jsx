"use client";

import { useState } from "react";
import { Sun, Moon, Calendar, Check } from "lucide-react";

const SLOT_OPTIONS = [
  { value: "full", label: "Full day", icon: Calendar, description: "Day & Evening" },
  { value: "day", label: "Day", icon: Sun, description: "Morning to afternoon" },
  { value: "evening", label: "Evening", icon: Moon, description: "Late afternoon to night" },
];

export default function SlotSelector({
  dayInfo,
  selectedSlot,
  onSlotSelect,
  disabled = false,
}) {
  const [hoveredSlot, setHoveredSlot] = useState(null);

  if (!dayInfo || dayInfo.status === "unavailable") {
    return null;
  }

  const availableSlots = SLOT_OPTIONS.filter((slot) => {
    if (slot.value === "full") return dayInfo.day && dayInfo.evening;
    if (slot.value === "day") return dayInfo.day;
    if (slot.value === "evening") return dayInfo.evening;
    return false;
  });

  if (availableSlots.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#E5E0D5] bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-ink">Select time slot</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {SLOT_OPTIONS.map((slot) => {
          const isAvailable = (() => {
            if (slot.value === "full") return dayInfo.day && dayInfo.evening;
            if (slot.value === "day") return dayInfo.day;
            if (slot.value === "evening") return dayInfo.evening;
            return false;
          })();
          const isSelected = selectedSlot === slot.value;
          const Icon = slot.icon;

          return (
            <button
              key={slot.value}
              type="button"
              disabled={!isAvailable || disabled}
              onClick={() => isAvailable && onSlotSelect(slot.value)}
              onMouseEnter={() => setHoveredSlot(slot.value)}
              onMouseLeave={() => setHoveredSlot(null)}
              aria-pressed={isSelected}
              className={`relative flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition ${
                !isAvailable
                  ? "cursor-not-allowed opacity-40 border-[#ECE8DF] bg-[#F6F3EC] text-muted"
                  : isSelected
                  ? "border-emerald bg-emerald-pale/50 text-emerald ring-2 ring-emerald/20"
                  : "border-[#DFDBD0] bg-white hover:border-emerald hover:bg-emerald-pale/30 text-ink"
              }`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <Icon size={20} className="shrink-0" />
                <span className="font-semibold">{slot.label}</span>
                {isSelected && <Check size={16} className="text-emerald" />}
              </div>
              <p className="text-xs text-muted">{slot.description}</p>
              {!isAvailable && (
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-red-600">
                  Not available
                </span>
              )}
            </button>
          );
        })}
      </div>
      {selectedSlot && (
        <p className="mt-3 text-sm text-emerald font-medium">
          Selected: <strong>{SLOT_OPTIONS.find((s) => s.value === selectedSlot)?.label}</strong>
        </p>
      )}
    </div>
  );
}