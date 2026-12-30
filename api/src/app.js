const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const env = require("./config/env");
const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const eventTypeRoutes = require("./routes/eventTypeRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const venueRoutes = require("./routes/venueRoutes");
const hallAvailabilityRoutes = require("./routes/hallAvailabilityRoutes");
const adminRoutes = require("./routes/adminRoutes");
const enquiryRoutes = require("./routes/enquiryRoutes");
const ownerEnquiryRoutes = require("./routes/ownerEnquiryRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

if (env.TRUSTED_PROXIES.length > 0) {
  app.set("trust proxy", env.TRUSTED_PROXIES);
}

app.use(helmet());
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/event-types", eventTypeRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/venues", venueRoutes);
app.use("/api/halls", hallAvailabilityRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/owner/enquiries", ownerEnquiryRoutes);

app.use((req, res, next) => {
  const error = new Error("Route not found.");
  error.status = 404;
  next(error);
});
app.use(errorHandler);

module.exports = app;
