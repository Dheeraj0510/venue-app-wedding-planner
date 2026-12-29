const app = require("./app");
const connectToDatabase = require("./config/db");
const env = require("./config/env");

async function startServer() {
  await connectToDatabase();
  app.listen(env.PORT, () => {
    console.log(`VenueApp API listening on http://localhost:${env.PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Unable to start VenueApp API.", error);
  process.exitCode = 1;
});
