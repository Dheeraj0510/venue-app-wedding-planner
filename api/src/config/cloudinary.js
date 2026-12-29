const { v2: cloudinary } = require("cloudinary");
const env = require("./env");

function isCloudinaryConfigured() {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

function getConfiguredCloudinary() {
  if (!isCloudinaryConfigured()) {
    const error = new Error("Cloudinary upload service is not configured.");
    error.status = 503;
    throw error;
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
  });

  return cloudinary;
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  getConfiguredCloudinary
};
