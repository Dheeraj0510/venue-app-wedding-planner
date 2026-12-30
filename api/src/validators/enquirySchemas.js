const { z } = require("zod");
const { parseYmd } = require("../utils/dateUtils");

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "A valid id is required.");
const eventDateSchema = z
  .string()
  .trim()
  .refine((date) => parseYmd(date) !== null, "eventDate must be a valid YYYY-MM-DD date.");

const createEnquirySchema = z.object({
  venueId: objectIdSchema,
  hallId: objectIdSchema.optional(),
  eventDate: eventDateSchema,
  slot: z.enum(["full", "day", "evening"]),
  guestCount: z.number().int().min(1),
  eventType: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*|other)$/, "eventType must be an active event type slug."),
  budget: z.number().finite().min(0).optional(),
  message: z.string().trim().min(1).max(1000)
}).strict();

const messageSchema = z.object({
  text: z.string().trim().min(1).max(1000)
}).strict();

const emptyBodySchema = z.object({}).strict();
const declineSchema = z.object({
  reason: z.string().trim().max(500).optional()
}).strict();

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20)
};

const customerEnquiriesQuerySchema = z.object({
  status: z.enum(["new", "contacted", "accepted", "declined", "closed", "expired"]).optional(),
  ...paginationFields
}).strict();

const ownerEnquiriesQuerySchema = z.object({
  venueId: objectIdSchema.optional(),
  status: z.enum(["new", "contacted", "accepted", "declined", "closed", "expired"]).optional(),
  ...paginationFields
}).strict();

module.exports = {
  createEnquirySchema,
  messageSchema,
  emptyBodySchema,
  declineSchema,
  customerEnquiriesQuerySchema,
  ownerEnquiriesQuerySchema
};
