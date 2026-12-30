const { z } = require("zod");
const { parseYmd, parseMonthParam } = require("../utils/dateUtils");

const coordinatesSchema = z.tuple([
  z
    .number({ invalid_type_error: "Longitude must be a number." })
    .finite("Longitude must be a valid number.")
    .min(-180, "Longitude must be between -180 and 180.")
    .max(180, "Longitude must be between -180 and 180."),
  z
    .number({ invalid_type_error: "Latitude must be a number." })
    .finite("Latitude must be a valid number.")
    .min(-90, "Latitude must be between -90 and 90.")
    .max(90, "Latitude must be between -90 and 90.")
]);

const pincodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "PIN code must be exactly 6 digits.");

const packageSchema = z.object({
  name: z.string().trim().min(1, "Package name is required.").max(120),
  price: z.number().finite().min(0, "Package price must be 0 or greater."),
  priceType: z.enum(["per_plate", "per_day", "per_event", "flat"]),
  inclusions: z.array(z.string().trim().min(1).max(160)).max(30).default([])
});

const venueLocationInputSchema = z.object({
  type: z.literal("Point").default("Point"),
  coordinates: coordinatesSchema
});

const createVenueSchema = z.object({
  name: z.string().trim().min(2, "Venue name must be at least 2 characters.").max(140),
  category: z.string().trim().min(1, "Category is required.").max(80),
  description: z.string().trim().max(4000).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  pincode: pincodeSchema.optional(),
  coordinates: coordinatesSchema.optional(),
  location: venueLocationInputSchema.optional(),
  maxCapacity: z.number().int().min(1, "Max capacity must be at least 1.").max(100000).optional(),
  amenities: z.array(z.string().trim().min(1).max(80)).max(50).optional(),
  suitableEvents: z
    .array(z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/))
    .max(20)
    .refine((events) => new Set(events).size === events.length, "Event types must not be repeated.")
    .optional(),
  indoorOutdoor: z.enum(["indoor", "outdoor", "both"]).optional(),
  packages: z.array(packageSchema).max(20).optional(),
  terms: z.string().trim().max(5000).optional(),
  cancellationPolicy: z.string().trim().max(5000).optional()
});

const updateVenueSchema = createVenueSchema.partial();

const createHallSchema = z.object({
  name: z.string().trim().min(1, "Hall name is required.").max(120),
  type: z.enum(["hall", "lawn", "banquet"]),
  capacity: z.number().int().min(1, "Capacity must be at least 1.").max(100000),
  price: z.number().finite().min(0, "Price must be 0 or greater."),
  isAC: z.boolean().default(false)
});

const updateHallSchema = createHallSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: "Provide at least one hall field to update." }
);

const uploadSignQuerySchema = z.object({
  venueId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "venueId must be a valid ObjectId."),
  type: z.enum(["image", "video"])
}).strict();

const addMediaSchema = z.object({
  url: z.string().trim().url("A valid media URL is required."),
  publicId: z.string().trim().min(1, "publicId is required.").max(300),
  type: z.enum(["image", "video"]),
  bytes: z.number().int().positive().optional(),
  isCover: z.boolean().optional()
});

const reorderMediaSchema = z
  .object({
    order: z.array(z.string().trim().min(1)).optional(),
    coverPublicId: z.string().trim().min(1).optional()
  })
  .refine((data) => data.order || data.coverPublicId, {
    message: "Provide order or coverPublicId."
  });

const rejectVenueSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a rejection reason (at least 3 characters).")
    .max(1000)
});

const verifyUserSchema = z.object({
  isVerified: z.boolean().default(true)
});

const adminVenuesQuerySchema = z.object({
  status: z.enum(["draft", "pending", "approved", "rejected", "suspended", "all"]).default("pending")
});

function emptyToUndefined(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;
  return value;
}

const optionalLatSchema = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number({ invalid_type_error: "lat must be a valid number." })
    .finite("lat must be a valid number.")
    .min(-90, "lat must be between -90 and 90.")
    .max(90, "lat must be between -90 and 90.")
    .optional()
);

const optionalLngSchema = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number({ invalid_type_error: "lng must be a valid number." })
    .finite("lng must be a valid number.")
    .min(-180, "lng must be between -180 and 180.")
    .max(180, "lng must be between -180 and 180.")
    .optional()
);

function isValidCalendarDate(dateStr) {
  return parseYmd(dateStr) !== null;
}

