"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { formatINR, PRICE_TYPES } from "../../lib/constants";

const EMPTY_PKG = {
  name: "",
  price: "",
  priceType: "per_plate",
  inclusionsText: ""
};

export default function StepPackagesTerms({
  packages,
  onPackagesChange,
  halls,
  terms,
  onTermsChange,
  cancellationPolicy,
  onCancellationChange,
  fieldErrors
}) {
  const [pkgForm, setPkgForm] = useState(EMPTY_PKG);
  const [pkgError, setPkgError] = useState("");

  const allPrices = [
    ...(halls || []).map((h) => Number(h.price)).filter((n) => Number.isFinite(n) && n >= 0),
    ...(packages || []).map((p) => Number(p.price)).filter((n) => Number.isFinite(n) && n >= 0)
  ];
  const computedPriceMin = allPrices.length > 0 ? Math.min(...allPrices) : null;

  function handleAddPackage() {
    setPkgError("");
    const priceNum = Number(pkgForm.price);

    if (!pkgForm.name.trim()) {
      setPkgError("Please provide a package title.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setPkgError("Package price must be 0 or greater.");
      return;
    }

    const inclusions = pkgForm.inclusionsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    onPackagesChange([
      ...packages,
      {
        name: pkgForm.name.trim(),
        price: priceNum,
        priceType: pkgForm.priceType,
        inclusions
      }
    ]);
    setPkgForm(EMPTY_PKG);
  }

  function handleRemovePackage(index) {
    onPackagesChange(packages.filter((_, idx) => idx !== index));
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DFDBD0] bg-[#FAF8F3] px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">
            Computed starting price
          </p>
          <p className="mt-1 text-xs text-muted">
            Automatically derived from your lowest hall or package price.
          </p>
        </div>
        <span className="font-display text-2xl text-emerald">
          {computedPriceMin !== null ? formatINR(computedPriceMin) : "Add a hall or package"}
        </span>
      </div>

      <div>
        <h3 className="font-display text-xl text-ink">Wedding packages</h3>
        <p className="mt-1 text-xs text-muted">
          Optional curated offerings such as per-plate catering, full-day venue buyouts, or decor
          bundles.
        </p>

        {packages.length > 0 && (
          <div className="mt-4 space-y-3">
            {packages.map((pkg, idx) => (
              <div
                key={`${pkg.name}-${idx}`}
                className="flex items-start justify-between gap-4 rounded-2xl border border-[#E5E0D5] bg-white p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-ink">{pkg.name}</span>
                    <span className="rounded-full bg-emerald-pale px-2.5 py-0.5 text-xs font-semibold text-emerald">
                      {formatINR(pkg.price)} &middot;{" "}
                      {PRICE_TYPES.find((pt) => pt.value === pkg.priceType)?.label || pkg.priceType}
                    </span>
                  </div>
                  {pkg.inclusions?.length > 0 && (
                    <p className="mt-2 text-xs text-muted">
                      Includes: {pkg.inclusions.join(" · ")}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePackage(idx)}
                  aria-label={`Remove ${pkg.name}`}
                  className="rounded-lg p-1.5 text-muted transition hover:bg-[#FAF6EF] hover:text-red-700"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 rounded-2xl border border-[#E5E0D5] bg-[#FCFAF6] p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block sm:col-span-1">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Package name</span>
              <input
                type="text"
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                placeholder="e.g. Royal Evening Feast"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Price (INR)</span>
              <input
                type="number"
                min={0}
                value={pkgForm.price}
                onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                placeholder="2200"
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Pricing unit</span>
              <select
                value={pkgForm.priceType}
                onChange={(e) => setPkgForm({ ...pkgForm, priceType: e.target.value })}
                className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
              >
                {PRICE_TYPES.map((pt) => (
                  <option key={pt.value} value={pt.value}>
                    {pt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">
              Inclusions <span className="font-normal text-muted">(comma-separated)</span>
            </span>
            <input
              type="text"
              value={pkgForm.inclusionsText}
              onChange={(e) => setPkgForm({ ...pkgForm, inclusionsText: e.target.value })}
              placeholder="Welcome drinks, 4-course dinner, floral mandap lighting"
              className="w-full rounded-xl border border-[#DFDBD0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald"
            />
          </label>

          {pkgError && <p className="mt-2 text-xs text-red-700">{pkgError}</p>}

          <button
            type="button"
            onClick={handleAddPackage}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-emerald/30 bg-white px-4 py-2 text-xs font-semibold text-emerald transition hover:bg-emerald hover:text-white"
          >
            <Plus size={14} />
            Add package
          </button>
        </div>
      </div>

      <div className="space-y-5 border-t border-[#ECE8DD] pt-6">
        <label className="block">
          <span className="mb-2 block text-xs font-semibold text-ink">
            Venue terms & house rules <span className="text-red-700">*</span>
          </span>
          <textarea
            rows={4}
            value={terms}
            onChange={(e) => onTermsChange(e.target.value)}
            placeholder="Share music curfew hours, outside vendor policies, security deposit requirements, and decor guidelines."
            className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-emerald"
          />
          {fieldErrors.terms && (
            <p className="mt-1.5 text-xs text-red-700">{fieldErrors.terms}</p>
          )}
        </label>

        <label className="block">
          <span className="mb-2 block text-xs font-semibold text-ink">
            Cancellation policy
          </span>
          <textarea
            rows={3}
            value={cancellationPolicy}
            onChange={(e) => onCancellationChange(e.target.value)}
            placeholder="Explain advance booking refund windows and date-rescheduling terms."
            className="w-full rounded-xl border border-[#DFDBD0] bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-emerald"
          />
        </label>
      </div>
    </div>
  );
}
