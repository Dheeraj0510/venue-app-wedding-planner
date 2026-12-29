import { apiRequest } from "./api";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES } from "./constants";

export async function uploadVenueMedia({ venueId, file, type, onProgress }) {
  const maxBytes = type === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  const maxLabel = type === "video" ? "50 MB" : "10 MB";

  if (file.size > maxBytes) {
    throw new Error(`"${file.name}" exceeds the ${maxLabel} limit for ${type}s.`);
  }

  const sign = await apiRequest(
    `/uploads/sign?venueId=${encodeURIComponent(venueId)}&type=${type}`
  );

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", sign.apiKey);
  formData.append("timestamp", String(sign.timestamp));
  formData.append("signature", sign.signature);
  formData.append("folder", sign.folder);
  formData.append("allowed_formats", sign.allowed_formats);

  const uploaded = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText || "{}");
      } catch {
        body = {};
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body);
      } else {
        reject(new Error(body.error?.message || "Cloudinary upload failed."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading media to Cloudinary."));
    };

    xhr.send(formData);
  });

  return apiRequest(`/venues/${venueId}/media`, {
    method: "POST",
    body: JSON.stringify({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
      type,
      bytes: uploaded.bytes || file.size
    })
  });
}
