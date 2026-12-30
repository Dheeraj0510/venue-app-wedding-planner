const mongoose = require("mongoose");

const eventTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/
    },
    icon: { type: String, required: true, trim: true, maxlength: 80 },
    sortOrder: { type: Number, required: true, min: 0, default: 0 },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

eventTypeSchema.index({ active: 1, sortOrder: 1 });

module.exports = mongoose.models.EventType || mongoose.model("EventType", eventTypeSchema);
