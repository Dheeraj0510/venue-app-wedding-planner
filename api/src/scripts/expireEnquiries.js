const mongoose = require("mongoose");
const connectToDatabase = require("../config/db");
const expireStaleEnquiries = require("../utils/enquiryExpiry");

async function run() {
  await connectToDatabase();
  const result = await expireStaleEnquiries();
  console.log(`Expired ${result.modifiedCount} stale enquiries.`);
}

run()
  .catch((error) => {
    console.error("Unable to expire enquiries.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
