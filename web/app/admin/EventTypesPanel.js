"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { apiRequest } from "../../lib/api";

const EMPTY_FORM = { name: "", slug: "", icon: "CalendarDays" };

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function EventTypesPanel() {
  const [eventTypes, setEventTypes] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingSlug, setSavingSlug] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadEventTypes() {
    setError("");
    try {
      const result = await apiRequest("/admin/event-types");
      setEventTypes(result.eventTypes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEventTypes();
  }, []);

  function updateType(slug, field, value) {
    setEventTypes((current) =>
      current.map((eventType) =>
        eventType.slug === slug ? { ...eventType, [field]: value } : eventType
      )
    );
  }

  async function saveType(eventType) {
    setError("");
    setNotice("");
    setSavingSlug(eventType.slug);
    try {
      const result = await apiRequest(`/admin/event-types/${eventType.slug}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: eventType.name,
          icon: eventType.icon,
          sortOrder: eventType.sortOrder,
          active: eventType.active
        })
      });
      setEventTypes((current) =>
        current.map((item) => (item.slug === eventType.slug ? {
          ...result.eventType,
          venueCount: eventType.venueCount
        } : item))
      );
      setNotice(`${result.eventType.name} saved.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingSlug("");
    }
  }

  async function moveType(index, direction) {
    const next = [...eventTypes];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    const ordered = next.map((eventType, sortIndex) => ({
      ...eventType,
      sortOrder: (sortIndex + 1) * 10
    }));
    setEventTypes(ordered);
    setError("");
    setNotice("");
    try {
      await Promise.all(
        ordered.map((eventType) =>
          apiRequest(`/admin/event-types/${eventType.slug}`, {
            method: "PATCH",
            body: JSON.stringify({ sortOrder: eventType.sortOrder })
          })
        )
      );
      setNotice("Event type order saved.");
    } catch (err) {
      setError(err.message);
      await loadEventTypes();
    }
  }

  async function addEventType(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const result = await apiRequest("/admin/event-types", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          sortOrder: (eventTypes.length + 1) * 10
        })
      });
      setEventTypes((current) =>
        [...current, { ...result.eventType, venueCount: 0 }].sort(
          (left, right) => left.sortOrder - right.sortOrder
        )
      );
      setForm(EMPTY_FORM);
      setSlugEdited(false);
      setNotice(`${result.eventType.name} added.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteType(eventType) {
    setError("");
    setNotice("");
    try {
      await apiRequest(`/admin/event-types/${eventType.slug}`, { method: "DELETE" });
      setEventTypes((current) => current.filter((item) => item.slug !== eventType.slug));
      setNotice(`${eventType.name} deleted.`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-emerald">Event types</h2>
        <p className="mt-1 text-sm text-muted">
          Manage how guests discover venues by the occasions they can host.
        </p>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-[#C7DBD0] bg-[#EEF5F1] px-4 py-3 text-sm text-emerald">{notice}</p>}

      <form onSubmit={addEventType} className="grid gap-3 rounded-2xl border border-[#E5E0D5] bg-white p-5 sm:grid-cols-4">
        <label className="text-xs font-semibold text-ink">
          Name
          <input
            required
            maxLength={100}
            value={form.name}
            onChange={(event) => {
              const name = event.target.value;
              setForm((current) => ({
                ...current,
                name,
                slug: slugEdited ? current.slug : slugify(name)
              }));
            }}
            className="mt-1.5 w-full rounded-xl border border-[#DFDBD0] px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald"
          />
        </label>
        <label className="text-xs font-semibold text-ink">
          Slug
          <input
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            value={form.slug}
            onChange={(event) => {
              setSlugEdited(true);
              setForm((current) => ({ ...current, slug: event.target.value }));
            }}
            className="mt-1.5 w-full rounded-xl border border-[#DFDBD0] px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald"
          />
        </label>
        <label className="text-xs font-semibold text-ink">
          Icon name
          <input
            required
            maxLength={80}
            value={form.icon}
            onChange={(event) => setForm((current) => ({ ...current, icon: event.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-[#DFDBD0] px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald"
          />
        </label>
        <button type="submit" className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-light">
          <Plus size={14} /> Add event type
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-muted">Loading event types...</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#E5E0D5] bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#FAF8F3] text-[10px] uppercase tracking-[0.15em] text-muted">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Name / slug</th>
                <th className="px-4 py-3">Icon</th>
                <th className="px-4 py-3">Venues</th>
                <th className="px-4 py-3">Visibility</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE5]">
              {eventTypes.map((eventType, index) => (
                <tr key={eventType.slug}>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button type="button" aria-label={`Move ${eventType.name} up`} disabled={index === 0} onClick={() => moveType(index, -1)} className="rounded p-1 text-muted hover:bg-[#FAF6EF] disabled:opacity-30"><ArrowUp size={14} /></button>
                      <button type="button" aria-label={`Move ${eventType.name} down`} disabled={index === eventTypes.length - 1} onClick={() => moveType(index, 1)} className="rounded p-1 text-muted hover:bg-[#FAF6EF] disabled:opacity-30"><ArrowDown size={14} /></button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input value={eventType.name} onChange={(event) => updateType(eventType.slug, "name", event.target.value)} className="w-full rounded-lg border border-[#DFDBD0] px-2.5 py-1.5 text-sm outline-none focus:border-emerald" />
                    <span className="mt-1 block font-mono text-[10px] text-muted">{eventType.slug}</span>
                  </td>
                  <td className="px-4 py-3"><input value={eventType.icon} onChange={(event) => updateType(eventType.slug, "icon", event.target.value)} className="w-32 rounded-lg border border-[#DFDBD0] px-2.5 py-1.5 text-xs outline-none focus:border-emerald" /></td>
                  <td className="px-4 py-3 font-semibold text-ink">{eventType.venueCount}</td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => updateType(eventType.slug, "active", !eventType.active)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${eventType.active ? "bg-[#EEF5F1] text-emerald" : "bg-[#F5F2EA] text-muted"}`}>
                      {eventType.active ? <Eye size={12} /> : <EyeOff size={12} />}
                      {eventType.active ? "Visible" : "Hidden"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button type="button" disabled={savingSlug === eventType.slug} onClick={() => saveType(eventType)} className="inline-flex items-center gap-1 rounded-lg bg-emerald px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-60"><Save size={12} /> Save</button>
                      {eventType.venueCount === 0 && (
                        <button type="button" onClick={() => deleteType(eventType)} aria-label={`Delete ${eventType.name}`} className="rounded-lg border border-[#DFDBD0] p-2 text-muted hover:text-red-700"><Trash2 size={13} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
