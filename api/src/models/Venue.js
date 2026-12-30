const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    type: { type: String, enum: ["image", "video"], required: true },
    isCover: { type: Boolean, default: false }
  },
  { _id: false }
);

const packageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    priceType: { type: String, required: true, trim: true },
    inclusions: [{ type: String, trim: true }]
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      required: true,
      default: "Point"
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (coordinates) =>
          Array.isArray(coordinates) &&
          coordinates.length === 2 &&
          coordinates[0] >= -180 &&
          coordinates[0] <= 180 &&
          coordinates[1] >= -90 &&
          coordinates[1] <= 90,
        message: "Coordinates must contain valid [longitude, latitude] values."
      }
    }
  },
  { _id: false }
);

const venueSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    pincode: { type: String, trim: true },
    // Leave location undefined on early drafts so MongoDB 2dsphere index ignores incomplete drafts.
    location: {
      type: locationSchema,
      default: undefined
    },
    maxCapacity: { type: Number, min: 1 },
    amenities: [{ type: String, trim: true }],
    suitableEvents: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
      validate: {
        validator: (events) =>
          Array.isArray(events) &&
          new Set(events).size === events.length &&
          events.every((event) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event)),
        message: "Suitable event types must be unique valid event type slugs."
      }
    },
    indoorOutdoor: { type: String, enum: ["indoor", "outdoor", "both"] },
    media: [mediaSchema],
    packages: [packageSchema],
    terms: { type: String, trim: true },
    cancellationPolicy: { type: String, trim: true },
    status: {
      type: String,
      enum: ["draft", "pending", "approved", "rejected", "suspended"],
      default: "draft"
    },
    rejectionReason: { type: String, trim: true },
    isFeatured: { type: Boolean, default: false },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    priceMin: { type: Number, min: 0 }
  },
  { timestamps: true }
);

venueSchema.index({ location: "2dsphere" });
venueSchema.index({ status: 1, city: 1 });
venueSchema.index({ status: 1, suitableEvents: 1 });
venueSchema.index({ status: 1, priceMin: 1, maxCapacity: 1 });
venueSchema.index({ status: 1, category: 1, pincode: 1 });
venueSchema.index({ status: 1, isFeatured: -1 });
venueSchema.index({ owner: 1, updatedAt: -1 });

module.exports = mongoose.models.Venue || mongoose.model("Venue", venueSchema);