const searchVenuesQuerySchema = z
  .object({
    eventType: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .max(500, "eventType must be 500 characters or fewer.")
        .transform((value) => value.split(",").map((slug) => slug.trim().toLowerCase()))
        .refine(
          (slugs) =>
            slugs.length > 0 &&
            slugs.every((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) &&
            new Set(slugs).size === slugs.length,
          "eventType must contain unique valid slugs separated by commas."
        )
        .optional()
    ),
    lat: optionalLatSchema,
    lng: optionalLngSchema,
    radiusKm: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "radiusKm must be a valid number." })
        .finite()
        .positive("radiusKm must be greater than 0.")
        .transform((val) => Math.min(200, val))
        .default(50)
    ),
    city: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional()),
    pincode: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .regex(/^\d{6}$/, "pincode must be 6 digits.")
        .optional()
    ),
    minPrice: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "minPrice must be a valid number." })
        .finite()
        .min(0, "minPrice must be 0 or greater.")
        .optional()
    ),
    maxPrice: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "maxPrice must be a valid number." })
        .finite()
        .min(0, "maxPrice must be 0 or greater.")
        .optional()
    ),
    minCapacity: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "minCapacity must be a valid integer." })
        .int("minCapacity must be a whole number.")
        .min(1, "minCapacity must be at least 1.")
        .optional()
    ),
    category: z.preprocess(
      emptyToUndefined,
      z.string().trim().toLowerCase().max(80).optional()
    ),
    indoorOutdoor: z.preprocess(
      emptyToUndefined,
      z.enum(["indoor", "outdoor", "both"]).optional()
    ),
    amenities: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
    date: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .refine(isValidCalendarDate, "date must be a valid YYYY-MM-DD date.")
        .optional()
    ),
    slot: z.preprocess(
      emptyToUndefined,
      z.enum(["full", "day", "evening"]).optional()
    ),
    sort: z.preprocess(
      emptyToUndefined,
      z.enum(["distance", "price", "featured"]).optional()
    ),
    page: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "page must be a valid integer." })
        .int("page must be a whole number.")
        .min(1, "page must be at least 1.")
        .default(1)
    ),
    limit: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "limit must be a valid integer." })
        .int("limit must be a whole number.")
        .min(1, "limit must be at least 1.")
        .transform((val) => Math.min(50, val))
        .default(12)
    )
  })
  .refine(
    (data) => (data.lat === undefined) === (data.lng === undefined),
    { message: "Both lat and lng must be provided together." }
  )
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: "minPrice cannot be greater than maxPrice." }
  );

const eventTypeAreaQuerySchema = z
  .object({
    lat: optionalLatSchema,
    lng: optionalLngSchema,
    radiusKm: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ invalid_type_error: "radiusKm must be a valid number." })
        .finite()
        .positive("radiusKm must be greater than 0.")
        .transform((val) => Math.min(200, val))
        .default(50)
    ),
    city: z.preprocess(emptyToUndefined, z.string().trim().max(100).optional())
  })
  .refine(
    (data) => (data.lat === undefined) === (data.lng === undefined),
    { message: "Both lat and lng must be provided together." }
  );

const eventTypeVenuesQuerySchema = eventTypeAreaQuerySchema.extend({
  sort: z.preprocess(
    emptyToUndefined,
    z.enum(["distance", "price", "featured"]).optional()
  ),
  page: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).default(1)
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).transform((val) => Math.min(50, val)).default(12)
  )
});

const publicVenueQuerySchema = z
  .object({
    lat: optionalLatSchema,
    lng: optionalLngSchema
  })
  .refine(
    (data) => (data.lat === undefined) === (data.lng === undefined),
    { message: "Both lat and lng must be provided together." }
  );

const monthQuerySchema = z.object({
  month: z
    .string({ required_error: "month query parameter is required (YYYY-MM)." })
    .trim()
    .refine((val) => parseMonthParam(val) !== null, "month must be a valid YYYY-MM month.")
});

const updateAvailabilitySchema = z.object({
  dates: z
    .array(
      z
        .string()
        .trim()
        .refine((val) => parseYmd(val) !== null, "Each date must be a valid YYYY-MM-DD calendar date.")
    )
    .min(1, "Select at least one date.")
    .max(90, "You can update at most 90 dates per request."),
  slot: z.enum(["full", "day", "evening"]),
  status: z.enum(["available", "unavailable", "booked"]),
  note: z.string().trim().max(200, "Note must be 200 characters or less.").optional()
});

module.exports = {
  createVenueSchema,
  updateVenueSchema,
  createHallSchema,
  updateHallSchema,
  uploadSignQuerySchema,
  addMediaSchema,
  reorderMediaSchema,
  rejectVenueSchema,
  verifyUserSchema,
  adminVenuesQuerySchema,
  searchVenuesQuerySchema,
  eventTypeAreaQuerySchema,
  eventTypeVenuesQuerySchema,
  publicVenueQuerySchema,
  monthQuerySchema,
  updateAvailabilitySchema
};
