// Event type definitions with Lucide icon mappings and descriptions
export const EVENT_TYPES = [
  {
    slug: "birthday",
    name: "Birthday",
    icon: "Cake",
    description: "Celebrate another trip around the sun in style."
  },
  {
    slug: "baby-shower",
    name: "Baby shower",
    icon: "Baby",
    description: "Welcome the little one with a joyful gathering."
  },
  {
    slug: "event",
    name: "Other events",
    icon: "Calendar",
    description: "Any celebration that doesn't fit a specific category."
  },
  {
    slug: "party",
    name: "Party",
    icon: "Music",
    description: "Dance floors, good vibes, and unforgettable nights."
  },
  {
    slug: "meeting",
    name: "Meeting",
    icon: "Users",
    description: "Professional spaces for productive gatherings."
  },
  {
    slug: "engagement",
    name: "Engagement",
    icon: "Gem",
    description: "Say yes to the perfect venue for your big moment."
  },
  {
    slug: "wedding",
    name: "Wedding",
    icon: "Heart",
    description: "Your dream wedding deserves a dream venue."
  },
  {
    slug: "conference",
    name: "Conference",
    icon: "Mic",
    description: "Large-scale events with stage, seating, and AV."
  },
  {
    slug: "reception",
    name: "Reception",
    icon: "GlassWater",
    description: "Toast the newlyweds in an elegant setting."
  },
  {
    slug: "banquet",
    name: "Banquet",
    icon: "Utensils",
    description: "Grand halls for seated dinners and celebrations."
  },
  {
    slug: "photo-shoot",
    name: "Photo shoot",
    icon: "Camera",
    description: "Scenic backdrops and great light for your portfolio."
  }
];

// Lucide icon component mapping
export const EVENT_TYPE_ICONS = {
  Cake: "Cake",
  Baby: "Baby",
  Calendar: "Calendar",
  Music: "Music",
  Users: "Users",
  Gem: "Gem",
  Heart: "Heart",
  Mic: "Mic",
  GlassWater: "GlassWater",
  Utensils: "Utensils",
  Camera: "Camera"
};

// Get icon name for a slug
export function getEventTypeIcon(slug) {
  const eventType = EVENT_TYPES.find((et) => et.slug === slug);
  return eventType?.icon || "Calendar";
}

// Get description for a slug
export function getEventTypeDescription(slug) {
  const eventType = EVENT_TYPES.find((et) => et.slug === slug);
  return eventType?.description || "Find the perfect venue for your event.";
}