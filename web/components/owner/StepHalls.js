"use client";

import { useState } from "react";
import { Check, Pencil, Plus, Trash2, Wind, X } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { formatINR, HALL_TYPES } from "../../lib/constants";

const EMPTY_HALL = {
  name: "",
  type: "hall",
  capacity: "",
  price: "",
  isAC: false
};

export default function StepHalls({
  venueId,
  maxCapacity,
  onMaxCapacityChange,
  halls,
  onHallsChange,
  fieldErrors
}) {
  const [form, setForm] = useState(EMPTY_HALL);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit(hall) {
    setEditingId(hall._id);
    setForm({
      name: hall.name,
      type: hall.type,
      capacity: String(hall.capacity),
      price: String(hall.price),
      isAC: Boolean(hall.isAC)
    });
    setFormError("");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_HALL);
    setFormError("");
  }

  async function handleSaveHall(event) {
    event.preventDefault();
    setFormError("");

    const capacityNum = Number(form.capacity);
    const priceNum = Number(form.price);

    if (!form.name.trim()) {
      setFormError("Please enter a name for this hall or lawn.");
      return;
    }
    if (!Number.isInteger(capacityNum) || capacityNum < 1) {
      setFormError("Capacity must be a whole number of at least 1 guest.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setFormError("Base price must be 0 or greater.");
      return;
    }

    setBusy(true);
    try {
      const payload = {
        name: form.name.trim(),
        type: form.type,
        capacity: capacityNum,
        price: priceNum,
        isAC: form.isAC
      };

      if (editingId) {
        const res = await apiRequest(`/venues/${venueId}/halls/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload)
        });
        onHallsChange(
          halls.map((item) => (item._id === editingId ? res.hall : item)),
          res.venue
        );
        setEditingId(null);
      } else {
        const res = await apiRequest(`/venues/${venueId}/halls`, {
          method: "POST",
          body: JSON.stringify(payload)
        });
        onHallsChange([...halls, res.hall], res.venue);
      }

      setForm(EMPTY_HALL);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteHall(hallId) {
    setFormError("");
    setBusy(true);
    try {
      const res = await apiRequest(`/venues/${venueId}/halls/${hallId}`, {
        method: "DELETE"
      });
      onHallsChange(
        halls.filter((item) => item._id !== hallId),
        res.venue
      );
      if (editingId === hallId) {
        cancelEdit();
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <label className="block max-w-xs">
          <span className="mb-2 block text-xs font-semibold text-ink">
            Overall maximum guest capacity
          </span>
          <input
            type="number"
            min={1}
            value={maxCapacity}
            onChange={(e) => onMaxCapacityChange(e.target.value)}
            placeholder="e.g. 600"
            className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm outline-none transition focus:border-emerald"
          />
        </label>
        {fieldErrors.maxCapacity && (
          <p className="mt-1.5 text-xs text-red-700">{fieldErrors.maxCapacity}</p>
        )}
        <p className="mt-1.5 text-xs text-muted">
          Combined capacity across your primary event spaces.
        </p>
      </div>

      <div className="border-t border-[#ECE8DD] pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl text-ink">Halls & lawns</h3>
            <p className="mt-1 text-xs text-muted">
              Add at least one hall, banquet, or wedding lawn. Starting price is automatically
              calculated from your spaces and packages.
            </p>
          </div>
          <span className="rounded-full bg-[#F5F2EA] px-3 py-1 text-xs font-medium text-ink">
            {halls.length} {halls.length === 1 ? "space" : "spaces"}
          </span>
        </div>

        {halls.length > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {halls.map((hall) => (
              <div
                key={hall._id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#E5E0D5] bg-[#FAF8F3] p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{hall.name}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted">
                      {hall.type}
                    </span>
                    {hall.isAC && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-pale px-2 py-0.5 text-[11px] font-medium text-emerald">
                        <Wind size={11} /> AC
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Up to <strong className="text-ink">{hall.capacity}</strong> guests &middot;{" "}
                    <strong className="text-emerald">{formatINR(hall.price)}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(hall)}
                    disabled={busy}
                    aria-label={`Edit ${hall.name}`}
                    className="rounded-lg p-1.5 text-muted transition hover:bg-white hover:text-emerald"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteHall(hall._id)}
                    disabled={busy}
                    aria-label={`Delete ${hall.name}`}
                    className="rounded-lg p-1.5 text-muted transition hover:bg-white hover:text-red-700"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={handleSaveHall}
          className="mt-6 rounded-2xl border border-[#E5E0D5] bg-[#FCFAF6] p-5"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
            {editingId ? "Edit space" : "Add a hall or lawn"}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Space name</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Sheesh Mahal Courtyard"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Space type</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              >
                {HALL_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Guest capacity</span>
              <input
                type="number"
                min={1}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                placeholder="350"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Base rental price (INR)</span>
              <input
                type="number"
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="150000"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>
          </div>

          <label className="mt-4 inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.isAC}
              onChange={(e) => setForm({ ...form, isAC: e.target.checked })}
              className="h-4 w-4 rounded border-[#CFCAC0] accent-emerald"
            />
            Air-conditioned space
          </label>

          {formError && (
            <p role="alert" className="mt-3 text-xs text-red-700">
              {formError}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-light disabled:opacity-60"
            >
              {editingId ? <Check size={14} /> : <Plus size={14} />}
              {busy ? "Saving..." : editingId ? "Update space" : "Add space"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="inline-flex items-center gap-1 rounded-xl border border-[#DFDBD0] bg-white px-4 py-2.5 text-xs font-medium text-muted hover:text-ink"
              >
                <X size={14} />
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
