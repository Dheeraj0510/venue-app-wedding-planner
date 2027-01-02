import { MOCK_VENUES } from "./venues.js";
import { EVENT_TYPES } from "./eventTypes.js";

// Compute event type venue counts from mock venues
export function computeEventTypeVenueCounts(city = "", lat = null, lng = null, radiusKm = null) {
  let filteredVenues = MOCK_VENUES;
  
  if (city) {
    filteredVenues = filteredVenues.filter(v => 
      v.city.toLowerCase() === city.toLowerCase()
    );
  }
  
  // If lat/lng/radius provided, filter by distance (simplified)
  if (lat !== null && lng !== null && radiusKm !== null) {
    // In mock, we'll just use the distanceKm field if available
    filteredVenues = filteredVenues.filter(v => 
      v.distanceKm !== undefined && v.distanceKm <= radiusKm
    );
  }
  
  const counts = {};
  filteredVenues.forEach(venue => {
    (venue.suitableEvents || []).forEach(eventSlug => {
      counts[eventSlug] = (counts[eventSlug] || 0) + 1;
    });
  });
  
  return counts;
}

// Get distinct approved venues count in area (for total)
export function getTotalDistinctVenues(city = "", lat = null, lng = null, radiusKm = null) {
  let filteredVenues = MOCK_VENUES;
  
  if (city) {
    filteredVenues = filteredVenues.filter(v => 
      v.city.toLowerCase() === city.toLowerCase()
    );
  }
  
  if (lat !== null && lng !== null && radiusKm !== null) {
    filteredVenues = filteredVenues.filter(v => 
      v.distanceKm !== undefined && v.distanceKm <= radiusKm
    );
  }
  
  return filteredVenues.length;
}

// Filter venues by event type slug(s)
export function filterVenuesByEventType(venues, eventTypeSlugs) {
  if (!eventTypeSlugs || eventTypeSlugs.length === 0) return venues;
  const slugs = eventTypeSlugs.split(",").map(s => s.trim()).filter(Boolean);
  if (slugs.length === 0) return venues;
  
  return venues.filter(venue => 
    slugs.some(slug => (venue.suitableEvents || []).includes(slug))
  );
}

// Search mock venues with all filters
export function searchMockVenues(params = {}) {
  let venues = [...MOCK_VENUES];
  
  // Event type filter
  if (params.eventType) {
    venues = filterVenuesByEventType(venues, params.eventType);
  }
  
  // City filter
  if (params.city) {
    venues = venues.filter(v => 
      v.city.toLowerCase() === params.city.toLowerCase()
    );
  }
  
  // Category filter
  if (params.category) {
    venues = venues.filter(v => v.category === params.category);
  }
  
  // Indoor/outdoor filter
  if (params.indoorOutdoor) {
    venues = venues.filter(v => v.indoorOutdoor === params.indoorOutdoor);
  }
  
  // Min capacity
  if (params.minCapacity) {
    const minCap = Number(params.minCapacity);
    venues = venues.filter(v => (v.maxCapacity || 0) >= minCap);
  }
  
  // Max price
  if (params.maxPrice) {
    const maxP = Number(params.maxPrice);
    venues = venues.filter(v => (v.priceMin || 0) <= maxP);
  }
  
  // Amenities
  if (params.amenities) {
    const requiredAmenities = params.amenities.split(",").map(a => a.trim()).filter(Boolean);
    venues = venues.filter(v => 
      requiredAmenities.every(a => (v.amenities || []).includes(a))
    );
  }
  
  // Date/availability - simplified for mock
  if (params.date) {
    // In real API this would check availability calendar
    // For mock, we'll just pass through
  }
  
  // Sort
  if (params.sort === "price") {
    venues.sort((a, b) => (a.priceMin || 0) - (b.priceMin || 0));
  } else if (params.sort === "distance" && params.lat && params.lng) {
    // Already have distanceKm
    venues.sort((a, b) => (a.distanceKm || 999) - (b.distanceKm || 999));
  } else {
    // Featured first
    venues.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
  }
  
  // Pagination
  const page = Number(params.page) || 1;
  const limit = Number(params.limit) || 12;
  const start = (page - 1) * limit;
  const end = start + limit;
  
  return {
    venues: venues.slice(start, end),
    total: venues.length,
    page,
    limit,
    totalPages: Math.ceil(venues.length / limit)
  };
}

// Get venue by slug
export function getMockVenueBySlug(slug) {
  const venue = MOCK_VENUES.find(v => v.slug === slug);
  if (!venue) return null;
  
  return {
    venue,
    halls: venue.halls || [],
    distanceKm: venue.distanceKm ?? null
  };
}

// Get event type data with venue counts
export function getMockEventTypes(params = {}) {
  const { city = "", lat = null, lng = null, radiusKm = null } = params;
  const counts = computeEventTypeVenueCounts(city, lat, lng, radiusKm);
  const total = getTotalDistinctVenues(city, lat, lng, radiusKm);
  
  const eventTypesData = EVENT_TYPES.map(eventTypeDef => ({
    slug: eventTypeDef.slug,
    name: eventTypeDef.name,
    icon: eventTypeDef.icon,
    venueCount: counts[eventTypeDef.slug] || 0
  }));
  
  return {
    success: true,
    data: {
      eventTypes: eventTypesData,
      total
    }
  };
}

// Get venues for a specific event type
export function getMockEventTypeVenues(slug, params = {}) {
  const eventTypeDef = EVENT_TYPES.find(et => et.slug === slug);
  if (!eventTypeDef) {
    return null; // 404
  }
  
  const counts = computeEventTypeVenueCounts(params.city, params.lat, params.lng, params.radiusKm);
  const searchResult = searchMockVenues({ ...params, eventType: slug });
  
  return {
    success: true,
    data: {
      eventType: {
        slug,
        name: eventTypeDef.name,
        icon: eventTypeDef.icon,
        venueCount: counts[slug] || 0
      },
      venues: searchResult.venues,
      total: searchResult.total,
      page: searchResult.page,
      limit: searchResult.limit,
      totalPages: searchResult.totalPages
    }
  };
}