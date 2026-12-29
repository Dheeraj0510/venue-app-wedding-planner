const Venue = require("../models/Venue");
const { getBlockedVenueIdsForDate } = require("./availabilityHelpers");

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function roundToOneDecimal(value) {
  return Math.round(value * 10) / 10;
}

function computeDistanceKm(lat1, lng1, coordinates) {
  if (!Array.isArray(coordinates) || coordinates.length !== 2) {
    return null;
  }

  const [lng2, lat2] = coordinates;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return roundToOneDecimal(earthRadiusKm * c);
}

function buildApprovedSearchQuery(params, excludedVenueIds) {
  const query = { status: "approved" };

  if (params.city) {
    query.city = new RegExp(`^${escapeRegex(params.city)}$`, "i");
  }
  if (params.pincode) {
    query.pincode = params.pincode;
  }
  if (params.category) {
    query.category = params.category;
  }
  if (params.indoorOutdoor) {
    query.indoorOutdoor = params.indoorOutdoor;
  }
  if (params.minPrice !== undefined || params.maxPrice !== undefined) {
    query.priceMin = {};
    if (params.minPrice !== undefined) query.priceMin.$gte = params.minPrice;
    if (params.maxPrice !== undefined) query.priceMin.$lte = params.maxPrice;
  }
  if (params.minCapacity !== undefined) {
    query.maxCapacity = { $gte: params.minCapacity };
  }
  if (params.amenities) {
    const amenityList = params.amenities
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (amenityList.length > 0) {
      query.amenities = {
        $all: amenityList.map((item) => new RegExp(`^${escapeRegex(item)}$`, "i"))
      };
    }
  }
  if (excludedVenueIds.length > 0) {
    query._id = { $nin: excludedVenueIds };
  }

  return query;
}

function toSearchVenueDto(venue) {
  const images = (venue.media || [])
    .filter((item) => item.type === "image")
    .map((item) => item.url);
  const coverMedia = (venue.media || []).find(
    (item) => item.type === "image" && item.isCover
  );
  const coords = venue.location?.coordinates;

  return {
    id: String(venue._id),
    slug: venue.slug,
    name: venue.name,
    category: venue.category,
    city: venue.city || "",
    state: venue.state || "",
    address: venue.address || "",
    coverImage: coverMedia?.url || images[0] || null,
    images,
    priceMin: venue.priceMin ?? null,
    maxCapacity: venue.maxCapacity ?? null,
    amenities: venue.amenities || [],
    indoorOutdoor: venue.indoorOutdoor || null,
    ratingAvg: typeof venue.ratingAvg === "number" ? venue.ratingAvg : 0,
    isFeatured: Boolean(venue.isFeatured),
    location:
      Array.isArray(coords) && coords.length === 2
        ? { lat: coords[1], lng: coords[0] }
        : null,
    distanceKm:
      typeof venue.distanceMeters === "number"
        ? roundToOneDecimal(venue.distanceMeters / 1000)
        : null
  };
}

async function runGeoVenueSearch(params, matchQuery) {
  const { lat, lng, radiusKm, sort, page, limit } = params;
  const effectiveSort = sort || "distance";

  const pipeline = [
    {
      $geoNear: {
        near: { type: "Point", coordinates: [lng, lat] },
        distanceField: "distanceMeters",
        maxDistance: radiusKm * 1000,
        spherical: true,
        key: "location",
        query: matchQuery
      }
    }
  ];

  if (effectiveSort === "price") {
    pipeline.push(
      {
        $addFields: {
          hasPrice: { $cond: [{ $gte: ["$priceMin", 0] }, 1, 0] }
        }
      },
      { $sort: { hasPrice: -1, priceMin: 1, distanceMeters: 1 } }
    );
  } else if (effectiveSort === "featured") {
    pipeline.push({ $sort: { isFeatured: -1, distanceMeters: 1 } });
  } else {
    // Small 1.5 km boost for featured venues so nearby listings still win over far featured ones.
    pipeline.push(
      {
        $addFields: {
          rankDistance: {
            $subtract: [
              "$distanceMeters",
              { $cond: [{ $eq: ["$isFeatured", true] }, 1500, 0] }
            ]
          }
        }
      },
      { $sort: { rankDistance: 1, distanceMeters: 1 } }
    );
  }

  pipeline.push(
    {
      $project: {
        slug: 1,
        name: 1,
        category: 1,
        city: 1,
        state: 1,
        address: 1,
        media: 1,
        priceMin: 1,
        maxCapacity: 1,
        amenities: 1,
        indoorOutdoor: 1,
        ratingAvg: 1,
        isFeatured: 1,
        location: 1,
        distanceMeters: 1
      }
    },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        meta: [{ $count: "total" }]
      }
    }
  );

  const [result] = await Venue.aggregate(pipeline);
  const items = result?.items || [];
  const total = result?.meta?.[0]?.total || 0;

  return {
    venues: items.map(toSearchVenueDto),
    page,
    limit,
    total
  };
}

async function runTextVenueSearch(params, matchQuery) {
  const { sort, page, limit } = params;
  const sortSpec =
    sort === "price"
      ? { priceMin: 1, isFeatured: -1, createdAt: -1 }
      : { isFeatured: -1, createdAt: -1 };

  const [items, total] = await Promise.all([
    Venue.find(matchQuery)
      .select(
        "slug name category city state address media priceMin maxCapacity amenities indoorOutdoor ratingAvg isFeatured location"
      )
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Venue.countDocuments(matchQuery)
  ]);

  return {
    venues: items.map(toSearchVenueDto),
    page,
    limit,
    total
  };
}

module.exports = {
  computeDistanceKm,
  getBlockedVenueIdsForDate,
  buildApprovedSearchQuery,
  runGeoVenueSearch,
  runTextVenueSearch
};
