const mongoose = require("mongoose");

const hallSchema = new mongoose.Schema(
  {
    venue: { type: mongoose.Schema.Types.ObjectId, ref: "Venue", required: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["hall", "lawn", "banquet"], required: true },
    capacity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    isAC: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Hall || mongoose.model("Hall", hallSchema);
