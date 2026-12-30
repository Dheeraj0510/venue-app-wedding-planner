const { z } = require("zod");

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "A valid lowercase event type slug is required.")
  .refine((slug) => slug !== "other", '"other" is reserved for legacy enquiries.');

const createEventTypeSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: slugSchema,
    icon: z.string().trim().min(1).max(80).default("CalendarDays"),
    sortOrder: z.number().int().min(0).max(10000).default(0)
  })
  .strict();

const updateEventTypeSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    icon: z.string().trim().min(1).max(80).optional(),
    sortOrder: z.number().int().min(0).max(10000).optional(),
    active: z.boolean().optional()
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one event type field to update."
  });

module.exports = { createEventTypeSchema, updateEventTypeSchema };
