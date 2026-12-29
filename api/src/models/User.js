const mongoose = require("mongoose");

const savedLocationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true },
    coordinates: {
      type: [Number],
      default: undefined,
      validate: {
        validator: (coordinates) => coordinates == null || coordinates.length === 2,
        message: "Coordinates must contain longitude and latitude."
      }
    }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "owner", "admin"], default: "customer" },
    isVerified: { type: Boolean, default: false },
    avatar: { type: String, trim: true },
    savedLocation: { type: savedLocationSchema, default: undefined },
    authVersion: { type: Number, default: 0, select: false }
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
