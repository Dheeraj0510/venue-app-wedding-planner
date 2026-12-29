const path = require("node:path");

module.exports = {
  outputFileTracingRoot: path.join(__dirname, ".."),
  agentRules: false,
  experimental: {
    agentUpgrade: false
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};
