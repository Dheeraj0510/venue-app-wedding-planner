const mongoose = require("mongoose");
const env = require("./env");

async function connectToDatabase() {
  await mongoose.connect(env.MONGODB_URI);
}

module.exports = connectToDatabase;
