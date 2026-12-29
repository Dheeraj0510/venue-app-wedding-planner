"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Film,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  UploadCloud
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { uploadVenueMedia } from "../../lib/cloudinary";
import {
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  MAX_VIDEO_BYTES,
  MAX_VIDEOS
} from "../../lib/constants";

export default function StepMedia({ venueId, media, onMediaChange }) {
  const [uploads, setUploads] = useState([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const imageCount = media.filter((item) => item.type === "image").length;
  const videoCount = media.filter((item) => item.type === "video").length;

  async function handleFilesSelected(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    setError("");
    let currentImages = imageCount;
    let currentVideos = videoCount;

    for (const file of files) {
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");

      if (!isImage && !isVideo) {
        setError(`"${file.name}" is not a supported image or video file.`);
        continue;
      }

      const type = isVideo ? "video" : "image";
      if (type === "image" && currentImages >= MAX_IMAGES) {
        setError(`Maximum ${MAX_IMAGES} photos reached for this venue.`);
        continue;
      }
      if (type === "video" && currentVideos >= MAX_VIDEOS) {
        setError(`Maximum ${MAX_VIDEOS} videos reached for this venue.`);
        continue;
      }

      const maxBytes = type === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (file.size > maxBytes) {
        setError(
          `"${file.name}" is larger than the ${type === "video" ? "50 MB" : "10 MB"} limit.`
        );
        continue;
      }

      const uploadKey = `${file.name}-${Date.now()}-${Math.random()}`;
      setUploads((prev) => [...prev, { key: uploadKey, name: file.name, progress: 0 }]);

      try {
        const res = await uploadVenueMedia({
          venueId,
          file,
          type,
          onProgress: (progress) => {
            setUploads((prev) =>
              prev.map((item) => (item.key === uploadKey ? { ...item, progress } : item))
            );
          }
        });
        if (type === "image") currentImages += 1;
        else currentVideos += 1;
        onMediaChange(res.media, res.venue);
      } catch (err) {
        setError(err.message);
      } finally {
        setUploads((prev) => prev.filter((item) => item.key !== uploadKey));
      }
    }
  }

  async function handleSetCover(publicId) {
    setError("");
    setBusyId(publicId);
    try {
      const res = await apiRequest(`/venues/${venueId}/media`, {
        method: "PATCH",
        body: JSON.stringify({ coverPublicId: publicId })
      });
      onMediaChange(res.media, res.venue);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  async function handleMove(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= media.length) return;

    setError("");
    const nextOrder = [...media];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);

    setBusyId(moved.publicId);
    try {
      const res = await apiRequest(`/venues/${venueId}/media`, {
        method: "PATCH",
        body: JSON.stringify({ order: nextOrder.map((item) => item.publicId) })
      });
      onMediaChange(res.media, res.venue);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(publicId) {
    setError("");
    setBusyId(publicId);
    try {
      const res = await apiRequest(
        `/venues/${venueId}/media/${encodeURIComponent(publicId)}`,
        { method: "DELETE" }
      );
      onMediaChange(res.media, res.venue);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            Showcase sunlit halls, evening lighting, and outdoor lawns. At least one photo is
            required before submission.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="rounded-full bg-[#F5F2EA] px-3 py-1 font-medium text-ink">
            {imageCount}/{MAX_IMAGES} photos
          </span>
          <span className="rounded-full bg-[#F5F2EA] px-3 py-1 font-medium text-ink">
            {videoCount}/{MAX_VIDEOS} videos
          </span>
        </div>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-[#CFC8B8] bg-[#FAF8F3] px-6 py-10 text-center transition hover:border-emerald hover:bg-[#F5F8F6]">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-emerald shadow-sm">
          <UploadCloud size={22} />
        </span>
        <span className="mt-4 text-sm font-semibold text-ink">
          Choose photos or walkthrough videos
        </span>
        <span className="mt-1 text-xs text-muted">
          Direct signed upload &middot; Images up to 10 MB &middot; Videos up to 50 MB
        </span>
        <input
          type="file"
          multiple
          accept="image/*,video/*"
          onChange={handleFilesSelected}
          className="sr-only"
        />
      </label>

      {uploads.length > 0 && (
        <div className="space-y-2.5">
          {uploads.map((item) => (
            <div
              key={item.key}
              className="rounded-2xl border border-[#E5E0D5] bg-white px-4 py-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-ink">
                  <Loader2 size={13} className="animate-spin text-emerald" />
                  {item.name}
                </span>
                <span className="font-semibold text-emerald">{item.progress}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#ECE8DD]">
                <div
                  className="h-full rounded-full bg-emerald transition-all duration-200"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </p>
      )}

      {media.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#ECE8DD] bg-white px-5 py-6 text-xs text-muted">
          <ImagePlus size={18} className="text-gold" />
          No media uploaded yet. Upload your first photo to designate it as your cover image.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {media.map((item, index) => {
            const isBusy = busyId === item.publicId;
            return (
              <div
                key={item.publicId}
                className={`group overflow-hidden rounded-2xl border bg-white transition ${
                  item.isCover ? "border-emerald ring-1 ring-emerald/25" : "border-[#E5E0D5]"
                }`}
              >
                <div className="relative aspect-[4/3] bg-[#F1EEE6]">
                  {item.type === "video" ? (
                    <video
                      src={item.url}
                      controls
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={item.url}
                      alt={`Venue media ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                    {item.type === "video" && <Film size={11} />}
                    {item.isCover ? "Cover photo" : item.type}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0 || isBusy}
                      aria-label="Move earlier"
                      className="rounded-lg border border-[#E7E3D9] p-1.5 text-muted transition hover:border-emerald hover:text-emerald disabled:opacity-35"
                    >
                      <ArrowLeft size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === media.length - 1 || isBusy}
                      aria-label="Move later"
                      className="rounded-lg border border-[#E7E3D9] p-1.5 text-muted transition hover:border-emerald hover:text-emerald disabled:opacity-35"
                    >
                      <ArrowRight size={13} />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.type === "image" && !item.isCover && (
                      <button
                        type="button"
                        onClick={() => handleSetCover(item.publicId)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E7E3D9] px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-emerald hover:text-emerald"
                      >
                        <Star size={12} className="text-gold" />
                        Set cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(item.publicId)}
                      disabled={isBusy}
                      aria-label="Delete media"
                      className="rounded-lg border border-[#E7E3D9] p-1.5 text-muted transition hover:border-red-300 hover:text-red-700"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
