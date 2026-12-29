const env = require("../config/env");
const { getConfiguredCloudinary, isCloudinaryConfigured } = require("../config/cloudinary");
const {
  httpError,
  findOwnedVenue,
  ensureVenueEditable
} = require("../utils/venueHelpers");

const MAX_IMAGES = 20;
const MAX_VIDEOS = 3;

function getMaxBytesForType(type) {
  return type === "video" ? env.MAX_VIDEO_BYTES : env.MAX_IMAGE_BYTES;
}

function formatMb(bytes) {
  return `${Math.round(bytes / (1024 * 1024))} MB`;
}

async function getUploadSignature(req, res) {
  const { venueId, type } = req.query;
  const venue = await findOwnedVenue(venueId, req.user._id);
  ensureVenueEditable(venue);

  const existingCount = venue.media.filter((item) => item.type === type).length;
  const cap = type === "video" ? MAX_VIDEOS : MAX_IMAGES;
  if (existingCount >= cap) {
    throw httpError(
      400,
      `This venue already has the maximum of ${cap} ${type === "video" ? "videos" : "images"}.`
    );
  }

  const cloudinary = getConfiguredCloudinary();
  const folder = `venues/${venue._id}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = type === "video" ? "mp4,webm,mov" : "jpg,jpeg,png,webp";
  const signature = cloudinary.utils.api_sign_request({
    folder,
    timestamp,
    allowed_formats: allowedFormats
  }, env.CLOUDINARY_API_SECRET);

  return res.json({
    signature,
    timestamp,
    apiKey: env.CLOUDINARY_API_KEY,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    folder,
    allowed_formats: allowedFormats,
    resourceType: type
  });
}

async function addVenueMedia(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  ensureVenueEditable(venue);

  const { url, publicId, type, bytes, isCover } = req.body;
  const maxBytes = getMaxBytesForType(type);
  if (bytes && bytes > maxBytes) {
    throw httpError(
      400,
      `File is too large. Maximum ${type} size is ${formatMb(maxBytes)}.`
    );
  }

  if (!publicId.startsWith("demo-")) {
    const expectedPrefix = `venues/${venue._id}/`;
    if (!publicId.startsWith(expectedPrefix)) {
      throw httpError(400, "Media publicId does not belong to this venue's folder.");
    }

    if (new URL(url).host !== "res.cloudinary.com") {
      throw httpError(400, "Media URL must be hosted by Cloudinary.");
    }
  }

  if (venue.media.some((item) => item.publicId === publicId)) {
    throw httpError(409, "This media item is already attached to the venue.");
  }

  const existingCount = venue.media.filter((item) => item.type === type).length;
  const cap = type === "video" ? MAX_VIDEOS : MAX_IMAGES;
  if (existingCount >= cap) {
    throw httpError(
      400,
      `You can upload at most ${cap} ${type === "video" ? "videos" : "images"} per venue.`
    );
  }

  const hasCoverImage = venue.media.some((item) => item.type === "image" && item.isCover);
  const shouldBeCover = type === "image" && (isCover === true || !hasCoverImage);

  if (shouldBeCover) {
    for (const item of venue.media) {
      item.isCover = false;
    }
  }

  venue.media.push({
    url,
    publicId,
    type,
    isCover: shouldBeCover
  });

  if (venue.status === "approved") {
    venue.status = "pending";
  }

  await venue.save();
  return res.status(201).json({ success: true, venue, media: venue.media });
}

async function updateVenueMedia(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  ensureVenueEditable(venue);

  const { order, coverPublicId } = req.body;

  if (order) {
    const existingById = new Map(venue.media.map((item) => [item.publicId, item]));
    if (order.length !== venue.media.length || order.some((id) => !existingById.has(id))) {
      throw httpError(400, "Order list must match the venue's existing media items.");
    }
    const uniqueCount = new Set(order).size;
    if (uniqueCount !== order.length) {
      throw httpError(400, "Order list must not contain duplicate media items.");
    }
    venue.media = order.map((id) => existingById.get(id));
  }

  if (coverPublicId) {
    const target = venue.media.find((item) => item.publicId === coverPublicId);
    if (!target) {
      throw httpError(404, "Media item not found.");
    }
    if (target.type !== "image") {
      throw httpError(400, "Only an image can be selected as the cover photo.");
    }
    for (const item of venue.media) {
      item.isCover = item.publicId === coverPublicId;
    }
  }

  await venue.save();
  return res.json({ success: true, venue, media: venue.media });
}

async function deleteVenueMedia(req, res) {
  const venue = await findOwnedVenue(req.params.id, req.user._id);
  ensureVenueEditable(venue);

  const rawPublicId = req.params.publicId || req.params[0] || "";
  const publicId = decodeURIComponent(rawPublicId);
  const index = venue.media.findIndex((item) => item.publicId === publicId);

  if (index === -1) {
    throw httpError(404, "Media item not found.");
  }

  const [removed] = venue.media.splice(index, 1);

  if (!removed.publicId.startsWith("demo-") && isCloudinaryConfigured()) {
    const cloudinary = getConfiguredCloudinary();
    await cloudinary.uploader.destroy(removed.publicId, {
      resource_type: removed.type === "video" ? "video" : "image",
      invalidate: true
    });
  }

  if (removed.isCover) {
    const firstRemainingImage = venue.media.find((item) => item.type === "image");
    if (firstRemainingImage) {
      firstRemainingImage.isCover = true;
    }
  }

  if (venue.status === "approved") {
    venue.status = "pending";
  }

  await venue.save();
  return res.json({ success: true, venue, media: venue.media });
}

module.exports = {
  getUploadSignature,
  addVenueMedia,
  updateVenueMedia,
  deleteVenueMedia
};
