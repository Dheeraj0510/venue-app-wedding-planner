const mongoose = require("mongoose");
const connectToDatabase = require("../config/db");
const Venue = require("../models/Venue");

async function migrateEventTypes() {
  await connectToDatabase();
  const result = await Venue.updateMany(
    {
      $or: [
        { suitableEvents: { $exists: false } },
        { suitableEvents: null },
        { suitableEvents: { $size: 0 } }
      ]
    },
    { $set: { suitableEvents: ["wedding", "reception", "engagement"] } }
  );
  const changed = result.modifiedCount ?? result.nModified ?? 0;
  console.log(`Added default wedding event types to ${changed} venue(s).`);
}

migrateEventTypes()
  .catch((error) => {
    console.error("Unable to migrate venue event types.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
