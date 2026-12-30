const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { z } = require("zod");
const connectToDatabase = require("./config/db");
const User = require("./models/User");
const Category = require("./models/Category");
const EventType = require("./models/EventType");
const DEFAULT_EVENT_TYPES = require("./data/defaultEventTypes");

const DEFAULT_CATEGORIES = [
  { name: "Marriage Hall", slug: "marriage-hall", icon: "Building2", active: true },
  { name: "Banquet Hall", slug: "banquet-hall", icon: "Sparkles", active: true },
  { name: "Wedding Lawn", slug: "wedding-lawn", icon: "Trees", active: true },
  { name: "Resort", slug: "resort", icon: "Palmtree", active: true },
  { name: "Farmhouse", slug: "farmhouse", icon: "Home", active: true }
];

const seedSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1),
  ADMIN_EMAIL: z.string().email().transform((email) => email.toLowerCase()),
  ADMIN_PASSWORD: z.string().min(12).refine((password) => Buffer.byteLength(password, "utf8") <= 72)
});

async function seedCategories() {
  for (const category of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { slug: category.slug },
      { $set: category },
      { upsert: true }
    );
  }
  console.log("Default categories seeded.");
}

async function seedEventTypes() {
  for (const eventType of DEFAULT_EVENT_TYPES) {
    await EventType.updateOne(
      { slug: eventType.slug },
      { $setOnInsert: { ...eventType, active: true } },
      { upsert: true }
    );
  }
  console.log("Default event types seeded.");
}

async function seedAdmin() {
  const config = seedSchema.safeParse(process.env);
  if (!config.success) {
    throw new Error("Set ADMIN_NAME, a valid ADMIN_EMAIL, and an ADMIN_PASSWORD (12-72 bytes) in api/.env.");
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = config.data;
  const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });

  if (existingAdmin) {
    if (existingAdmin.role !== "admin") {
      throw new Error("The configured admin email already belongs to a non-admin account.");
    }
    console.log("Admin account already exists; no changes made.");
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    passwordHash,
    role: "admin",
    isVerified: true
  });
  console.log("Admin account created.");
}

async function runSeed() {
  await connectToDatabase();
  await seedCategories();
  await seedEventTypes();
  await seedAdmin();
}

runSeed()
  .catch((error) => {
    console.error("Unable to run seed script.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
