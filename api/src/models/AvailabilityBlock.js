const mongoose = require("mongoose");

const availabilityBlockSchema = new mongoose.Schema(
  {
    hall: { type: mongoose.Schema.Types.ObjectId, ref: "Hall", required: true },
    date: { type: Date, required: true },
    slot: { type: String, enum: ["full", "day", "evening"], required: true },
    status: { type: String, enum: ["unavailable", "held", "booked"], required: true },
    source: { type: String, enum: ["owner", "booking"], default: "owner", required: true },
    note: { type: String, trim: true, maxlength: 200 },
    expiresAt: { type: Date },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking" }
  },
  { timestamps: true }
);

availabilityBlockSchema.index({ hall: 1, date: 1, slot: 1 }, { unique: true });

module.exports =
  mongoose.models.AvailabilityBlock || mongoose.model("AvailabilityBlock", availabilityBlockSchema);
