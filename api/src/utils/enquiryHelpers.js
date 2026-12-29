const mongoose = require("mongoose");
const Enquiry = require("../models/Enquiry");
const { httpError } = require("./venueHelpers");

const ENQUIRY_STATUSES = ["new", "contacted", "accepted", "declined", "closed", "expired"];
const ALLOWED_TRANSITIONS = {
  new: ["contacted", "closed", "expired"],
  contacted: ["accepted", "declined", "closed", "expired"],
  accepted: ["closed"],
  declined: [],
  closed: [],
  expired: []
};

const enquiryPopulate = [
  { path: "customer", select: "name phone" },
  {
    path: "venue",
    select: "name slug city state owner",
    populate: { path: "owner", select: "name phone" }
  },
  { path: "hall", select: "name type capacity" }
];

const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const phoneCandidatePattern = /(?:\+?\d[\d\s().-]*){8,15}/g;
const datePattern = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/;

function containsContactDetails(text) {
  if (emailPattern.test(text)) return true;

  const candidates = text.match(phoneCandidatePattern) || [];
  return candidates.some((candidate) => {
    const trimmed = candidate.trim();
    return !datePattern.test(trimmed) && (trimmed.match(/\d/g) || []).length >= 8;
  });
}

function transitionEnquiry(enquiry, nextStatus) {
  if (!ENQUIRY_STATUSES.includes(nextStatus)) {
    throw httpError(409, "That enquiry status transition is not allowed.");
  }
  if (!ALLOWED_TRANSITIONS[enquiry.status]?.includes(nextStatus)) {
    throw httpError(409, `An enquiry cannot move from "${enquiry.status}" to "${nextStatus}".`);
  }
  enquiry.status = nextStatus;
  return enquiry;
}

function firstName(name) {
  return String(name || "").trim().split(/\s+/)[0] || "Customer";
}

function toId(value) {
  if (!value) return null;
  return String(value._id || value);
}

function publicContact(user, revealContact) {
  if (!user || !user.name) return null;
  const contact = { name: revealContact ? user.name : firstName(user.name) };
  if (revealContact && user.phone) {
    contact.phone = user.phone;
  }
  return contact;
}

function shapeEnquiry(enquiry, viewerRole, options = {}) {
  const record = typeof enquiry.toObject === "function" ? enquiry.toObject() : enquiry;
  const accepted = record.status === "accepted";
  const customer = record.customer;
  const venue = record.venue;
  const owner = venue && venue.owner;
  const showMessages = options.includeMessages === true;
  const shaped = {
    id: toId(record._id),
    customer: publicContact(customer, viewerRole === "customer" || accepted),
    owner: publicContact(owner, viewerRole === "owner" || accepted),
    venue: venue
      ? {
          id: toId(venue._id),
          name: venue.name,
          slug: venue.slug,
          city: venue.city,
          state: venue.state
        }
      : null,
    hall: record.hall
      ? {
          id: toId(record.hall._id),
          name: record.hall.name,
          type: record.hall.type,
          capacity: record.hall.capacity
        }
      : null,
    eventDate: record.eventDate instanceof Date
      ? record.eventDate.toISOString().slice(0, 10)
      : record.eventDate,
    slot: record.slot,
    guestCount: record.guestCount,
    eventType: record.eventType,
    budget: record.budget,
    message: record.message,
    hasFlaggedMessages:
      containsContactDetails(record.message || "") ||
      (record.messages || []).some((message) => message.flagged),
    status: record.status,
    declineReason: record.declineReason,
    lastMessageAt: record.lastMessageAt,
    customerUnread: record.customerUnread,
    ownerUnread: record.ownerUnread,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };

  if (showMessages) {
    shaped.messages = (record.messages || []).map((message) => {
      const senderUser = message.sender === "owner" ? owner : customer;
      const senderIsViewer = message.sender === viewerRole;
      return {
        sender: message.sender,
        senderName: senderUser
          ? (accepted || senderIsViewer ? senderUser.name : firstName(senderUser.name))
          : null,
        text: message.text,
        flagged: Boolean(message.flagged),
        createdAt: message.createdAt
      };
    });
  }

  if (options.dateAvailable !== undefined) {
    shaped.dateAvailable = options.dateAvailable;
  }

  return shaped;
}

async function findCustomerEnquiry(enquiryId, customerId) {
  if (!mongoose.isValidObjectId(enquiryId)) {
    throw httpError(404, "Enquiry not found.");
  }

  const enquiry = await Enquiry.findOne({
    _id: enquiryId,
    customer: customerId
  });
  if (!enquiry) {
    throw httpError(404, "Enquiry not found.");
  }
  return enquiry;
}

module.exports = {
  ALLOWED_TRANSITIONS,
  enquiryPopulate,
  containsContactDetails,
  transitionEnquiry,
  shapeEnquiry,
  findCustomerEnquiry
};
