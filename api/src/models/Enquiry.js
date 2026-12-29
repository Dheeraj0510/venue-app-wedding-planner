const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ["customer", "owner"], required: true },
    senderUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: 1000 },
    flagged: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const enquirySchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    venue: { type: mongoose.Schema.Types.ObjectId, ref: "Venue", required: true },
    hall: { type: mongoose.Schema.Types.ObjectId, ref: "Hall" },
    eventDate: { type: Date, required: true },
    slot: { type: String, enum: ["full", "day", "evening"], required: true },
    guestCount: { type: Number, required: true, min: 1 },
    eventType: {
      type: String,
      enum: ["wedding", "reception", "engagement", "other"],
      required: true
    },
    budget: { type: Number, min: 0 },
    message: { type: String, required: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["new", "contacted", "accepted", "declined", "closed", "expired"],
      default: "new"
    },
    declineReason: { type: String, trim: true, maxlength: 500 },
    messages: { type: [messageSchema], default: [] },
    lastMessageAt: { type: Date, required: true },
    customerUnread: { type: Number, min: 0, default: 0 },
    ownerUnread: { type: Number, min: 0, default: 0 }
  },
  { timestamps: true }
);

enquirySchema.index({ customer: 1, createdAt: -1 });
enquirySchema.index({ venue: 1, status: 1, createdAt: -1 });

module.exports = mongoose.models.Enquiry || mongoose.model("Enquiry", enquirySchema);
