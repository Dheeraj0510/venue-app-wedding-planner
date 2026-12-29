export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_IMAGES = 20;
export const MAX_VIDEOS = 3;

export const AMENITY_OPTIONS = [
  "Valet Parking",
  "Bridal Suite",
  "Power Backup",
  "In-house Catering",
  "Outside Catering Allowed",
  "Decor Allowed",
  "DJ & Sound System",
  "Alcohol Permitted",
  "Guest Rooms",
  "Poolside",
  "Wheelchair Accessible",
  "CCTV & Security"
];

export const HALL_TYPES = [
  { value: "hall", label: "Marriage / Main Hall" },
  { value: "banquet", label: "Banquet Hall" },
  { value: "lawn", label: "Wedding Lawn" }
];

export const PRICE_TYPES = [
  { value: "per_plate", label: "Per plate" },
  { value: "per_day", label: "Per day" },
  { value: "per_event", label: "Per event" },
  { value: "flat", label: "Flat package" }
];

export const STATUS_META = {
  draft: {
    label: "Draft",
    classes: "border-[#DDD9CE] bg-[#F5F2EA] text-[#5C5B55]"
  },
  pending: {
    label: "Pending review",
    classes: "border-[#E3CFA4] bg-[#FBF4E4] text-[#8A6320]"
  },
  approved: {
    label: "Approved",
    classes: "border-[#BDD7C9] bg-[#E8F2EC] text-[#123D32]"
  },
  rejected: {
    label: "Needs changes",
    classes: "border-[#E6C3BE] bg-[#FDF1EF] text-[#9A342B]"
  },
  suspended: {
    label: "Suspended",
    classes: "border-[#D6D3CD] bg-[#EFECE6] text-[#5A5954]"
  }
};

export function formatINR(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatCategoryLabel(value, categories = []) {
  const match = categories.find((cat) => cat.slug === value || cat.name === value);
  if (match) return match.name;
  if (!value) return "Uncategorized";
  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
