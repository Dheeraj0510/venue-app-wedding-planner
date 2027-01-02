const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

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
    "limit",
    "eventType"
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

// Get all event types with venue counts for the current area
export async function getEventTypes(params = {}) {
  const { city = "", lat = null, lng = null, radiusKm = null } = params;

  if (USE_MOCK) {
    const { getMockEventTypes } = await import("../mock/venueUtils.js");
    return getMockEventTypes({ city, lat, lng, radiusKm });
  }

  const searchParams = new URLSearchParams();
  if (city) searchParams.set("city", city);
  if (lat !== null) searchParams.set("lat", String(lat));
  if (lng !== null) searchParams.set("lng", String(lng));
  if (radiusKm !== null) searchParams.set("radiusKm", String(radiusKm));

  return fetchJson(`/event-types?${searchParams.toString()}`);
}

// Get venues for a specific event type
export async function getEventTypeVenues(slug, params = {}) {
  const { city = "", lat = null, lng = null, radiusKm = null, sort = "", page = 1, limit = 12 } = params;

  if (USE_MOCK) {
    const { getMockEventTypeVenues } = await import("../mock/venueUtils.js");
    return getMockEventTypeVenues(slug, { city, lat, lng, radiusKm, sort, page, limit });
  }

  const searchParams = new URLSearchParams();
  if (city) searchParams.set("city", city);
  if (lat !== null) searchParams.set("lat", String(lat));
  if (lng !== null) searchParams.set("lng", String(lng));
  if (radiusKm !== null) searchParams.set("radiusKm", String(radiusKm));
  if (sort) searchParams.set("sort", sort);
  searchParams.set("page", String(page));
  searchParams.set("limit", String(limit));

  const res = await fetchJson(`/event-types/${encodeURIComponent(slug)}/venues?${searchParams.toString()}`);
  return {
    success: true,
    data: res.data
  };
}
