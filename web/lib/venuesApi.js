const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

async function fetchJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function getAvailability(slug, month) {
  const res = await fetchJson(
    `/venues/public/${encodeURIComponent(slug)}/availability?month=${encodeURIComponent(month)}`
  );
  return {
    success: true,
    data: {
      month: res.month,
      days: (res.days || []).map((d) => ({
        date: d.date,
        status: d.status,
        day: d.slots?.day ?? d.day ?? false,
        evening: d.slots?.evening ?? d.evening ?? false
      }))
    }
  };
}

export async function searchVenues(params = {}) {
  const searchParams = new URLSearchParams();
  const allowedKeys = [
    "lat",
    "lng",
    "radiusKm",
    "city",
    "pincode",
    "minPrice",
    "maxPrice",
    "minCapacity",
    "category",
    "indoorOutdoor",
    "amenities",
    "date",
    "slot",
    "sort",
    "page",
    "limit"
  ];

  for (const key of allowedKeys) {
    const val = params[key];
    if (val !== undefined && val !== null && val !== "") {
      searchParams.set(key, String(val));
    }
  }

  return fetchJson(`/venues/search?${searchParams.toString()}`);
}

export async function getVenueBySlug(slug, coords = {}) {
  const qs = new URLSearchParams();
  if (coords.lat !== undefined && coords.lng !== undefined) {
    qs.set("lat", String(coords.lat));
    qs.set("lng", String(coords.lng));
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await fetchJson(`/venues/public/${encodeURIComponent(slug)}${suffix}`);
  return {
    success: true,
    venue: res.venue,
    halls: res.halls || [],
    distanceKm: res.distanceKm ?? null
  };
}

export async function getPublicCities() {
  return fetchJson("/venues/public/cities");
}

export async function getPublicCategories() {
  return fetchJson("/categories");
}

export async function createCustomerEnquiry(payload) {
  return fetchJson("/enquiries", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
