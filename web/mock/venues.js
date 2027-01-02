// Mock venue data with suitableEvents array
// Venue counts per event type are computed from this data, not hardcoded
export const MOCK_VENUES = [
  {
    id: "v1",
    slug: "grand-palace-banquet",
    name: "Grand Palace Banquet",
    category: "banquet-hall",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411001",
    address: "MG Road, Camp",
    coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80"
    ],
    media: [
      { type: "image", url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80" },
      { type: "image", url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80" }
    ],
    priceMin: 120000,
    price: { amount: 120000, type: "per_plate" },
    maxCapacity: 500,
    indoorOutdoor: "indoor",
    amenities: ["Valet Parking", "In-house Catering", "Decor Allowed", "DJ & Sound System", "Alcohol Permitted", "Guest Rooms", "CCTV & Security"],
    description: "Elegant banquet hall with crystal chandeliers, dedicated bridal suite, and in-house catering. Perfect for weddings, receptions, and grand celebrations.",
    terms: "No outside catering allowed. Music till 10 PM. Decor vendors must be pre-approved.",
    cancellationPolicy: "50% refund if cancelled 30+ days before event. No refund within 30 days.",
    isFeatured: true,
    owner: { isVerified: true },
    halls: [
      { _id: "h1", name: "Main Hall", capacity: 500, price: 120000, type: "banquet", isAC: true },
      { _id: "h2", name: "Pre-function Area", capacity: 150, price: 35000, type: "hall", isAC: true }
    ],
    distanceKm: 2.3,
    lat: 18.5204,
    lng: 73.8567,
    suitableEvents: ["wedding", "reception", "engagement", "banquet", "party"]
  },
  {
    id: "v2",
    slug: "green-meadows-lawn",
    name: "Green Meadows Lawn",
    category: "wedding-lawn",
    city: "Pune",
    state: "Maharashtra",
    pincode: "411021",
    address: "Koregaon Park",
    coverImage: "https://images.unsplash.com/photo-1465495976277-4387d4b0f4c6?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1465495976277-4387d4b0f4c6?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80"
    ],
    media: [
      { type: "image", url: "https://images.unsplash.com/photo-1465495976277-4387d4b0f4c6?auto=format&fit=crop&w=1200&q=80" },
      { type: "image", url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80" }
    ],
    priceMin: 85000,
    price: { amount: 85000, type: "per_event" },
    maxCapacity: 800,
    indoorOutdoor: "outdoor",
    amenities: ["Valet Parking", "Power Backup", "Outside Catering Allowed", "Decor Allowed", "DJ & Sound System", "Alcohol Permitted", "Wheelchair Accessible"],
    description: "Sprawling 2-acre lawn with manicured gardens, gazebo, and dedicated parking. Ideal for outdoor weddings, receptions, and large gatherings.",
    terms: "Outside catering permitted with prior approval. Generator backup included. Music till 11 PM.",
    cancellationPolicy: "Full refund if cancelled 60+ days before. 50% refund 30-60 days. No refund within 30 days.",
    isFeatured: true,
    owner: { isVerified: true },
    halls: [
      { _id: "h3", name: "Main Lawn", capacity: 800, price: 85000, type: "lawn", isAC: false },
      { _id: "h4", name: "Gazebo Area", capacity: 100, price: 25000, type: "lawn", isAC: false }
    ],
    distanceKm: 5.1,
    lat: 18.5362,
    lng: 73.8945,
    suitableEvents: ["wedding", "reception", "engagement", "party", "photo-shoot"]
  },
  {
    id: "v3",
    slug: "royal-marriage-hall",
    name: "Royal Marriage Hall",
    category: "marriage-hall",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400050",
    address: "Bandra West",
    coverImage: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
    images: [
      "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80"
    ],
    media: [
      { type: "image", url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80" }
    ],
    priceMin: 95000,
    price: { amount: 95000, type: "per_plate" },
    maxCapacity: 400,
    indoorOutdoor: "indoor",
    amenities: ["In-house Catering", "Bridal Suite", "Power Backup", "Decor Allowed", "DJ & Sound System", "Guest Rooms", "Wheelchair Accessible", "CCTV & Security"],
    description: "Traditional marriage hall with modern amenities. Features a beautiful mandap area, bridal dressing rooms, and AC halls.",
    terms: "In-house catering only. Decor from approved vendors. Music till 10 PM.",
    cancellationPolicy: "75% refund if cancelled 45+ days before. 25% refund 15-45 days. No refund within 15 days.",
    isFeatured: false,
    owner: { isVerified: true },
    halls: [
      { _id: "h5", name: "Main Hall", capacity: 400, price: 95000, type: "hall", isAC: true },
      { _id: "h6", name: "Dining Hall", capacity: 200, price: 45000, type: "hall", isAC: true }
    ],
    distanceKm: 1.8,
    lat: 19.0596,
    lng: 72.8295,
    suitableEvents: ["wedding", "engagement", "reception", "banquet", "meeting"]
  }
];